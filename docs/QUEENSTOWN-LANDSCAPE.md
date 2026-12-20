# Queenstown connected hillsides and residential terraces

Queenstown's northern estate rises from the low station edge into connected
residential terraces at 3.6, 6.4 and 10.2 game units. The nine repeated earth
banks have been removed. A long western shoulder and gentler eastern slope
connect the level housing forecourts, library, market, court and garden sites.
These are relative gameplay heights in the compressed district, informed by
[the Singapore elevation research](SINGAPORE-ELEVATION-RESEARCH.md); they are not
surveyed Singapore ground levels.

## Design principles

- Shape a continuous landform before adding local cover and planting. Hillsides
  should connect places and change the horizon over a sustained walk.
- Set buildings and communal spaces on level pads within that landform. Explain
  level differences with retaining edges, slopes and deliberate access routes.
- Make roads, pavements, entrances and forecourts meet at coherent levels.
- Preserve separate surfaces for bridges, upper galleries and the routes below
  them; one ground height cannot describe stacked circulation.
- Give each visible ground area one surface owner. Inside a void deck or stair
  entrance, its concrete floor replaces the terrain and exterior paving.
- Share geometry data with movement and collision. Fix overlaps in the geometry
  rather than hiding them with camera-dependent depth bias or floating floors.
- Keep authored relative heights distinct from surveyed elevations and keep
  feature-level reference provenance explicit.
- Verify the result at walking height and on complete routes, alongside overhead
  views and automated checks.

## Terrain and access

`queenstown-terrain.ts` defines the ground and level building pads. The renderer
and height sampler use the same indexed triangles, so diagonal cross slopes
have the same elevation in the mesh and movement. Roads preserve continuous
gradual profiles through the hillside, including their junctions. Pavements,
crossings, road markings and forecourt paving follow those profiles.

Housing structure, entrances, collision, upper galleries, return stairs and
facade details share the block's forecourt level. Three downhill terrace edges
have masonry retaining walls and caps. A direct flight of garden steps links
the lower and upper Stirling-inspired forecourts; the longer western estate
approach connects their lateral paths. Bending paths along the western slope
provide a different route character from the straight estate pavements.

The ground sampler is available through the district bounds. Infantry support,
bot navigation, host spawn height, vehicle exit support and car grounding use
that datum. Cars pitch and roll with the local terrain. FPS vehicles use the
same driving kernel on the host; cars cannot climb slopes above its 25 percent
grade limit. Bridges and upper building corridors remain separate walk surfaces,
so the ground sampler never silently turns a roof into ground.

Planting follows the local ground, preserving the distinction between visual
concealment and solid cover. High crowns leave pedestrian views open; shrubs
conceal, while earth, masonry and trunks stop rounds. Existing station, housing,
landmark and stamp layouts remain compressed gameplay adaptations. The new
landform does not add image acceptance records or claim surveyed fidelity.

## Void deck surface ownership

The housing layout defines the concrete deck and stair-entry footprints once.
Those same edges split the terrain grid and clip exterior paving, leaving a
single visible floor at the existing walking datum. This prevents coplanar grass
and concrete from flickering and keeps exterior paths from painting over the
interior finish. Terrain ray acceleration reads the actual rendered triangle
indices, preserving these openings in collision and cover queries as well.

## Communal furniture and photo references

Void decks have two small social pockets per block, with twelve pedestal tables
across the six blocks, separate three-seat benches, four- or six-stool groups,
and paired curved benches. Granite, jade mosaic and terracotta finishes vary
between pockets. Four of the twelve tables carry an inlaid game panel: two
Chinese-chess grids with a river and palace diagonals, and two checkerboards.
The panel is baked into the actual tabletop cap material, with no coplanar decal.
Seats and backs have finite-height collision derived from their geometry;
curved seats preserve the openings around the table. The middle passage,
cross-deck route and stair approaches remain open. Furniture uses each block's
existing level pad rather than sampling a new local height for every seat.

The following real photographs were directly viewed on 2026-10-31:

