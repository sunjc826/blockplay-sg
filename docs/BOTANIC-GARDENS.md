# Botanic Gardens

The twenty-fourth playable district is the Tanglin and Central cores of the
Singapore Botanic Gardens, compressed to 430 m by 530 m. The ground, the lakes and
the landmarks were built on 23 November 2026 from the level plan in
`docs/level-reviews/botanic-gardens-plan.json`. On 23 December 2026 a second pass
went over it from the `garden-rooms` plan (`src/plans/botanic-gardens-rooms.ts`):
the shape of the land stayed, and the paths, the planting, the buildings' insides
and the arenas were redrawn. Named places are stylised counterparts, not surveys.

It is also the vegetation testing ground: every tree, palm and herb is a modelled
species (`src/game/plant-species.ts`, `src/game/palm-species.ts`), and the ground
itself, not buildings, divides the map.

## What is there

| Place | As built |
| --- | --- |
| Tanglin Gate | Gate court with its planters, map board and bicycle racks. The Botany Centre: two blocks over an open ground floor, rooms below, a library, an exhibition and offices above, a herbarium in the north block and a bridge between the two |
| Holttum Hall and the Green Gallery | The bungalow has an upper floor and a stair inside it. A paved court lies between it, the gallery and the Botany Centre, and the lawn behind is laid for a wedding with a marquee, chairs and an arch |
| Gardeners' yard | In the south-east corner: potting shed, shade house, compost bays, a water tank and carts |
| Swan Lake | A lake with an uneven shore, an island, a gazebo on a landing at its south end, a path round it |
| Lawn E | The heritage Tembusu with its low branch inside its fence |
| Bandstand hill | 6 m dome with the Bandstand on its crown, ringed by yellow-leaved trees |
| Sundial Garden | A hedged square west of the Bandstand with a sundial, two lily ponds and two beds |
| Sun Rockery | Boulders and cactus on gravel below the forest ridge |
| Ginger Garden | Head-high clumps that hide a figure and stop nothing, a lily pond and a café. The waterfall has a way through behind the water, and a paved deck on top reached up a mound from the ring road |
| National Orchid Garden | Hill terraced at 4, 8 and 11 m. A ticket hall at the plaza, a court at the foot of the steps, stone parapets along the crests, trellis screens and arches, a small Mist House, Burkill Hall on top |
| Orchid Plaza | Paved saddle at 6 m with the clock tower, a fountain and the garden shop |
| Palm Valley | Lawn falling from 6 m to 1 m with one 1.5 m step and a low wall along it, thirteen beds of palms edged in stone, outcrops of rock |
| Rain Forest | Ridge 5 to 6.5 m high under a closed canopy, emergents on buttress roots, fallen trunks and rocks, a second trail on its east side. The canopy walk crosses it at 8.9 m, with a lookout over the valley and three stairs |
| Symphony Lake | Lake with the stage on an islet joined to its south shore: a platform with steps at each side, rigging and speakers. A sound tent and picnic mats on the lawn |
| Corner House | On its own 4 m slope east of the lake |
| Secret Ravine and Cool House | Rocks either side of the hill walk, down to a glasshouse with a rocky bank inside it and a deck along the bank |
| Healing Garden and Fragrant Garden | Two hedged gardens, one by the Cool House and one by Nassim Gate |
| Nassim Gate | Long roof on columns with the visitors' desk on one side of the way in and a café on the other; Evolution Garden planting along the north edge |

Burkill Hall and the Corner House each have rooms at the ground, rooms above
inside an open verandah, and one outside stair.

## What the second pass changed, and why

The November map read well from above and was empty to stand in. Its paths were
straight lines, its lawns had one tree every twenty metres, and most of its
landmarks were shells. `pnpm analyse:layout` had it as the second most open map
in the game.

| | November | Now |
| --- | --- | --- |
| Ground in sight round a soldier | 57.8% | 41.0% |
| Average clear distance, mean / median | 81 / 80 m | 63 / 63 m |
| Raised floor | 0.4% | 3.0% |

That report counts colliders at one eye height, so it sees neither the folds in
the lawns nor leaves. `src/game/botanic-gardens.test.ts` measures the lawns the
other way, over the ground they lie on: off the range, no more than one spot in
twenty-five is over twelve metres from something that stops a round.

