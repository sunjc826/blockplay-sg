# Level plans

A level plan is a proposal for a district, drawn before anything is built.
Nothing in a plan is the built level, and drawing one changes no game geometry.
What a plan is judged against is in [LEVEL-DESIGN.md](LEVEL-DESIGN.md).

On the level review, a district that has a plan shows a second switch beside
**Map** and **3D layout**: **Today**, **Plan** or **Both**. That switch says
what the view shows; the first says how. Open
`/debug?review=marina-bay&show=plan` for the plan on the map.

A plan exists because a flat polygon on the schematic cannot answer whether a
change makes the district feel like a place, and building it to find out is
expensive. The same proposal is drawn at five levels of detail, each answering
one question and each cheap to reject before the next is drawn.

| # | Level | What it shows | The question |
|---|---|---|---|
| 1 | Sketch | Named places, the ways between them, where each team starts | Is this the right set of places, and is any quarter empty? |
| 2 | Ground plan | Streets at true width with their bends, the water's edge, every patch of ground as building, pavement, road, planting or water | Does it read as a city from above? |
| 3 | Massing | The ground plan stood up as grey blocks, under an orbit camera | Do the shapes and skyline work, and what hides what? |
| 4 | Walk | Eye-height stills at chosen spots in the massing, beside the same spot today | What do I see when I turn this corner? |
| 5 | Corner | One small piece built properly | Is the finish believable before the whole district gets it? |

## Using it

With **Plan** or **Both** chosen, a bar above the view names the plan and lists
its five levels. Each level shows the owner's latest verdict on its thread, the
bar gives the question that level answers, and **Discuss this level** opens the
thread. Pressing a level goes to where it is drawn:

- **Ground plan** is the **Map** showing the plan. It is the same viewer as
  today's map, with the same zoom, drag and slider
  ([LEVEL-REVIEW.md](LEVEL-REVIEW.md), "Moving around the map"), and pins and
  drawings work on it. A pin made here records that it was made on the plan.
  Landmarks the plan keeps are drawn from the built level's real footprints,
  not from the plan's stand-in boxes, once those have been read. **Both** adds
  everything else that stands today as a dashed orange outline.
- **Massing** is the **3D layout** showing the plan. **Plan** hides what stands
  today and shows the grey massing; **Both** keeps today and adds the plan's
  blocks in translucent green. The camera, pins and picking are the 3D
  layout's own, so a pin can be put on a proposed block.
- **Sketch**, **Walk** and **Corner** are sheets of their own. The sketch has a
  **Show today's roads** switch. Each walk stop is a pair, the proposal on the
  left and today on the right, from the same spot and heading at eye height;
  *something stands on this spot now* means today's camera is under or inside
  a structure. The corner is an orbit view of the one built piece.

The address keeps the choice: `&show=plan|both`, `&plan=<id>`, `&level=<level>`,
with `&view=3d` for the 3D layout and `&view=plan` for a sheet. Links from when
plans had a tab of their own (`&view=plan&level=ground`) still open the right
view. **Today** drops the plan from the address.

The walk and the 3D layout build the real district in the browser, so they need
WebGL and are slow on a software renderer.

## Order of work

The sketch and the ground plan are drawn and posted together, in one shot,
each with its own thread: the owner asked for this on 2026-12-15 so a review
takes one sitting ([LEVEL-DESIGN.md](LEVEL-DESIGN.md), principle 34). From
the massing on, a level is drawn after the one before it is agreed. The view
says so when a level has been drawn ahead of a verdict. A rejected sketch
takes its ground plan with it; a new plan is started instead. The corner is the last thing
drawn and the first thing built with real materials.