- [The Lion Raw, *Communal Chinese chess tables*, 20 June 2013](https://thelionraw.wordpress.com/2013/06/20/communal-chinese-chess-tables/):
  `img_1193.jpg` shows a granite pedestal table, built-in checkerboard and six
  drum stools; `img_1195.jpg` shows red mosaic tables, white edges and curved
  benches. These informed the two seating families and stone proportions.
- [Jonathan Tan, *Lepak Downstairs*, reproduced by frankie, 4 June 2021](https://www.frankie.com.au/gallery/symmetrical-snaps-from-singapores-public-housing-blocks-565513):
  photographs `...frankie-4.jpg` and `...frankie-11.jpg` show a green mosaic
  horseshoe bench around a plain dark tabletop, and a blue mosaic table with
  six stools and an inset Chinese-chess grid. These informed curved backs,
  plain-table variation and the grid's river/palace layout.

The geometry, surface patterns and furniture positions are authored adaptations.
Reference photos are review-only and are not redistributed as game textures.
These public-photo references do not add Google capture allowance, accepted
Static imagery records or claims about the current furniture at particular
Queenstown addresses. `scene.userData.voidDeckFurniture` records their scope
separately from the district's existing accepted reference features.

## The courts plan, as built

The owner agreed the `courts` plan (`src/plans/queenstown-courts.ts`) in
conversation on 2026-12-14 and it is being built in stages, each one playable.
This section records what each stage built and where it departs from the
drawing.

### Bent roads

The two square ring roads and the short connectors are gone. The streets are
now `src/game/queenstown-roads.ts`: Commonwealth Avenue straight under the
viaduct and running to both edges, Mei Ling Street (the estate lane south of
the station, kept as it was), and six roads that bend: Margaret Drive,
Commonwealth Crescent, Stirling Road, Queen's Crescent, Strathmore Avenue and
Tanglin Halt Road. One list of lines feeds the terrain, the paving and the map.

The hillside keeps the street's own gradient within nine metres of a
carriageway, and each strip of asphalt, pavement and lane marking is cut to
the terrain's own triangles, so a road on the slant lies on the slope exactly.
Trees, shrub beds and masonry seats that would stand on a road or its
pavement are left out.

Ground cover presses every ground surface to within millimetres of the
terrain, so the authored lifts do not keep road, pavement, plaza and paint
apart: seen from a roof or the air they flickered through the grass and each
other. Each surface now has a depth offset for its place in the stack (paths
and plazas lowest, so a road crosses them cleanly; line paint on top), and the
square paving is cut to the terrain's triangles as the road strips are.

Departures from the drawing:

- Strathmore Avenue does not leave by the south edge. It bends west along the
  south side and joins Mei Ling Street, so cars have a loop. The drawing has a
  footpath on that line.
- Margaret Drive, Stirling Road and Tanglin Halt Road sit a few metres off
  their drawn lines, to clear the library garden, the Stirling terrace and the
  parking apron.
- Mei Ling Street is twelve metres wide, as it was, not the eight drawn.
- The old straight footpaths and the tan strip down the west side still
  stand, cut where a road crosses them. They go when the places they lead to
  are built.

### Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md), laid on
the hillside: `QUEENSTOWN_KERBED` in `queenstown-roads.ts`, built from the
same lines, with the asphalt, pavement and centre-line strips above gone.

Commonwealth Avenue is two carriageways of three lanes either side of a
raised grass median under the viaduct, the piers standing in it, as the real
avenue is under the East West Line. The median opens where the side roads come
in. It has grey kerbs, a grass verge with rain trees and a wide concrete
footway, an old main road through an HDB town. Margaret Drive, Queen's Crescent
and Strathmore Avenue are estate roads: grey kerbs, a grass verge under rain
trees and a concrete path. Commonwealth Crescent is the same with its kerbs
painted black and white. Stirling Road, Tanglin Halt Road and Mei Ling Street,
the lanes past the flats and the market, have painted kerbs and a concrete
path to the kerb with nothing planted. Old Queenstown is concrete everywhere,
so there is no granite.

Zebras with dropped kerbs, tactile tiles, zigzags and bollards cross the avenue
twice, half way between piers, with the median as the refuge, and cross the
estate roads where its walks meet them, clear of the junctions: Margaret Drive
by the market row, Mei Ling Street on the walk to the station, Commonwealth
Crescent by the church and below the west garden, Stirling Road on the way up
to the terraces and Tanglin Halt Road on the walk down to the flats.

The hillside's grid is cut back to the kerbs (`terrain-kerb-cut.ts`): its cells
clear of them stay one mesh, still found by rays through its tiles, and the
cells a kerb runs through are a second mesh of the same ground. Under the
footways it lies a little lower so the two do not flicker. The graded paving
(paths, aprons, the court) stops at the back of the footways. No tree grows
under the viaduct's deck, and a verge tree keeps four metres from a building's
wall.

### Tanglin Halt market and the corridor

The lawn west of Tanglin Halt Road is now a market. The old shop row is its
north side, a market hall its east side and a second, two-storey row its west
side, round a paved square. The hall is a tiled roof with a raised lantern on
columns, open down both long sides, with a wide door in each gable: an open
eating floor in its north third, then two rows of stalls with a counter to
crouch behind, a tall partition between every pair and three aisles. The west
row has a five-foot way under its upper floor. The rail corridor
(`src/game/queenstown-corridor.ts`) runs on the slant from the west edge to
the south edge as a gravel trail between two earth banks, with an old roofed
railway halt on its east bank by the garden.

The small team fight (`queenstown-green` in `district-team-arenas.ts`) is
played here. It has no cover blocks of its own: the stalls, columns, walls and
banks are the cover. One team starts on the lawn south of the west row, the
other south of the hall; the three points are the hall's eating floor, the
lane between the two rows, and the square. The rain tree that falls now stands
in the square. The Green corridor stamp moved onto the trail by the halt.

Departures from the drawing:

- The corridor is not a cutting. The game's ground cannot go below zero: a
  match snapshot with a soldier under zero is rejected. So the trail runs at
  lawn level and the banks are raised beside it, which gives the same low,
  sheltered way. The banks are left open at the square and at the halt.
- The banks are gentle and a little lumpy, because the hillside is a four
  metre grid and the corridor crosses it on the slant.
- There are no steps from the square to the trail; the bank is open there.
- The walk on to Dawson along the south side became Strathmore Avenue (see
  "Bent roads").
- The estate green south of the corridor is still plain lawn with a few
  trees. Nothing was planted from the species kits.

### The blocks, the church, the town centre and the east side

The rest of the plan's buildings stand (`QUEENSTOWN_COURT_BUILDINGS` in
`queenstown-scene.ts`), each hillside one on a level pad added to
`QUEENSTOWN_TERRACES`:

- Two blocks of flats and a small market shed round Commonwealth Crescent.
- Two short blocks across the west end of the Stirling terraces.
- The church: a walled yard, a hall, and a folded roof of six pleats whose
  ends face the road.
- Two short blocks closing the playground at Tanglin Halt.
- The town centre: a hawker centre under a butterfly roof with a wall of
  stalls and fixed tables, a paved square between it, the ball court and the
  market row, and the old cinema east of the court with a canopy on columns
  along Queen's Crescent.
- The stadium: a running track, a grandstand of six tiers under a roof and
  four light masts. The swimming pool: a walled deck with the water in it and
  a changing block.
- The linear park: a walk that winds between the two east towers under rain
  trees from the species kit, with seats in its bends. More rain trees stand
  on the estate green.
- Strathmore car park (`QUEENSTOWN_CAR_PARK`): two open decks and a roof
  garden with barriers and planters, and a stair stack at each end.
- A second Dawson tower beside the first, joined by a sky bridge.

Departures from the drawing:

- The Stirling short block is two, one on each terrace, because the hill
  drops three metres along its length.
- There are no shops under the Stirling decks. The void-deck furniture stands
  where they would go and was left alone.
- The grandstand is straight, not curved, and its tiers are steps of solid
  blocks: they have not been walked.
- The pool is a blue surface on a deck, not water that can be swum in.
- The cinema and the blocks of flats are solid. Nobody goes inside them.
- The sky bridge is a look only: there is no way up to it.
- Every new tree is a rain tree, to stay inside the district's draw budget.
- The old straight footpaths still stand between the new places.
- The car park has no cars in it, and its stairs and decks were checked by
  the builder's own rules, not walked.

## Arenas

Four, three of them added on 2026-12-15 (`district-team-arenas.ts`), all fought
through the place with no match-only cover (principle 33 in
[LEVEL-DESIGN.md](LEVEL-DESIGN.md)).

- **Tanglin Halt market** (`queenstown-green`, 4 v 4), as built in stage 2
  (see "Tanglin Halt market and the corridor"). Its rain tree still comes down
  across the square at half time.
- **Town centre** (`queenstown-town-centre`, 4 v 4). The hawker centre, the
  ball court, the town square, the back of the market row, and the cinema with
  its colonnade along Queen's Crescent. Each stands on its own level, so the
  fight goes up and down between them. One team starts on the lawn behind the
  hawker centre and the court, the other behind the market row. Stations: the
  ball court, the town square, the aisle down the middle of the hawker centre.
  A rain tree at the court's south-west corner comes down east across the
  court's south end at half time (`court-tree`). The arena stops at the back
  of the market row: bots that went round to its front camped among the
  kopitiam tables and never fired.
- **Strathmore car park** (`queenstown-strathmore`, 4 v 4). East of Mei Ling
  Street: the HDB block and the Dawson block, slab blocks on columns with their
  void decks open underneath, and the multi-storey car park between them with
  its two decks, roof garden and a stair stack at each end. One team starts
  under the covered walkway along the north, the other on the lawn south of
  Dawson. Stations: the car park's ground floor, the lane in front of the HDB
  block, the lane in front of Dawson. A rain tree at the east end of the Dawson
  lane comes down along it (`lane-tree`). Bots here trade shots down the long
  view under the decks more than they close in, even with cars parked on the
  car park's floor; their kills come about half as fast as in the town centre.
- **Stirling and town centre** (`queenstown-stirling`, 8 v 8). From the two
  Stirling slab blocks, with their void decks and access galleries, across
  Margaret Drive and the community garden to the town centre, with the court's
  tree. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

What the arenas changed in the district, for everyone:

- The hawker centre's tables stand in two rows of three either side of a middle
  aisle, where there were two rows of three across the whole floor. The aisle
  is the Hardpoint ring.
- The town square is level. It sloped about a metre from the hawker centre
  down to the market row, and a ring needs level ground (its station must stand
  at the ring's height). It is a pad in `QUEENSTOWN_TERRACES`, a little smaller
  than the paving, so the paving runs down to the lawn at its edges.
- Four waist-high planters stand round the square's middle, as the station's
  do, so the open square has something to crouch behind.
- Eight cars are parked nose in on Strathmore car park's ground floor, in two
  staggered rows, built as the cars on the Tanglin Halt parking apron are.

- The court's tree is a stage part built on the ground at y = 0 and then lifted
  onto the court's pad with everything it collides with (`liftStagePart` in
  the scene). Stage parts anywhere else on the hill need the same.

The town centre's starts were picked by running bots' Hardpoint matches from
slightly shifted starts: starting on the low corner by the cinema or on the
lawn west of the hawker centre lost almost every match, and these two split six
matches three each. That is bots, not people. Nobody has played either new
arena by hand.

## Verification

- `queenstown-landscape.test.ts` checks sustained relief and level site interiors,
  terrain raycasts against movement height, two-way walking at both player
  radii, direct terrace steps, road gradients, uphill/downhill driving, elevated
  dismount support and terrain-relative foliage concealment.
- `queenstown-housing.test.ts` checks void decks, ceilings, galleries and stairs
  at each building's actual base level, including bot access. Ground-deck
  regression rays check that each of the 18 deck/entry footprints has one visible
  floor and no hidden terrain surface.
- Furniture checks cover table/bench collision, single tabletop caps, the social
  approaches and pad heights. Existing complete deck/stair routes remain part of
  the checks. Flight checks guard against merged furniture sealing open airspace.
- Queenstown scene checks cover open roads, reachable stamps, solid furniture,
  retained facade detail and scene batching. Shared movement and vehicle suites
  guard the other districts' flat-ground behaviour.
- `scripts/queenstown-landscape-smoke.mjs` uses ordinary WASD in FPS and exploration
  to climb and descend the sustained estate approach, checking camera feet and
  host actor elevation. Start Vite and an isolated Chrome CDP session, then set
  `FPS_APP_ORIGIN` and `FPS_CHROME_ORIGIN` to those local origins.
- `scripts/review-queenstown-landscape.mjs` saves eight overview and walking-height
  views, including the stairs, retaining edge, contour path and road climb. Set
  `REGION_APP_ORIGIN` and `CHROME_DEBUG_ORIGIN` to the local servers.

## Historical cover comparison

[The earlier cover comparison](evidence/queenstown-cover-comparison.json) and
older `queenstown-landscape-*` evidence images describe the previous nine-bank
layout. Their aggregate distances are historical results, not measurements of
this hillside rebuild. The rebuild's acceptance depends on connected terrain,
usable routes, matching geometry and ground support, and walking-height review.
