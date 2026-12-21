# Jurong Lake: the lake, the two gardens and the town by the station

Jurong Lake was rebuilt in December 2026 from the `lake-town` level plan
(`src/plans/jurong-lake-town.ts`). The owner approved the build in advance on
2026-12-16 ("they are sufficient for an end to end improvement without my
intervention") and asked on 2026-12-21 to go on with the next maps, so the
sketch and the ground plan were posted to the review board and the build
followed the same day without waiting for a verdict. It is drawn from general
knowledge of the place. No reference image was captured for it.

Before the rebuild the district was two straight roads crossing two inside a
ring road. The lake was a square of water with a square island joined to the
shore by a straight causeway, the Japanese Garden was a pond in a corner on the
mainland, the Science Centre stood across the town from the lake, the three
malls each stood alone on a lawn, and the MRT ran along the south edge, so the
town was upside down.

## The place

North is up, and the East-West Line runs along the north: the old layout had
the town upside down. Boon Lay Way bends across the north beside the viaduct,
between the Tuas checkpoint on the west edge and the east edge. Yuan Ching Road
runs down the west side past the gardens and Jurong Town Hall Road down the
middle, between the lake and the town centre. Jurong Gateway Road leaves it
south of the malls and bends away to the Queenstown checkpoint on the east
edge, and Jurong East Street 21 crosses the south-east.

- **Jurong Lake** runs north to south down the west half of the map, with a
  curved shore, a bay on the east where the garden's entrance is and a cove on
  the west. Its banks are planted and fall to water that lies half a metre
  below the town; a line of rocks runs along the top of every bank and nobody
  goes down. A **promenade** goes all the way round, with lamps, benches
  facing the water, rest shelters and bicycle racks.
- **The Chinese Garden** is the island in the north of the lake. The **Cloud
  Pagoda** stands at its north end on a paved terrace: seven octagonal storeys
  over an arcade of eight red piers that can be walked round. South of it are
  the **main arch** at the head of the White Rainbow Bridge, the **tea
  house**, the **twin pagodas** on the west shore, the **bonsai garden** (a
  walled court entered through three moon gates), the **Stone Boat** moored
  against the east shore, stone figures and lanterns. Its main walk is plain
  asphalt with a drain beside it and two lamps with a disc on top, the
  reviewed feature.
- **The Japanese Garden** is the island south of it: a timber **guest house**
  with a verandah, a **koi pond** inside a stone kerb, a court of **raked
  gravel** with standing rocks, a red gate, a pergola and stone lanterns.
- **Four bridges** reach the gardens. The **Pagoda Bridge** from the north
  shore. The **White Rainbow Bridge** from the entrance on the east shore: it
  rises over the water on stone piers and the promenade passes under its east
  end. The **Bridge of Double Beauty** between the two gardens. A red timber
  bridge from the Japanese Garden to the west shore. So each garden has two
  ways off it.
- **Lakeside Garden**, on the west shore between the lake and Yuan Ching Road.
  **Forest Ramble**, the play garden, with two timber towers, a net, log
  steppers and swings. **Clusia Cove**: sand, a shelter and curved seat walls.
  **Rasau Walk**, a boardwalk straight across the cove. The **Lone Tree**, a
  tree of recycled iron alone on the grassland. A café with a terrace. The
  **water sports centre** on the south shore: a boathouse, racks of kayaks,
  dragon boats on trestles and a jetty.
- **The garden's entrance** on the east shore: a gateway of red columns under
  green tile, a ticket office, bicycle racks and stone lions. A player arrives
  here, looking down the White Rainbow Bridge at the pagoda.
- **The Science Centre** on the east shore south of it: a long hall with a
  stepped roof and a way through it at the ground from the lake's side to the
  road's, the **Omni-Theatre**'s drum under a glass dome, and a forecourt of
  outdoor exhibits facing the lake.
- **The MRT**: a straight viaduct along the north with **Lakeside station**
  above its forecourt by the gardens and **Jurong East station** at the town
  centre, whose concourse hangs under the tracks.
- **The town centre.** **Westgate** and **Jem** stand either side of the
  station's plaza. Each is two galleries of shops round an open court, with
  shop units under them and two ways through at the ground that cross in the
  court. A **link bridge** joins their first galleries over the plaza
  and runs on to the station's concourse, which has its own stair down to
  Boon Lay Way. **JCube** is across the tracks. South of Jurong Gateway Road
  are the **bus interchange**, **Jurong Town Hall** with its clock tower and
  **IMM**, joined to the plaza by the covered **J-Walk**.
- **The flats** are twenty-two slab blocks, set a little off square: Lakeside's
  north of Boon Lay Way, Yuhua's by JCube, Taman Jurong's along Yuan Ching
  Road facing the lake, and a precinct on Jurong East Street 21. Each has a
  void deck you can walk through, an access corridor down one long face, cream
  walls with a blue or terracotta band, a stair tower at each end and a water
  tank on its roof. Four courts between them have a playground under a shade
  sail and a fitness corner.
- **The south lawn**, on the south-east shore, carries the practice range.

The ground is data in `src/game/jurong-lake-layout.ts` (streets, paved areas,
the slabs, the lake's and the islands' outlines, the bridges, the landmarks'
lots) and `jurong-lake-scene.ts` builds from it.

## What moved with the ground

Nearly everything. The spawn is on the entrance plaza, looking west. The
stamps (twenty-six), the encounter spawns, the sectors (eighteen), their
anchors and measured cover labels, the arenas, the street-prop strips, the two animal
sites, the map decor, the location card and Jurong Lake's row of
`cast-map-index.json`. The practice range moved from the old southern park to
the south lawn. Both checkpoints are where they were: the Tuas one beside Boon
Lay Way on the west edge, the Queenstown one beside Jurong Gateway Road on the
east edge. The edge scenery is unchanged.

## The lake-town plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the water. The lake lies behind a line of rocks and is
  collision from shore to shore, with the level decks cut out of it. A
  soldier's eyes may not go below the town's level, so water to wade could be
  only half a metre deep, and the lake is deeper.
- The lake is half a metre below the promenade. Lower than 0.6 m, the game's
  water would treat it as a pool and give it a tiled floor.
- Every bridge runs along one axis, north to south or east to west. The White
  Rainbow Bridge has thirteen piers, not thirteen arches, and is sixty metres
  long.
- The real gardens are reached from Chinese Garden station, which is not
  drawn: Lakeside and Jurong East are the two stations, and the garden's
  entrance faces Jurong Town Hall Road.
- No train runs. The platforms are not reached: Lakeside's stairs and lift
  are solid, and Jurong East's concourse stops under the tracks.
- The malls, the stations, the interchange, the Town Hall, IMM, JCube, the
  Science Centre, the bonsai court and the guest house are square to the map.
  The roads, the shore, the walks and the flats bend or turn; these do not.
- The plan was drawn again after the first build and pushed to the board a
  second time: the bonsai garden, the Stone Boat, the Omni-Theatre and the
  Science Centre's hall each moved a few metres from the first drawing.
- JCube, IMM, the Town Hall, the Science Centre's hall and the Omni-Theatre
  are solid. The pagoda is entered only at its arcade. The upper floors of
  the flats are not entered.
- JCube is drawn as it stood; the real mall closed in 2023.
- The North-South Line, which also ends at Jurong East, is not drawn.
- Buses stand still.

## Street level

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md), on the route
the other rebuilt towns use (`heartland-streets.ts`). Jurong Town Hall Road and
Jurong Gateway Road, the town centre's, have kerbs painted black and white, a
clipped hedge in the verge and granite pavers, as the road between the malls
had before the rebuild. Boon Lay Way, Yuan Ching Road and Jurong East Street 21
have grey kerbs, a grass verge and a concrete path. There are fourteen zebras:
at the two stations and twice more on Boon Lay Way, three on Yuan Ching Road
into Lakeside Garden, three on Jurong Town Hall Road (the garden's entrance,
the Science Centre and the south lawn), two on Jurong Gateway Road and two on
Street 21. The old flat tarmac, pavement ribbons and centre lines are gone,
and the grass and every square stop at the kerb. No new kind of pavement
detail was made.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
Round the lake: rocks, gingers and heliconias on the banks, a lamp and a bench
every so often, rest shelters and bicycle racks. In the Chinese Garden: the
pagoda's piers, lanterns and benches on its terrace; the main arch and its
stone lions; the tea house's counter and stone tables; the bonsai court's
walls, moon gates, potted trees on stone stands and pavilion; the Stone Boat;
stone figures; clipped shrubs beside every walk. In the Japanese Garden: the
guest house, the pond's kerb, lily pads and koi, the gravel court's rocks and
fence, the gate, the pergola, lanterns and benches. In Lakeside Garden: the
play towers, steppers and swings; the cove's shelter and seat walls; benches
by the Lone Tree; the café's tables under umbrellas; the boathouse's kayak
racks and dragon boats. At the entrance: the gateway, the ticket office,
racks, planters and the map board. At the Science Centre: a sundial, a gear, a
mirror and an echo dish, planters, benches and racks. At Lakeside station: the
stairs, the lift, a ticket hall, racks and planters. In the plaza: two trees
in round planters, a kiosk, racks, the two flights of steps and the link
bridge. In each mall's court: a kiosk, a cart, planters and benches. In the
interchange: four buses, queue rails, a ticket office and a route board. At
IMM: loading docks. Under every block: a bench and a notice board, under the
longer ones a bicycle rack, a shop, and stone tables, letterboxes and a bin
point (`street-prop-sites.ts`). On the roads: thirteen bus stops and trees in
the verges.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, jelawai jaha, heliconia, torch ginger, footstool and sealing
wax palms, cycads and tree ferns. The legacy box-and-blob trees and the willow
blobs are gone; the one that is left is the tree that falls in a match
(`stageTree`, a prop shared by nine districts).