**Kept:** the two hills, the ridge, the valley and its step, the terraces, the
lakes and their beds, the ring road and its grade, the edge roads at street level,
where every landmark stands, the stamps, both gateways, the practice range on the
north-west lawn, the modelled planting and the lawn sward.

**Changed:**

- Twenty-three curved paths (`src/game/botanic-gardens-layout.ts`) in place of the
  straight ones, drawn as one strip each so that a bend has no notch in it.
- The lawns are shortened by the ground and by planting: twenty-seven low folds,
  twenty-four small woods with undergrowth, some sixty outcrops of rock, an avenue
  along the ring road, and beds, hedges and walls where the real gardens have them.
- Hedges stand in stone troughs: the stone stops a round and the hedge above it
  only hides, and has leaves so that it looks as if it does. Shrubs, ginger and
  heliconia hide and stop nothing.
- The landmarks are finished: rooms to go into, and upper floors in the Botany
  Centre, Holttum Hall, both black-and-white houses, the Cool House, the canopy
  walk and the top of the waterfall.
- Garden furniture: benches, bins, drinking taps, lamps, species labels, map
  boards, bicycle racks, café tables, the gardeners' carts and the Gardens'
  buggies.
- The one arena on the bare north-west lawn became three (see "Arenas").

## How it is built

- `src/game/botanic-gardens-ground.ts` holds the ground. One sampled grid
  (about 3 m) is both the drawn mesh and `groundHeight`, so the two cannot drift.
  Buildings and the arenas' rings stand on level pads cut into it. The ring road
  has its own grade, kept under 1 in 6, and the ground is level within 8 m of the
  perimeter roads.
- `src/game/botanic-gardens-layout.ts` holds the plan: paths, footprints, garden
  rooms, woods, outcrops, palm beds and the canopy walk. The scene and the
  schematic map both draw from it.
- Paths, the ring road and every paved floor are one mesh draped on the ground.
  The town roads round the edge are the street ground's (see "Street level").
  It carries `userData.groundPaving`, which `ground-cover.ts` reads to keep grass
  off it.
- Each lake is drawn as an ellipse and collides as rows of rectangles parted
  around the land standing in it (`lakeSpans`).
- `src/game/botanic-gardens-scene.ts` places everything else. Whatever stands
  upstairs or overhead goes in `traversalObstacles`, since the flat collision list
  would stop a walker on the floor below. Trees and undergrowth keep off paths,
  floors, stamps, anchors and the arenas' starts and rings (`clear`).

## Street level (2026-12-20)

The town roads round the gardens lie a kerb below their pavements
(docs/STREET-LEVEL.md, `src/game/botanic-gardens-streets.ts`), and run on past
the map's edge, so the corners are crossroads and no road is seen to stop at
the boundary. Bukit Timah Road along the north, the busy trunk road, has grey
kerbs and a clipped hedge in its verge with a concrete footway. Cluny Road
along the east is the old tree-lined road: grey kerbs and a wide grass verge
under rain trees and tembusus. Holland Road along the south, past Tanglin
Gate, has grey kerbs and granite pavers to the kerb, as the gate's court is
paved. Tyersall Avenue along the west is the quiet one, with kerbs painted
black and white, a grass verge and a concrete path.

Two roads lead out of the district ([PASSAGES.md](PASSAGES.md)). Adam Road leaves Bukit Timah Road for Bukit Timah, and Nassim
Road leaves Cluny Road for Orchard. Each of the two edge roads bends into the gardens there, so that the way out has room to
turn between its banks.

Zebras cross at Tanglin Gate and Nassim Gate, and on Cluny Road and Tyersall
Avenue where the flank path and the Swan Lake walk come near the edge.

The ring road and every path inside the gardens are park ways, not town roads,
and stay unkerbed and draped on the ground as before. They, the floors and the
ground stop at the back of the footways (`terrain-kerb-cut.ts`); where the ring
road comes out on Cluny Road and Tyersall Avenue its mouth is paved in concrete
across the footway and the verge to the kerb, as a park gate's is, and a car
drops the kerb onto the road there. The plain beyond the graded ground is cut
back to the kerbs where the roads run on through it.

## Where the build departs from the plans

- The valley and plaza keep the November plan's 6 m, and the forest's west rim was
  raised to 6.5 m so the valley still lies below both its sides.
- Symphony Lake is 56 m in half-width, not 66 m, and the Corner House stands 8 m
  further east, so its slope stays out of the water.