Board threads for a plan follow the writing rule in
[LEVEL-REVIEW.md](LEVEL-REVIEW.md#writing-a-thread): the drawing carries the
detail, the thread is a few plain sentences.

How a proposal should read when the owner opens it is in
[LEVEL-DESIGN.md](LEVEL-DESIGN.md), "How a proposal is shown": check a plan
against it before posting.

## What has been built

The owner agreed the Marina Bay basin plan on 2026-12-11 and it is being built
in stages, each one playable. **Today** on the review map always shows what
stands; **Both** shows what is still to come.

- **Built: the west bank, the river and the north side.** The river and its two
  bridges, Marina Boulevard and Raffles Quay in place of the straight ring
  roads, the three quay blocks and their towers, the Shenton row, Boat Quay's
  shophouses, the Padang and City Hall, the civic square and Marina Centre's
  west block. The data is `src/game/marina-river.ts`, the builder
  `src/game/marina-west-bank.ts`; `docs/MARINA-COMBAT.md`, "West bank", lists
  where the build departs from the drawing.
- **Built: the rounded bay edge, the south promenade and the Merlion terrace.**
  South of the Helix Bridge stairs the bay is a bowl that the promenade follows,
  and a stair drops from the bridge to a stone terrace on the islet's north side.
  The shape is `src/game/marina-basin.ts`, the builder
  `src/game/marina-bay-edge.ts`; `docs/MARINA-COMBAT.md`, "Bay edge", lists the
  departures.
- **Built: the bowed Helix Bridge and the rounded north-east corner.** The
  bridge swings south over the middle of the bay and lands further north on the
  museum side; the bay's north-east corner is a quarter circle. The line is
  `src/game/marina-helix.ts`; `docs/MARINA-COMBAT.md`, "Bowed bridge", lists the
  departures, the main one being that the rest of the north end stays straight.
- **Built: the conservatories as glasshouses.** The Flower Dome is long and low,
  the Cloud Forest short and tall, both lean, and each has a garden modelled
  inside that is seen through the glass. Nobody goes in; each is one solid oval.
  The builder is `src/game/marina-glasshouses.ts`. The owner asked for
  "only seen into first" on 2026-12-12, in conversation, not on the board.
- **Built: the bigger Esplanade.** Two long pointed shells covered in folded
  sunshades, splayed open towards the bay, on a concourse that runs back almost
  to the boulevard, with a roofed lane between them and a stair down at its
  north end. The builder is `src/game/marina-esplanade-shells.ts`. Built a
  little smaller than first drawn (`docs/MARINA-COMBAT.md`, "Esplanade shells").
- **Built: the Shoppes on the promenade.** Three humped halls against the
  hotel, a row of shopfronts on the water and a covered street between them,
  where Bayfront Road ran. Two squares cross it at the hotel's doors. The
  builder is `src/game/marina-shoppes.ts`; `docs/MARINA-COMBAT.md`,
  "The Shoppes", lists the departures. The owner agreed it in conversation on
  2026-12-13, not on the board. Its faces, shop windows, lanterns, trees and
  tables came the same day from the `shoppes-look` plan.
- **Built: the museum you can walk through.** Ten fingers closed to the
  ground in a moat, three doors into a round hall with a pool the rain falls
  into, and two stairs up to a gallery. The builder is
  `src/game/marina-museum.ts`; `docs/MARINA-COMBAT.md`, "The museum", lists the
  departures. The owner agreed it in conversation on 2026-12-13, not on the
  board.
- **Built: the Esplanade Mall.** A shopping arcade between the Esplanade's
  east stair and Bayfront Road: two blocks of shops with a passage in line
  with the stair, a covered walk on each long side, and a gallery upstairs
  reached by two stairs. The builder is `src/game/marina-arcade.ts`;
  `docs/MARINA-COMBAT.md`, "The Esplanade Mall", lists the departures. The
  owner agreed it in conversation on 2026-12-13, not on the board.
- **Built: the gardens without their road.** The east road and the straight
  avenue are gone. One walk winds past both conservatories, along a lake and
  through the Supertrees; a boardwalk crosses the lake; the lawn is planted
  with trees, shrubs and flower beds. The builder is
  `src/game/marina-gardens.ts`; `docs/MARINA-COMBAT.md`, "The gardens", lists
  the departures. Agreed on the review board on 2026-12-13.
- **Built: grass on the west bank.** Verges under the street trees, a river
  green and lawns (`src/game/marina-river.ts`). Agreed on the board the same
  day.
- **Not built yet:** the steps into the bay and the pavilion by the Shoppes,
  Marina Centre's east block, and the two team squares as spawns. The centre tower is not planned:
  the museum was built to do its job.

### Queenstown

The owner agreed the `courts` plan in conversation on 2026-12-14, on the
ground plan. It is being built in stages; `docs/QUEENSTOWN-LANDSCAPE.md`, "The
courts plan, as built", lists each stage and its departures.

- **Built: the bent roads.** The two ring roads are gone; Commonwealth Avenue,
  Mei Ling Street and six roads that bend are in (`src/game/queenstown-roads.ts`).
- **Built: Tanglin Halt market and the rail corridor.** A market hall, a
  second shop row and a square beside the old row, and the corridor as a
  trail between two banks with an old halt. The small team fight is played
  there, with the market as its cover.
- **Built: the blocks, the church, the town centre and the east side.** The
  Crescent, Stirling and playground blocks, the church with its folded roof,
  the hawker centre, square and cinema, the stadium and pool, the linear park,
  the car park and the second Dawson tower with its sky bridge.
- **Not built:** shops under the Stirling decks. The old straight footpaths
  have not been taken out.

## Smaller plans

A plan need not redraw a district. Two Marina Bay plans change only landmarks
and are drawn over the agreed basin plan's ground (`src/plans/marina-esplanade.ts`):
**A bigger Esplanade with its own shape** and **Conservatories that look like
glasshouses**. Each has one thread for all its levels, and its corner is the
landmark itself, modelled properly in `src/plans/marina-esplanade-corner.ts`.
Both were drawn from general knowledge of the buildings, with no reference image
captured. Both have since been built, on the owner's word in conversation. Pick a plan from the list in the plan bar, or
open `/debug?review=marina-bay&show=plan&plan=esplanade&view=plan&level=corner`.

A plan like this says so with `change`: a `frame`, the part of the district
it is about, and `adds`, the ids of what is new. The map and the sketch then
open on that frame instead of the whole district. What is new is green and
named, the rest of the ground is faded as the setting, landmarks in the sketch
are named on the map too, and whatever stands today under a new building is
marked in red as going. The sketch is drawn over the plan's own ground, so its
circles sit on streets that can be recognised. Opening one of the plan's
threads, or the thread named in `overview`, opens the plan with it.

**An arcade and a tower north-east of the bay** (`src/plans/marina-mall.ts`,
drawn 2026-12-12) is the next piece of the basin plan, redrawn on today's roads
and levels before it is built: the basin plan's two grey blocks would have stood
on the Esplanade's east stair and had no use in play. Not built. Open
`/debug?review=marina-bay&show=plan&plan=mall&view=plan&level=corner`.

**A deeper Shoppes on the water, with a street through it**
(`src/plans/marina-shoppes.ts`, drawn 2026-12-13) brought the Shoppes forward
onto Bayfront Road so it fronts the promenade. Drawn from the owner's
photographs of the Marina Bay Sands model. The halls, shopfronts, street and
squares are built and the plan now draws them from the built data; the steps
into the bay and the glass pavilion are still proposed. It has no corner. Open
`/debug?review=marina-bay&show=plan&plan=shoppes`.

**A museum you can walk through, in place of the tower**
(`src/plans/marina-museum.ts`, drawn 2026-12-13) answers the owner's doubt about
the tower: the ArtScience Museum stays where it is, grows, closes to the ground
and gets a hall behind three doors with a gallery upstairs, and the tower is not
drawn. It is drawn over the bigger Shoppes, from general knowledge of the
building. Its corner is `src/plans/marina-museum-corner.ts`. Built; the plan
now takes its sizes from the built museum. Open
`/debug?review=marina-bay&show=plan&plan=museum`.

**Shop windows and faces for the Shoppes** (`src/plans/marina-shoppes-look.ts`,
drawn 2026-12-13) changed how the built Shoppes looks and nothing else: the
owner called it ugly, a bunch of solid blocks. Every wall of glass is a row of
the engine's designed shop windows (`nightShopWindow`, as in Orchard) between
piers and under signs, with awnings, lanterns, trees and tables. The owner
agreed it in conversation the same day and it is built
(`src/game/marina-shoppes.ts`), so the plan now shows what stands. While it was
a proposal its walk showed the finished piece standing in the level beside
today. Open
`/debug?review=marina-bay&show=plan&plan=shoppes-look&view=plan&level=walk`.

**The gardens without their road** (`src/plans/marina-gardens.ts`, drawn
2026-12-13) is the basin plan's gardens in detail: the east road and the
straight path go, the lawn runs to the edge of the district, one walk winds
past both domes, round a new lake and through the Supertrees, and a boardwalk
crosses the lake as the short, open way. The owner agreed it on the board
and asked for more planting; it is built, and the plan draws what stands. Open
`/debug?review=marina-bay&show=plan&plan=gardens`. A new area that is water
or planting is drawn in its own colour under the dashed outline, with its
name.

**Grass back on the west bank** (`src/plans/marina-west-grass.ts`, drawn
2026-12-13) follows the grass audit in `docs/MARINA-COMBAT.md`: a verge under
the street trees of Marina Boulevard and Raffles Quay, a green along the
river, a lawn behind the Shenton row and smaller lawns by Boat Quay and in
Civic square. It adds only planting and moves nothing. It is drawn at the
sketch and the ground plan only, since grass has no massing. The owner agreed
it on the board and it is built; the plan draws the built grass. Open
`/debug?review=marina-bay&show=plan&plan=west-grass`.

A plan that changes the look of something built says what its corner stands in
for with `corner.replaces`, the name of a scene object. The walk then draws
each stop twice in the level as it stands, once with that object swapped for
the corner, and there is no grey massing picture. Both pictures, and the
corner's orbit view, are drawn with the rooms the game puts behind windows.

A street that stands today and is not in the plan is listed in
`change.removes`; the map draws it in red with its name and "goes".

## Other districts

**Raffles Place: a river, a bay and streets that bend**
(`src/plans/raffles-place-streets.ts`, drawn 2026-12-14) is the first plan
outside Marina Bay. Raffles Place was chosen because it is the plainest
diagram of the districts: a grid of straight streets, one tower alone in the
middle of each lawn, an empty south-east corner, and a river that is a strip
behind a wall. It also sits beside Marina Bay in the real city, so the river,
the quay blocks and the shophouse rows built there carry over. The plan is
drawn at the sketch and the ground plan, from general knowledge of the area
with no reference image captured. Its threads are `raffles-streets-1-sketch`
(posted 2026-12-14) and `raffles-streets-2-ground` (posted 2026-12-15). On
2026-12-15 the owner said to build it end to end without waiting for a verdict
on each level, so the build follows the ground plan as posted; what is built,
stage by stage, is in `docs/RAFFLES-PLACE.md`. Open
`/debug?review=raffles-place&show=plan&plan=streets&view=plan&level=ground`.

**Orchard: a boulevard that turns, and a street behind each side**
(`src/plans/orchard-bends.ts`, drawn 2026-12-14, **built 2026-12-15**: the
ground is copied into `src/game/orchard-layout.ts`, and what the build does
differently is in [ORCHARD.md](ORCHARD.md)). Orchard before the build was one
straight boulevard crossed by a grid inside a ring road, with every stamp on
the boulevard and little in the four corners. It was also mirrored across the
boulevard: the malls stood on the north side and TANGS on the south. The owner
asked on 2026-12-14 for that to be put right, so the plan draws ION, Wisma
Atria and Ngee Ann City on the south side and TANGS, Somerset plaza and
Emerald Hill on the north, each at the same place along the road as today.
Nothing in it is marked `keep` for that reason. The boulevard turns at Scotts
junction and again past Ngee Ann City; Paterson Road runs into Orchard Turn,
which bows behind the malls between their docks and a shophouse row; Scotts
Road has hotels fronting it; Cairnhill Road runs behind TANGS to the top of
Emerald Hill; the terraces follow a bent lane up from a new Peranakan Place.
From the crossing the view along the boulevard is closed by a corner block to
the west and by the bandstand and Plaza Singapura to the east, a little over
200 m each way. Drawn to the ground plan, which also gives the massing, from
general knowledge with no reference image captured; the hill is drawn flat. `strip` and `row` in the plan file draw a building line
that follows a street's curve. Threads, all posted to the board on 2026-12-14:
`orchard-bends-1-sketch`, `orchard-bends-2-ground`, `orchard-bends-3-massing`.
Open `/debug?review=orchard&show=plan&plan=bends&level=ground`.

**Little India: Serangoon Road on the slant, with lanes off both sides**
(`src/plans/little-india-serangoon.ts`, drawn 2026-12-16, **built the same
day**: the ground is copied into `src/game/little-india-layout.ts`, and what the
build does differently is in [LITTLE-INDIA.md](LITTLE-INDIA.md)). Little India
before the build was a grid of straight roads in a ring road, one building in
the middle of each lawn, and its places on the wrong sides of each other: the
heritage centre and Campbell Lane stood beside the villa on Tekka's side, and
the arcade far to the east. The plan runs Serangoon Road bending from the
south-west corner to the north-east, as the real road does. Tekka Centre,
Buffalo Road, Kerbau Road with the villa, the temple and Race Course Road are
west of it, with Farrer Park field in the north-west corner. The arcade,
Campbell Lane, the heritage centre, Dunlop Street with a mosque, Kampong Kapor
church and green, Rowell Road and Mustafa are east of it. Tekka is the only
block marked `keep`. Every street has a row of shophouses down each side; the
rows were set out by walking each street and keeping whatever frontage was
clear of the other streets and the landmarks, and each stretch has a plain rear
block where the ground behind it was free. Drawn at the sketch and the ground
plan together, from general knowledge with no reference image captured. The
owner said on 2026-12-16 that the build could go ahead without a verdict, so
both threads were posted and the build followed at once. Threads:
`little-india-serangoon-1-sketch`, `little-india-serangoon-2-ground`,
`little-india-serangoon-3-built` and `little-india-arenas-1`. Open
`/debug?review=little-india&show=plan&plan=serangoon&level=ground`.

**Geylang: Geylang Road with its lorongs off both sides, from the river to Geylang Serai**
(`src/plans/geylang-lorongs.ts`, drawn 2026-12-16, **built the same day**: the ground is copied into
`src/game/geylang-layout.ts`, and what the build does differently is in [GEYLANG.md](GEYLANG.md)). Geylang before
the build was six straight lanes crossing three straight roads inside a ring road, with the market, the mosque, a
coffee shop, the temple and a block of flats in one line, the market at the west end and a straight canal along the
back. The plan draws the comb: Geylang Road bows across the middle from a bridge on the Kallang River to Geylang
Serai, ten numbered lorongs run off it (odd numbers north to Sims Avenue, even numbers south to Guillemard Road), and
the three big roads fan out from the bridge. The mosque and the temple are `keep` and stand exactly where they did,
with Aljunied Road passing between them. The market moves to the east end beside Wisma Geylang Serai and the bazaar
ground, with Joo Chiat Complex and a Malay village south of them and a tower at Paya Lebar; the flats move north of
Sims Avenue beside the railway and Aljunied station; the canal becomes the river down the west edge. The rows were
set out by walking each street and keeping whatever frontage was clear of the other streets, the lots and the rows
already placed, as in Little India and Kampong Glam, with the main roads first. The drawing was pushed a second time
the same day with the rows set a little further back from the lorongs (a five-foot way stands in front of its wall).
Drawn at the sketch and the ground plan together, from general knowledge with no reference image captured. The owner
approved the build in advance on 2026-12-16, so both threads were posted and the build followed at once. Threads:
`geylang-lorongs-1-sketch`, `geylang-lorongs-2-ground`, `geylang-lorongs-3-built` and `geylang-arenas-1`. Open
`/debug?review=geylang&show=plan&plan=lorongs&level=ground`.

**Toa Payoh: the first new town, with Central, the park, the dragon and the Lorong 8 market**
(`src/plans/toa-payoh-town.ts`, drawn 2026-12-19, **built the same day**: the ground is copied into
`src/game/toa-payoh-layout.ts`, and what the build does differently is in [TOA-PAYOH.md](TOA-PAYOH.md)). Toa Payoh
before the build was three straight roads crossing three inside a ring road, with one thing in each square and four
squares nearly empty. The plan keeps the dragon court with its two blocks, the Town Park's pond, lookout and paver
path, the Y-shaped block and the school field where they stand (all `keep`). Toa Payoh Central is new in the
north-west: the HDB Hub over its bus interchange, the station at the foot of a pedestrian mall, two shop rows and the
library on a square. Lorong 6 bends between Central and the park and on round the dragon court to Jalan Toa Payoh,
which crosses the whole map; Lorong 4 runs north to south; four smaller roads come off them. The market moves to the
north-east as the Lorong 8 market and food centre, Shuang Lin Monastery and its pagoda take the south-east, the
stadium and the swimming complex the south-west, and a temple with an opera stage and a community club stand where the
old hub was. Nineteen slab blocks stand round five courts with covered walks, and the pond loses its corners. Drawn at
the sketch and the ground plan together, from general knowledge with no reference image captured. The owner approved
the build in advance on 2026-12-16 and said "Go on with Toa Payoh" on 2026-12-19, so both threads were posted and the
build followed at once. Threads: `toa-payoh-town-1-sketch`, `toa-payoh-town-2-ground`, `toa-payoh-town-3-built` and
`toa-payoh-arenas-1`. Open `/debug?review=toa-payoh&show=plan&plan=town&level=ground`.

**Bishan: the river let out of its canal, and the town south of it**
(`src/plans/bishan-river-town.ts`, drawn 2026-12-19, **built the same day**: the ground is copied into
`src/game/bishan-layout.ts`, the park's heights are `src/game/bishan-ground.ts`, and what the build does differently
is in [BISHAN.md](BISHAN.md)). Bishan before the build was two straight roads crossing three inside a ring road, a
river drawn as a sine wave of boxes with one straight path beside it, and pairs of slabs each alone on a square of
lawn. The plan keeps the park's oval pavilion (a reviewed reference feature), the housing precinct with its
galleries, the ground-level station and the field with the practice range where they stand (all `keep`). The river
becomes a bending stream across the whole map, crossed by three footbridges and three lines of stepping stones, with
a path down each bank, a lotus pond in the west, a playground lawn and a café inside the big bend, steps down to the
water and Recycle Hill in the east. Ang Mo Kio Avenue 1 bends along the park's north side, Marymount Road and Bishan
Road cross the river on causeways, Bishan Street 22 follows the south bank and Braddell Road crosses the south. North
of the avenue are Ang Mo Kio's blocks, the shelter court between three of them and the Mayflower market. South of the
park Junction 8 gets ways through it, with the bus interchange on Bishan Place, the library, the community club and
the pools round it, the station and the stadium across Bishan Road, and Sin Ming's blocks and Kong Meng San in the
south-west. What the ground plan cannot show is that the banks slope: the built river lies in a valley you walk down
into and wade. Drawn at the sketch and the ground plan together, from general knowledge with no reference image
captured. The owner approved the build in advance on 2026-12-16, so both threads were posted and the build followed
at once. Threads: `bishan-river-town-1-sketch`, `bishan-river-town-2-ground`, `bishan-river-town-3-built` and
`bishan-arenas-1`. Open `/debug?review=bishan&show=plan&plan=river-town&level=ground`.

**Punggol: the waterway through the middle, the strait along the north**
(`src/plans/punggol-waterway-town.ts`, drawn 2026-12-19, **built the same day**: the ground is copied into
`src/game/punggol-layout.ts`, and what the build does differently is in [PUNGGOL.md](PUNGGOL.md)). Punggol before
the build was a grid of straight roads inside a ring road, with the waterway as a straight channel of boxes along one
side, the sea as a square in the opposite corner, on the south side of the town, and the mall alone on a lawn far
from the water. The plan turns the map so that north is up and the strait is along the top, and keeps nothing where
it stood. My Waterway bends across the whole town between planted banks, with a promenade each side and seven ways
over it: the Jewel, Kelong, Adventure and Sunrise footbridges, two road bridges and a crossing under the LRT.
Waterway Point and the town square stand on the south bank with SAFRA, the station, the bus interchange and One
Punggol round them. The LRT runs north over the water on a viaduct to Riviera. Old Punggol Road leads under its rain
trees to Punggol Point, where the jetty, a lookout, a riding stable and the Settlement's restaurants are, and Punggol
Promenade follows the shore from edge to edge. Flats stand in precincts, each with a car park under a roof garden.
The Upper Thomson checkpoint moves to the south edge and the practice range to the school field. What the ground
plan cannot show is that the waterway lies below the promenades behind a rail and is not entered. Drawn at the sketch
and the ground plan together, from general knowledge with no reference image captured. The owner approved the build
in advance on 2026-12-16 and asked for Punggol on 2026-12-19, so both threads were posted and the build followed at
once. Threads: `punggol-waterway-town-1-sketch`, `punggol-waterway-town-2-ground`, `punggol-waterway-town-3-built` and
`punggol-arenas-1`. Open
`/debug?review=punggol&view=plan&plan=waterway-town&level=sketch`.

**Woodlands: the Causeway in the north-west, one long waterfront, and a town centre round the station**
(`src/plans/woodlands-town.ts`, drawn 2026-12-21, **built the next day**: the ground is copied into
`src/game/woodlands-layout.ts`, and what the build does differently is in [WOODLANDS.md](WOODLANDS.md)).
Woodlands before the build was two straight roads crossing two inside a ring road: the Causeway ran out from the
middle of the map and cut the waterfront in two, the strait was three rectangles of water, Admiralty Park was a grid
of trees west of it, the mall and the civic block stood alone on a lawn and the MRT ran down the east edge. The plan
puts Woodlands Checkpoint and the Causeway in the north-west with the railway on the Causeway's shoulder and a train
checkpoint beside it. East of it the shore curves out as Woodlands Waterfront Park, with a promenade along a sea wall
and the jetty in the middle, and in again at Admiralty Park, where a boardwalk crosses Sungei Cina's mouth. The
North-South Line crosses the middle on its viaduct from Marsiling station to Woodlands station, where Causeway
Point, the Civic Centre and its square stand round the station's plaza, with the bus interchange and Woods Square
across the tracks. Marsiling Mall and Marsiling Park are by Marsiling station, the stadium is east of the town
centre, and flats stand along Avenues 3, 5 and 7. All three checkpoints to other districts keep their places, and
the practice range moves to the stadium's field. What the ground plan cannot show is that the strait lies below the
promenade behind a rail or a line of rocks and is not entered. Drawn at the sketch and the ground plan together,
from general knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and
asked on 2026-12-21 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `woodlands-town-1-sketch` and `woodlands-town-2-ground`, then `woodlands-town-3-built` and
`woodlands-arenas-1` for what was built. Open
`/debug?review=woodlands&view=plan&plan=town&level=sketch`.

**Bukit Timah: the hill in the north, the Rail Corridor over its truss and Beauty World at the junction**
(`src/plans/bukit-timah-hill-and-corridor.ts`, drawn 2026-12-22, **built the same day**: the ground is copied into
`src/game/bukit-timah-layout.ts`, its heights are in `src/game/bukit-timah-ground.ts`, and what the build does
differently is in [BUKIT-TIMAH.md](BUKIT-TIMAH.md)). Bukit Timah before the build was two straight roads crossing three
inside a ring road, with the hill as a stepped ramp on the west edge, the Rail Corridor a straight strip under a truss
nobody could get onto, and the station, the market hall and three bungalows alone on lawns. The plan brings Upper
Bukit Timah Road down from the north-west to the Beauty World junction, where Bukit Timah Road goes on east, Jalan
Jurong Kechil west and Jalan Anak Bukit south. The Rail Corridor runs beside the road at the hill's foot, climbs a
bank, crosses Bukit Timah Road and the canal on the truss and reaches the old station on a yard at the same height.
The hill fills the north and rises to a summit: the visitor centre at the end of Hindhede Drive, Hindhede Quarry's
lake under its face, Summit Road and four paths. West of the junction are Beauty World Centre with an arcade through
it, Bukit Timah Shopping Centre, the station's entrances and Cheong Chin Nam Road's shophouses; south of it the food
centre and Bukit Timah Plaza; round them Toh Yi's flats, four condominiums, landed houses on bending roads, three
black-and-white bungalows and King Albert Park green. Every checkpoint moves to the road that leads to its district.
What the ground plan cannot show is how high the hill and the bank stand, the trees, the five-foot ways, and that the
quarry and the canal lie below their banks behind rails. Drawn at the sketch and the ground plan together, from
general knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and asked
on 2026-12-21 and 22 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `bukit-timah-hill-and-corridor-1-sketch` and `bukit-timah-hill-and-corridor-2-ground`. Open
`/debug?review=bukit-timah&view=plan&plan=hill-and-corridor&level=sketch`.

**Upper Thomson: the road down the middle, the estates beside it and the reservoir forest to the west**
(`src/plans/upper-thomson-road-and-reservoir.ts`, drawn 2026-12-22, **built the same day**: the ground is copied into
`src/game/upper-thomson-layout.ts`, and what the build does differently is in [UPPER-THOMSON.md](UPPER-THOMSON.md)).
Upper Thomson before the build was three straight roads crossing three inside a ring road, with the reservoir as two
rectangles of water on the west edge, the forest a strip of trees beside them, one row of shops facing another, and
the mall, the station and the food centre alone on lawns; the road it is named for ran east and west. The plan runs
Upper Thomson Road down the middle with bends in it. West of it are the eating strip's shophouses in two rows with a
roofed lane between them, a five-foot way under one awning and parking in front, the coffee shop on the Venus Drive
corner, Casuarina Road's row and Thomson Ridge's, the landed houses of Thomson Hills, Soo Chow Garden and Windsor
Park on roads that bend, and a plant nursery; then the forest, with Windsor Nature Park's pavilion, its trails, the
Hanguana Trail's boardwalk past a marsh, a lookout tower, and Lower Peirce Reservoir in the north-west with a
boardwalk along its bank, a fishing jetty and the reservoir park. East of the road are the station, Thomson Plaza
with two arcades through it, Shunfu Mart, the flats of Sin Ming and Shunfu, a community club and the neighbourhood
green. Every checkpoint moves to the road that leads to its district. What the ground plan cannot show is the
awnings, tables and parked cars, that the forest stands thick off its trails, and that the reservoir lies below a
rail and is not entered; the forest's low rise is not in the plan. Drawn at the sketch and the ground plan together,
from general knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and
asked on 2026-12-21 and 22 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `upper-thomson-road-and-reservoir-1-sketch` and `upper-thomson-road-and-reservoir-2-ground`. Open
`/debug?review=upper-thomson&view=plan&plan=road-and-reservoir&level=sketch`.

**Changi: the airport round Jewel, and Changi Village on its point, with the sea to the north and east**
(`src/plans/changi-airport-and-point.ts`, drawn 2026-12-22, **built the same day**: the ground is copied into
`src/game/changi-layout.ts`, and what the build does differently is in [CHANGI.md](CHANGI.md)). Changi before the
build was three straight roads crossing two inside a ring road, with the terminals in a row along the north edge, the
apron along the south, the dome alone on a lawn, the sea a strip down the east edge and no village; it was the wrong
way up. The plan turns it round. The sea runs along the north and down the east side. Changi Village is on its
point in the north with the hawker centre, two rows of shops, the bus terminal, the ferry terminal and the bumboats'
jetty, Changi Creek and its footbridge, the Coastal Boardwalk to the west and Changi Beach Park to the east. The
airport is south of it: Jewel in the middle with Terminals 1, 2 and 3 on three sides, Airport Boulevard looping
between them under the departure viaduct, the Skytrain and two link bridges, the tower and the station to the south,
and the apron behind a fence to the north and east. Loyang Avenue, Changi Village Road, Nicoll Drive and Changi Coast
Road join the two round the airfield, and Airport Cargo Road on the west. Every checkpoint moves with the ground.
What the ground plan cannot show is that the sea lies below a wall, a rail or rocks and is not entered, and that the
terminals are halls open at the kerb. Drawn at the sketch and the ground plan together, from general knowledge with
no reference image captured. The owner approved the build in advance on 2026-12-16 and asked on 2026-12-21 and 22 to
go on with the next maps, so both threads were posted and the build followed at once. Threads:
`changi-airport-and-point-1-sketch` and `changi-airport-and-point-2-ground`, then `changi-airport-and-point-3-built`
and `changi-arenas-1` for what was built. Open `/debug?review=changi&view=plan&plan=airport-and-point&level=sketch`.

**Botanic Gardens: garden rooms on the hills that were there**
(`src/plans/botanic-gardens-rooms.ts`, drawn 2026-12-23, **built the same day**: the ground is in
`src/game/botanic-gardens-layout.ts` and `botanic-gardens-ground.ts`, and what the build does differently is in
[BOTANIC-GARDENS.md](BOTANIC-GARDENS.md)).
A second pass and not a clean slate. The November map had its hills, its valley, its lakes and its landmarks in the
right places, but straight paths, bare lawns and landmarks that were shells. The plan keeps the shape of the land and
redraws what lies on it: curved walks, hedged gardens, small woods and folds in the lawns, rooms inside the houses, a
canopy walk through the rain forest and a way up to the top of the waterfall. Drawn at the sketch and the ground plan
together, from general knowledge with no reference image captured. As with Tuas, the owner had approved the build in
advance, so both threads were posted and the build followed at once. Threads: `botanic-rooms-1-sketch` and
`botanic-rooms-2-ground`, then `botanic-rooms-3-built` and `botanic-arenas-1` for what was built. Open
`/debug?review=botanic-gardens&view=plan&plan=garden-rooms&level=sketch`.

**Pulau Ubin: an island you go round**
(`src/plans/pulau-ubin-kampong-island.ts`, drawn 2026-12-23, **built the same day**: the ground is in
`src/game/pulau-ubin-layout.ts` and `pulau-ubin-ground.ts`, and what the build does differently is in
[PULAU-UBIN.md](PULAU-UBIN.md)).
Ubin before the build was a flat field in a square of straight roads, with two rows of houses, one round quarry and a
boardwalk drawn as a rectangle. The plan keeps the jetty, the ferry and the idea of going round, and draws the rest
again: a shore with bays, a creek and points, a village street and a kampong whose lanes bend, two quarries, a hill you
climb, ponds, rough trails in the west, and a boardwalk that loops out over the flats. Drawn at the sketch and the
ground plan together, from general knowledge with no reference image captured. The owner had approved the build in
advance, so both threads were posted and the build followed at once. Threads: `ubin-island-1-sketch` and
`ubin-island-2-ground`, then `ubin-island-3-built` and `ubin-arenas-1` for what was built. Open
`/debug?review=pulau-ubin&view=plan&plan=kampong-island&level=sketch`.

**Tuas: the strait, the port and the end of the line**
(`src/plans/tuas-shore.ts`, drawn 2026-12-23, **built the same day**: the ground is copied into
`src/game/tuas-layout.ts`, and what the build does differently is in [TUAS.md](TUAS.md)).
Tuas before the build was a square grid of roads with the sea as a strip down one side, a dry dock that could only be
looked at and the railway running off the east edge. The plan gives it its coast: the checkpoint and the Second Link in
the north-west, a marina behind a breakwater, a seawall road round the reclaimed corner, then the container port and a
shipyard along the south. Tuas Link moves to the middle, on a viaduct that comes in beside Pioneer Road and bends north.
The tank farm and the process plant stand beside each other west of it, with a dormitory to the north, and workshops,
factories and the laydown yard with the practice range lie to the east. Drawn at the sketch and the ground plan together,
from general knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and asked
on 2026-12-23 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `tuas-shore-1-sketch` and `tuas-shore-2-ground`, then `tuas-shore-3-built` and `tuas-arenas-1` for what was
built. Open `/debug?review=tuas&view=plan&plan=industrial-shore&level=sketch`.

**Sentosa: the resort shore, two hills and three curved beaches**
(`src/plans/sentosa-island.ts`, drawn 2026-12-23, **built the same day**: the ground is copied into
`src/game/sentosa-layout.ts`, and what the build does differently is in [SENTOSA.md](SENTOSA.md)).
Sentosa before the build was four straight roads in a ring: the monorail ran straight across the north, the fort was
a ramp of terraces, the lagoon was a box and the beach one straight strip. The plan keeps the boardwalk's landing and
puts Resorts World either side of it, the studio park behind, Imbiah's wooded hill in the middle with the cable car,
the luge and a lookout, and Fort Siloso on a hill of its own at the north-west end with a tunnel through it and the
Skywalk to it. Siloso, Palawan and Tanjong are three bays with islets off them. The Sentosa Express runs north to
south to the beach, the cove and its marina are in the east, and the golf lawn carries the practice range. What the
ground plan cannot show is how high the hills stand. Drawn at the sketch and the ground plan together, from general
knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and asked on
2026-12-21 and 22 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `sentosa-island-1-sketch` and `sentosa-island-2-ground`, then `sentosa-island-3-built` and
`sentosa-arenas-1` for what was built. Open `/debug?review=sentosa&view=plan&plan=island&level=sketch`.

**HarbourFront: one curved harbour shore from Keppel Bay to the wharf, with the town behind it under Mount Faber**
(`src/plans/harbourfront-harbour.ts`, drawn 2026-12-22, **built the same day**: the ground is copied into
`src/game/harbourfront-layout.ts`, and what the build does differently is in [HARBOURFRONT.md](HARBOURFRONT.md)).
HarbourFront before the build was three straight roads crossing three inside a ring road: the harbour was one
rectangle of water, VivoCity and the cruise hall were two boxes side by side on a lawn, the cable car ran down the
middle of the map and the north half was three sheds in a row. The plan gives the harbour one shore from edge to
edge: Keppel Bay's marina under the Reflections towers, the ferry terminal and the cruise centre on a straight quay
with the liner alongside, VivoCity's promenade, the Sentosa Boardwalk setting off over the water, St James Power
Station and Keppel wharf. Telok Blangah Road bends across the middle with the West Coast Highway on a viaduct beside
it; HarbourFront Avenue, HarbourFront Place and Sentosa Gateway run down from it to the water. The HarbourFront
towers stand west of HarbourFront Centre, with the cable car's station in Tower Two. North of the highway are Mount
Faber's shoulder, the Telok Blangah flats, Seah Im Food Centre, the bus interchange, Keppel Distripark and the Bukit
Purmei flats. The Queenstown checkpoint, the boardwalk's crossing and Mount Faber's stair keep their places, and the
practice range stays on the gateway lawn. What the ground plan cannot show is that the harbour lies below the quay
behind a wall, a rail or rocks and is not entered. Drawn at the sketch and the ground plan together, from general
knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and asked on
2026-12-21 and 22 to go on with the next maps, so both threads were posted and the build followed at once.
Threads: `harbourfront-harbour-1-sketch` and `harbourfront-harbour-2-ground`, then `harbourfront-harbour-3-built` and
`harbourfront-arenas-1` for what was built. Open
`/debug?review=harbourfront&view=plan&plan=harbour&level=sketch`.

**Jurong Lake: the lake with both gardens in it, and the town round the station**
(`src/plans/jurong-lake-town.ts`, drawn 2026-12-21, **built the same day**: the ground is copied into
`src/game/jurong-lake-layout.ts`, and what the build does differently is in [JURONG-LAKE.md](JURONG-LAKE.md)).
Jurong Lake before the build was two straight roads crossing two inside a ring road: a square of water with a square
island on a straight causeway, the Japanese Garden as a pond in a corner, the Science Centre across the town from the
lake and the MRT along the south, so the town was upside down. The plan turns the map so that north is up. The lake
runs north to south with a curved shore and a promenade all the way round, and the Chinese Garden and the Japanese
Garden are two islands in it, reached by the Pagoda Bridge from the north shore, the White Rainbow Bridge from the
east, the Bridge of Double Beauty between them and a timber bridge to the west shore. Lakeside Garden is on the west
shore and the Science Centre and the garden's entrance on the east. The East-West Line runs along the north from
Lakeside station to Jurong East, where Westgate and Jem stand either side of the station's plaza, with JCube across
the line and the bus interchange, Jurong Town Hall and IMM to the south. Both checkpoints keep their places, and the
practice range moves to a lawn on the south-east shore. What the ground plan cannot show is that the lake lies below
the promenade behind a line of rocks and is not entered. Drawn at the sketch and the ground plan together, from
general knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16 and asked
on 2026-12-21 to go on with the next maps, so both threads were posted and the build followed at once. Threads:
`jurong-lake-town-1-sketch`, `jurong-lake-town-2-ground`, `jurong-lake-town-3-built` and `jurong-lake-arenas-1`. Open
`/debug?review=jurong-lake&view=plan&plan=lake-town&level=sketch`.

**Tampines: a town round its market, its Hub and its three malls**
(`src/plans/tampines-town.ts`, drawn 2026-12-16, **built the same day**: the ground is copied into
`src/game/tampines-layout.ts`, and what the build does differently is in [TAMPINES.md](TAMPINES.md)). Tampines before
the build was a square grid of straight roads with one thing in each square, and its north and south were empty. The
plan keeps the Round Market and Our Tampines Hub where they stand (both are `keep`), puts shop rows round the market,
lays Tampines Central Park north of the Hub, and builds a town centre south of Avenue 5: Century Square, the bus
interchange and Tampines Mall round a square, the station under a viaduct that crosses the whole map, Tampines 1 and
two office towers. Thirty blocks of flats stand round courts in nine groups, the quarry is a rounded lake in the
north-east and the Eco Green is in the south-west. Drawn at the sketch and the ground plan together, from general
knowledge with no reference image captured. The owner approved the build in advance on 2026-12-16, so both threads
were posted and the build followed at once. Threads: `tampines-town-1-sketch`, `tampines-town-2-ground`, `tampines-town-3-built` and `tampines-arenas-1`. Open
`/debug?review=tampines&show=plan&plan=town&level=ground`.

**Katong / Joo Chiat: Joo Chiat Road down to East Coast Road, with Koon Seng Road and the streets off it**
(`src/plans/katong-joo-chiat-streets.ts`, drawn 2026-12-16, **built the same day**: the ground is copied into
`src/game/katong-joo-chiat-layout.ts`, and what the build does differently is in
[KATONG-JOO-CHIAT.md](KATONG-JOO-CHIAT.md)). Katong before the build was two straight roads crossing three inside a
ring road, with six identical rows of terraces between them, a red block, a pavilion and a lawn. The plan draws the
streets: Joo Chiat Road from Geylang Serai at the top down to East Coast Road, Koon Seng Road with its two pastel rows
behind front gardens, Joo Chiat Place and Joo Chiat Terrace parallel to it, Tembeling Road and Everitt Road across
them, Still Road down the east, Dunman Road across the whole district with the food centre at Onan Road, and East
Coast Road along the south with the Red House, the temple on Ceylon Road, the laksa corner, the kueh shops, Roxy
Square, Katong Square, i12 Katong, the antique house, Parkway Parade, the church and Karikal Mahal. A back lane runs
behind every row. Nothing is `keep`: no building of the old map stands where it stood. Joo Chiat Complex is not drawn,
because Geylang's build has it; this map starts south of it. The rows were set out by walking each street and keeping
whatever frontage was clear of the other streets, the lots and the rows already placed, as in Geylang, with East Coast
Road and Koon Seng Road first. The drawing was pushed again the same day with the pocket garden cut into Koon Seng
Road's north row, the passage beside Rumah Bebe and i12's court widened. Drawn at the sketch and the ground plan together, from general knowledge with no reference
image captured. The owner approved the build in advance on 2026-12-16, so both threads were posted and the build
followed at once. Threads: `katong-joo-chiat-streets-1-sketch`, `katong-joo-chiat-streets-2-ground`,
`katong-joo-chiat-streets-3-built` and `katong-joo-chiat-arenas-1`. Open
`/debug?review=katong-joo-chiat&show=plan&plan=streets&level=ground`.

**Kampong Glam: the mosque at the head of Bussorah Street, with its lanes round it**
(`src/plans/kampong-glam-quarter.ts`, drawn 2026-12-16, **built the same day**: the ground is copied into
`src/game/kampong-glam-layout.ts`, and what the build does differently is in [KAMPONG-GLAM.md](KAMPONG-GLAM.md)).
Kampong Glam before the build was a grid of straight roads in a ring road. The mosque and the palm mall were right,
but Haji Lane was on the wrong side of them, a mall stood where the lanes belong, and the north was terraces alone
on paving. The plan keeps the mosque, the mall and its cream shop rows exactly where they stand (all three are
`keep`), and for that reason is turned from the compass: the mall runs up the map from the mosque to Beach Road.
Arab Street, Haji Lane and Bali Lane run side by side east of the mall, with a field on Ophir Road for the bazaar.
Kandahar Street and Sultan Gate are west of it, and the Istana moves a short way west into walled grounds at the end
of Sultan Gate, with the yellow mansion beside its gate. Beach Road crosses the top and North Bridge Road passes
behind the mosque on a slant; the mall with its upper floors moves down to Victoria Street beside a new Bugis
Junction; Hajjah Fatimah Mosque and Malabar Mosque close the two west corners and Parkview Square stands across Ophir
Road. The rows were set out by walking each street and keeping whatever frontage was clear of the other streets and
the landmarks, as in Little India. Drawn at the sketch and the ground plan together, from general knowledge with no
reference image captured. The owner approved the build in advance on 2026-12-16, so both threads were posted and the
build followed at once. Threads: `kampong-glam-quarter-1-sketch`, `kampong-glam-quarter-2-ground`,
`kampong-glam-quarter-3-built` and `kampong-glam-arenas-1`. Open
`/debug?review=kampong-glam&show=plan&plan=quarter&level=ground`.

**Chinatown: lanes between two big roads, and a hill on the east**
(`src/plans/chinatown-lanes.ts`, drawn 2026-12-14). Chinatown before this plan was a
grid of equal blocks inside a ring road: shophouses only down the middle
column, People's Park Complex and both temples as single blocks on lawns, and
empty blocks along every edge. The plan takes the ring road away. New Bridge
Road bows down the west side and South Bridge Road down the east, the lanes
fill the ground between them, and each lane ends at a gate: a new Jamae
Mosque, Sri Mariamman and the Buddha Tooth temple, the last two each moved one
block south. East of South Bridge Road the lawn becomes Ann Siang Hill with
Club Street curving over it; Keong Saik Road bends through the south-west.
Pagoda Street, Smith Street (its arena, open shops and falling roof),
Chinatown Complex and Kreta Ayer square stay. Drawn at the sketch and the
ground plan, from general knowledge with no reference image captured. The owner asked for the ground plan in conversation on
2026-12-14, before any verdict on the sketch. Drawing it moved a few things
from the sketch: the mosque and Sri Mariamman sit either side of Pagoda
Street where it meets South Bridge Road, the tooth temple is at the south end
past Sago Street, and Hong Lim Park is between the two big roads with a new
China Square in the north-east corner. Its ground thread is
`chinatown-lanes-2-ground`. The owner agreed the ground plan in conversation
on 2026-12-14, not on the board. The massing is the ground plan stood up: the
rows are three storeys, and the tall things are People's Park Complex on the
west, a slab of flats over Hong Lim market on the north, the tooth temple at
the south end and Sri Mariamman's gate tower in the middle. It has been looked
at from above only; its thread is `chinatown-lanes-3-massing`. Its sketch
thread `chinatown-lanes-1-sketch` was posted to the board on 2026-12-14 with a
badly formed map key, so it shows a false "level has changed" warning. Open
`/debug?review=chinatown&show=plan&plan=lanes&level=ground`.

**Built on 2026-12-14**, after the owner looked at the massing and said to go
straight to building. The roads, areas and lanes are copied from the plan's
ground into `src/game/chinatown-layout.ts`, and `chinatown-scene.ts` builds
from that. What departs from the drawing: Ann Siang Hill is flat (the rows on
it bend with Club Street but nothing climbs), the footbridge over New Bridge
Road is not built, the rows are the same simple shophouse the district already
had, and the wide lanes got stalls the plan did not draw. The three checkpoints
to other districts moved off the old ring road onto the ends of the new roads.
Every thread on the plan now shows "level has changed", which is true.

**Arenas, 2026-12-15.** Chinatown has four: Smith Street, kept as it was
(the `lanes` build left its rows, lane and shops where they stood), Complex
market and Sri Mariamman for four a side, and Pagoda to Sago for eight a side,
which holds the other two of them. None has match-only cover. What changed in
the district for them:

- Sri Mariamman's court is open. The hall that filled it is now a shrine in
  the middle under its three towers, with a hall on six pillars between it and
  the gate, a flagstaff in the gate's mouth and two small shrines in the west
  corners. The gate tower has a passage through its foot, the north wall a
  side door to Pagoda Street and the west wall a back door to the back lane,
  as the sketch asked.
- Pagoda Street's east end has flower stalls down the temple's wall and the
  mosque's, and a rain tree at the mosque's corner that comes down across it
  (`pagoda-tree`).
- Smith Street's food street goes on east of the back lane to South Bridge
  Road: stalls down both sides and tables down the middle. Before, that
  stretch was bare paving.
- Chinatown Complex has two lines of market stalls across its floor, their
  gaps out of step, so the hall is crossed by its aisles and not seen through
  from end to end; roller shutters along its south side come down in the
  Complex market arena (`market-shutters`). Temple Street's stalls carry on
  west past the hall.
- A stall and a street altar stand where Temple Street crosses the back lane.
- Stalls in a row west or north of the origin had no colour (a negative index
  into the palette), drew white and cost a draw each. They take their colour
  now, which also took the district from 286 scene children to 273.

A whole-district plan now names its landmark places on the ground map, in
italics, as a plan with `change` already did: block names are hidden until the
map is zoomed in, and a temple with no name on the first screen reads as one
more grey box.

**Queenstown: courts, a town centre and the rail corridor**
(`src/plans/queenstown-courts.ts`, drawn 2026-12-14). Queenstown as built is
two square ring roads with one block alone in each lawn. Under 3% of the land
is solid building, and the six slab blocks stand on void-deck columns, so on
foot the estate is an open field with posts; the east strip and the north-east
corner hold a tower each and little else. The plan groups the blocks round
courts closed by short blocks, shops under the decks and a multi-storey car
park, makes a town centre of the market row, the ball court and a new hawker
centre, curves Margaret Drive and Commonwealth Crescent up the hill, and turns
the straight green strip into the rail corridor, a trail in a cutting that
crosses the map on the slant. It paves nothing new: the lawns and the estate
green stay grass. The viaduct, the station and its train, the six blocks with
their decks, stairs and furniture, the hillside terraces, the library, the four
towers and every stamp stay where they are. The `queenstown-green` team arena
does not: the owner said on 2026-12-14 that it is not worth keeping as it is,
so the small team fight is redrawn in the Tanglin Halt market hall, the shop
row and the cutting (LEVEL-DESIGN.md, principle 33).
Drawn at the sketch and the ground plan, from general knowledge with no
reference image captured; nothing is built. The owner asked for the ground
plan in conversation on 2026-12-14, before any verdict on the sketch. On the
ground the two ring roads go. Commonwealth Avenue stays straight under the
viaduct, and the rest bend: Margaret Drive down past the library, Commonwealth
Crescent round the top block and down the west side past the church, Stirling
Road across the hill, Queen's Crescent round the town centre, Strathmore Avenue
down the east side, Tanglin Halt Road round the market. The whole estate is
drawn as grass with the roads, yards and blocks on it. Drawing it moved a few
things from the sketch: the town square is west of the ball court, with the
hawker centre on its north side and the cinema east of the court; the main
road passes east of the church, not west; and the corridor leaves by the south
edge, with a plain walk carrying on to Dawson. The cutting is not drawn as a
cutting: the format has no ground levels, so it shows as a walk on grass. The
kept slab blocks show as their columns, because that is what stands; the paved
pad under each is drawn so the block can be found. Its threads are
`queenstown-courts-1-sketch` and `queenstown-courts-2-ground`, both posted on
2026-12-14. Open
`/debug?review=queenstown&show=plan&plan=courts&level=ground`.

**Yishun: a town round its centre, with the reservoir and the dam**
(`src/plans/yishun-town.ts`, drawn 2026-12-14). Yishun is the most exposed of
the built-up districts, and the map shows why: twelve lawns inside a square
ring road, and every block of flats standing on six posts in the middle of
one, so at eye level a block hides nothing. Only Northpoint and the market
stalls stop a view. The south edge and the east field are empty. The plan
turns the flats to stand round courts with a coffee shop, a lift lobby and a
hedge at their feet, bends the ring road as the real Yishun Ring Road bends,
puts a bus interchange beside the station, rounds the pond and gives it a
lookout, and brings Lower Seletar reservoir into the south-east with the dam
across it as the short, open way. Northpoint and its terrace, the station,
the straight viaduct and its train, Chong Pang market, the pond's place and
the courts arena with its substation stay. The practice range and the
pavilion would move off the east field, which the bay takes. The grass stays
(principle 28). Drawn at the sketch and the ground plan, from general
knowledge with no reference image captured; nothing is built. The ground plan
(2026-12-15) stands the flats as slabs set a little off square round four
courts, each with a playground, closes the courts arena on its west and south,
runs Yishun Avenue 2 down from the north edge to the ring beside the station
and Yishun Avenue 1 in from the east past the hospital, and puts a swimming
pool beside the stadium. What it cannot show: the shops and lift lobbies at
the foot of each block, and the trees of the park, which is drawn as lawn
with a track. Its threads are `yishun-town-1-sketch` and
`yishun-town-2-ground`, both posted on 2026-12-15. The owner agreed it in
conversation the same day ("looks good then, build it") and it is built:
the data is `src/game/yishun-layout.ts`, the builder `yishun-scene.ts`, and
`docs/YISHUN.md`, "The town plan, as built", lists the departures. Open
`/debug?review=yishun&show=plan&plan=town&level=ground`.

## Drawing a plan

A plan is a TypeScript module in `src/plans/`, registered in
`src/plans/index.ts`. The format is `LevelPlan` in `src/game/level-plan.ts`.
Points are world metres, `[x, z]`, north is −z.

- `sketch.places` are circles with a role (`spawn`, `objective`, `landmark`,
  `quarter`) and an optional note; `sketch.links` join two places as a `main`,
  `side` or `water` way, bending through `via` points.
- `sketch.water` is optional, for a plan that has no ground plan yet: outlines
  of its river or bay, drawn under the circles. Once the plan has a ground
  plan the sketch takes its water from that.
- `ground.areas` are outlines of `water`, `pavement`, `plaza` or `planting`.
  Water is drawn over paving, so a quay is one outline around the water.
- `ground.streets` are centre lines with a carriageway `width`. A `road` gets a
  pavement each side (3 m unless `pavement` says otherwise); a `walk` has none;
  a `bridge` is a deck at `deck` metres.
- `ground.blocks` are outlines with a `height`, and a `base` for a tower on a
  podium. `keep: true` marks a structure that stands today and is not being
  changed; it is drawn darker so the plan reads whole.
- Outlines and lines are rounded through their points unless `smooth: false`.
- `walk` is a list of stops: a name, where to stand, where to look.
- `corner` names a spot and a `build()` that returns the finished piece.
  `replaces` and `yaw` are optional: see "Smaller plans".
- `threads` names the review thread for each level.
- `overview` names the thread that introduces the plan, and `change` marks a
  plan that alters one part of a district ("Smaller plans" above).

`planProblems` reports what would make a plan draw wrongly (repeated ids,
points outside the district, a link to a missing place); `level-plan.test.ts`
runs it over every registered plan. It says nothing about whether a plan is
good.

## Pushing a plan to the board

A drawing does not have to wait for a deploy. The plan file in `src/plans/` is
still where a plan is written and what git keeps, but its sketch, ground plan
and walk can be sent to the review board as data and show on the live review
page within a minute:

```sh
node --experimental-strip-types scripts/level-review-cloud.mjs push-plan --district orchard --plan bends
node --experimental-strip-types scripts/level-review-cloud.mjs plans
node --experimental-strip-types scripts/level-review-cloud.mjs remove-plan --district orchard --plan bends
```

`push-plan` reads the plan from `src/plans/index.ts`, checks it with
`planProblems` and uploads it. A push replaces the board's copy of the same
district and id; `remove-plan` drops it, and the site's built-in drawing shows
again. The review page reads the board's plans with the same private key as
the threads, when it opens, every minute and when the window gets focus, and
lays them over the built-in ones: a board plan replaces the built-in plan of
the same id, and a plan the deployed site has never had is added, so a link
to it opens once the drawing arrives. A browser that is not connected to the
board sees only the built-in plans.

What travels is data only (`src/game/level-plan-data.ts`). The **corner** is
built by code and still needs a deploy, and nothing loaded from the board is
ever run. The game does not read plans from the board either: this is for the
review page. The board holds up to 60 plans of 400 KB each. Commit and push
the plan file as usual so the two do not drift; pushing to the board only lets
the drawing be seen sooner. Served by `/api/level-plans` (`server/level-reviews.ts`).

## Checking sightlines on a plan

```sh
node --experimental-strip-types scripts/level-plan-sight.mjs marina-bay basin \
  floor -68,-52  line -24,1.8,-78 10,1.8,45  fan -24,1.8,-78
node --experimental-strip-types scripts/level-plan-sight.mjs marina-bay built line -24,1.7,-78 10,1.66,45
```

`line` says whether two eye positions see each other and what is in the way,
`fan` gives clear sight in 24 directions, `floor` gives the standing height at
a spot in the massing, and `box` stands a trial block in the scene first. The
second argument is a plan id, or `built` for the district as it stands, so the
same line can be compared before and after. The massing is plain volumes: it
has no trees, railings or glass, so it understates cover.

## Checks

`pnpm test` covers the format, the geometry helpers and the massing.
`pnpm test:plans:browser` opens every level in Chrome (Vite and CDP as for the
other review smokes; `LEVEL_PLAN_SIZE=390x844` for a phone-sized page) and
writes screenshots to `.cache/level-plan/`. It covers the plan on the map,
in the 3D layout, the three sheets and the old links.

## Limits

- The massing and the walk are grey on purpose. Only the corner shows finish,
  and only for one spot.
- An agreed plan is still built by hand. The game does not read plan files.
- A pin made on a plan keeps its place in world metres, but nothing ties it to the plan's version: if the plan is redrawn, the pin stays where it was.
- In **Both**, the map shows the plan with today outlined, and the 3D layout shows today with the plan's blocks added. They are two readings of the same comparison, not one picture.
- The only corners drawn so far are single landmarks (the Esplanade and the
  conservatories), not a street corner with paving, rails and planting.