## Arenas

Four. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Chinese Garden** (`jurong-gardens`, 4 v 4). The same id as before, redrawn
  with the ground: its barricades stood on what is now Boon Lay Way. The
  pagoda's island: the terrace and the arcade under the pagoda, the main arch,
  the tea house, the twin pagodas, the bonsai garden's walled court, the Stone
  Boat, stone figures, lanterns and clipped shrubs. One team starts on the
  terrace's north side by the Pagoda Bridge, the other at the head of the
  Bridge of Double Beauty. Stations: the walk inside the main arch, the west
  walk below the twin pagodas, the east walk by the Stone Boat. All three lie
  across the middle of the island. A tree by the terrace falls across the main
  walk.
- **Science Centre** (`jurong-science`, 4 v 4). The forecourt of outdoor
  exhibits between the Omni-Theatre's drum and the hall, the way through the
  hall with exhibits on plinths, and the plant yard behind it with two
  chillers, crates and seat walls. One team starts on the lake's side and the
  other on Jurong Town Hall Road's, so the fight is across the building and
  every ring is half way between them. Stations: the forecourt, the way
  through the hall, the plant yard. The event tent on the forecourt comes
  down.
- **Lakeside Garden** (`jurong-lakeside`, 4 v 4). The west shore between
  Lakeside station's forecourt and Clusia Cove: Forest Ramble's towers and
  steppers, the butterfly garden's hedges and seat walls, a rest shelter, the
  cove's shelter and seat walls, between Yuan Ching Road and the lake. One
  team starts by the forecourt, the other south of the cove. Stations: the
  garden walk, the road-side lawn, the shore lawn, in a row across the
  butterfly garden. The rest shelter comes down.