- The Orchid hill's centre moved 10 m north so the ring road passes its foot on
  level ground.
- The Fragrant Garden near Nassim Gate has a path of its own through it, which the
  `garden-rooms` drawing left out.
- That drawing's shelter on the valley's east side moved south, beside the low
  wall, and comes down in a match; a second awning stands in the gallery court.
- Palm Valley has thirteen palm beds, not nine, and there are more woods and
  outcrops than were drawn, because the lawns still measured too open.
- Command posts and objectives are not built as game objects; the district uses
  the same stamps, practice range and expedition zone as every other.

## Arenas

All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Cool House** (`gardens-cool-house`, 4 v 4). The same id as before, off the
  practice lawn and round the glasshouse, with its best idea kept: the tree on the
  lawn still comes down. Stations: the lawn north of the glasshouse, the Healing
  Garden and the ravine's mouth. One team starts by Tyersall Avenue and the other
  in the woods by Symphony Lake.
- **Botany Centre** (`gardens-tanglin-gate`, 4 v 4). Under the raised building with
  a room on each side, the paved court behind it and the lawn laid for a wedding.
  The library and the herbarium look down on two of the stations and a bridge joins
  them. The awning in the court comes down.
- **Palm Valley** (`gardens-palm-valley`, 8 v 8). Across the valley from the Orchid
  Garden's court to a glade at the forest's edge. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all three in tests; nobody has by hand beyond standing in each
as a player. The matches below were run on 2026-12-23 in a worktree of the build,
so with the bot code as committed (`arena-rules.ts`, `fps-engine.ts` and
`bot-routes.ts` as they stand at `8f3487bb`). Four Hardpoint matches an arena from
seeds of their own, then four more with the two teams' starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Cool House | Bravo 4, Alpha 0 | Bravo 4, Alpha 0 | the north lawn and the Healing Garden a little over half the time, the ravine's mouth about two thirds |
| Botany Centre | Bravo 3, Alpha 1 | Bravo 4, Alpha 0 | the arcade about half, the gallery court about four fifths, the wedding lawn a little under two thirds |
| Palm Valley | Bravo 4, Alpha 0 | Bravo 4, Alpha 0 | all three between two fifths and two thirds |

Bravo wins from either end, as on most arenas since Kampong Glam, which points to
the factions' weapons more than to the ground: the scores are much the same with
the starts swapped. In Palm Valley the team on the plaza mostly holds the glade
and the team from Symphony Lawn mostly holds the Orchid court. In Team Deathmatch,
the first kill came between ten and thirty-five seconds in and every bot fired.

What was changed because of what the checks showed. Palm Valley's plaza team first
started at the back of the plaza and lost the lawn and the Orchid court whichever
team it was; it starts at the front of the plaza now, the other team a little
further back, and the glade's station moved nearer the valley, where it had stood
empty two thirds of the time. Hedges were added on the Cool House's lawn and by the
Botany Centre's court because starts could see each other. No start in any of the
three can see a start of the other team.
## Rock surfaces

The Secret Ravine boulders have a sloping top and softly shaded grey facets. Small patches of mica catch the light beside shallow chips. At the Ginger Garden waterfall, the wall is a shade darker than the ledge above the water.

## Limits

- Modelled species (docs/SINGAPORE-VEGETATION.md): coconut, royal, sealing wax,
  footstool and nibong palms; Tembusu, with the Lawn E heritage tree as its own
  shape; rain trees on the lawns and yellow-leaved ones ringing the Bandstand;
  Kapur in the woods, by the Bandstand and by Swan Lake; Jelawai Jaha and Jelutong
  in the Rain Forest; the native cycad and tree fern; torch ginger; and hanging
  heliconia. A real forest holds hundreds of species; this one holds two. Shrubs,
  orchids and the rockery's cactus are plain leafy or rounded shapes.
- No reviewed photograph informed the geometry, so `referenceFeatures` is empty.
  Positions follow the official visitor map (August 2026) and NParks pages
  listed in the November plan file; every height, room and stair is authored.
- The sector cover labels come from a test that takes heights from sea level, so
  cover standing on a hill is not counted. The Orchid Garden, Palm Valley and the
  Rain Forest are labelled `open` for that reason, whatever stands in them.
- The Cool House has no fog.
- Paths lie about 10 cm above the ground they are draped on.