- **Jurong Gateway** (`jurong-gateway`, 8 v 8). The town centre round Jurong
  East station. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand. The matches below
were run on 2026-12-21 in the main checkout, with the bot work up to "each
match rolls its own dice" (`6c98e2b7`) and the playtest fixes of 19 December
in it; no bot code was uncommitted (the uncommitted work in the checkout was
on soldier models). Three Hardpoint matches from three seeds, then three more
with the two teams' starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Chinese Garden | Bravo 2, Alpha 1 | Bravo 3, Alpha 0 | the main arch seven tenths, the twin pagodas seven tenths, the Stone Boat about three quarters |
| Science Centre | Bravo 2, Alpha 1 | Bravo 2, Alpha 1 | the forecourt seven tenths, the way through the hall over four fifths, the plant yard three fifths |
| Lakeside Garden | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the garden walk about seven tenths, the road-side lawn nineteen in twenty, the shore lawn over four fifths |
| Jurong Gateway | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the station's plaza three fifths, Westgate's court about four fifths, Jem's court a half to three fifths |

Bravo wins most matches from either end on all four, so it is the factions'
weapons and not the ground, as every district since Kampong Glam has found.
Two things were changed because of what the matches showed. The Science
Centre's first six matches went four to two to whichever team started on the
road's side, and the plant yard's ring stood empty nearly half the time: the
yard had one chiller and three crates, all west of its middle. It has a
chiller each side now, two stone seat walls south of the ring and the ring in
the middle, and the six matches after that went two to one to Bravo both ways
round. The large arena's malls were first drawn closed on the side towards the
tracks, which put both courts' rings sixty metres from one team and a hundred
and ten from the other; each mall has a way through on all four sides now, and
the stair that ran along the court's north side stands in a corner. Bots-only
Team Deathmatch, first two minutes, four matches an arena: the first kill came
between five and forty-one seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged, and both features are still
built: the Chinese Garden's unmarked asphalt walk with a shallow drain and
disc-topped lamps (the June 2016 garden view), and Jem's white overhangs over
recessed glazing with a planted ledge (the March 2025 view of its Jurong
Gateway Road front). The rebuild adds no reference feature and makes no claim
that the lake's shore, the islands, the bridges, the pagoda's proportions, the
gardens' pavilions, the malls' plans, the stations, the Town Hall or the
Science Centre match a survey or a photograph; pagoda imagery remains
unverified, as `docs/WEST-DISTRICT-REVIEW.md` records. The bridges and
pavilions are named here as places in a compressed district, drawn from
general knowledge; none is a reviewed likeness. No capture, model or audio
request was made.
