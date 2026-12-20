# Raffles Place: the streets plan, as built

Raffles Place is being rebuilt from the `streets` plan (`src/plans/raffles-place-streets.ts`): a river with a bent
quay, the bay down the east side, and streets that curve and run on the slant in place of the grid. The owner said on
2026-12-15 to build it end to end without a verdict on each level, and that ground used by the present arenas may be
overwritten. It is built in stages that each play. The game reads `src/game/raffles-layout.ts`, never the plan.

The older record of one quay house front redrawn from a reference is in [raffles-refinement.md](raffles-refinement.md).
Nothing here was drawn from a new reference image: the layout is from general knowledge of the area.

## Stages

| Stage | What it covers | State |
|---|---|---|
| 1 | The river and Boat Quay | Built 2026-12-15 |
| 2 | The bay side: Fullerton, Collyer Quay, Clifford Pier | Built 2026-12-15 |
| 3 | The bent streets and the street blocks | Built 2026-12-15 |
| 4 | The corners: Telok Ayer, Shenton Way, the market | Built 2026-12-15 |
| 5 | Two 4 v 4 arenas and one 8 v 8 arena drawn from the place | Built 2026-12-15 |
| 6 | Street level: kerbs, verges, footways, road paint, crossings | Built 2026-12-20 |

## Stage 1: the river and Boat Quay

The ground is cut to the shore, so the quay is a wall with the river below it, and the kerb, the rail, the water you
cannot walk on and the map all read that one line (`RAFFLES_SHORE`). The bank bulges south in the north-west. Four
blocks of shophouses follow the curve there with bent lanes between them, and two more stand behind on Circular Road.
Each row has a five-foot way: the ground floor is set back behind posts under the floor above, so its front is a
covered walk. Mooring bollards, benches, lamps and trees keep to a band by the rail. A timber landing goes out over
the water where the square's north walk meets the quay.

What went: the straight riverside road, the straight river wall and its promenade, the seven quay houses in a line,
and the Church Street tower, which stood where Circular Road now runs. The stamps, the patrol spawn and the sectors
that stood on the old riverfront moved onto the quay.

### Where the build departs from the drawing

- **The river steps are a landing.** The plan draws steps down to the water. The district's ground is one level, so
  it is a timber stage at quay height with a rail on three sides.
- **The shore runs straight on past Battery Road.** The plan turns it south round the Fullerton point into the bay.
  That belongs to stage 2; until then the river runs to the east edge and the old east road still stands.
- **Four straight streets from the old grid are still there**, cut short where the river or a row now stands. They
  go in stage 3. The west one ends in a stub behind Circular Road.
- **The ground west of Circular Road is bare paving** until Far East Square is built in stage 3.
- **Café tables are furnishing strips**, not authored: they stand outside the five-foot way of the three long quay
  rows, where the game's street props put them.

### Not checked

Rendered from the air and at eye level in a software renderer, by day. Not played, not seen at night, and not seen
on a phone-sized screen. Bots have not been watched walking the quay.

## Stage 2: the bay side

The shore now turns south round a point and runs down the east side, so the east edge of the district is the bay.
Fullerton stands on the point: one stone block, four storeys over a ground floor set back behind columns on every
side, so there is a covered walk all the way round it. Raffles Quay is the first street laid as a bent ribbon: it
runs down the bay with a promenade of trees between it and the rail, and Fullerton Road joins it from the west.
Clifford Pier is a hall of white arches under a red roof on a deck out over the water, with a kiosk, benches and
crates inside, and a boardwalk off its south side back to the quay, so the pier is not a dead end. The Marina Bay
checkpoint moved from the old east road to the head of the pier.

What went: the east loop road, which is water now, the glazed footbridge and bus shelter on it, and the Collyer Quay
and Ocean towers that stood on it. Both towers are rebuilt on blocks behind the quay road.

### Where the build departs from the drawing

- **Collyer Quay's tower stands square**, not turned a few degrees as drawn: the tower builder only builds square
  to the map until stage 3 gives it a turn.
- **The Ocean tower stands alone.** Change Alley, the covered passage it belongs to, is stage 3, and so the street
  west of it is still the old straight one.
- **Raffles Quay runs on south to the old south road** past where the plan ends it at Shenton Way, until Shenton Way
  is built in stage 4.
- **The quay round the Fullerton point is too narrow for a car.** On foot you go round by the rail or under the
  colonnade. The plan draws a walk there, not a road.
- **No lawn in front of Collyer Quay.** The plan's lawn lay where the quay road and its pavement run.

### Not checked

Rendered from the air and at eye level in a software renderer, by day. Not played, and not seen at night. The
Marina Bay crossing has not been walked from either side.

## Stage 3: the bent streets and the street blocks

The streets round the square are bent ribbons now: Chulia Street comes in from the west gate and curves down to the
square, Cecil Street and Battery Road bow down its two sides, Market Street closes its south side and a river road
runs along the quay to Fullerton. Change Alley replaces the straight street east of the square: two rows of shops
face each other across a passage from Battery Road, roofed for the first stretch, and it comes out by the Ocean tower
looking straight at Clifford Pier. Far East Square is two low rows round a paved court north of Chulia Street. A
bank tower stands on its own block between Circular Road and Chulia Street.

What went: the straight streets round the square, the two straight streets on the outer sides, and the west road
north of the gate.

### Where the build departs from the drawing

- **Change Alley's rows are shophouse rows**, the same kind as Boat Quay's, not a modern arcade. Only the first
  stretch is roofed; past Flint Street it is open between the third row and the Ocean tower.
- **Far East Square has two rows, not three.** The west row and the lane beside the old arcade wait for stage 4,
  because the old west road still runs where they stand.
- **The Chulia Street tower stands square to the map**, as Collyer Quay's does.
- **Cecil Street and Battery Road stop at the old cross street** south of Market Street. South of it the grid is
  still straight until stage 4.

### Not checked

Rendered from above and at eye level in a software renderer, by day. Not played. Cars and bots have not been
watched on the new streets; the tests only check that every street's centre line is clear.

## Stage 4: the corners

Nothing of the old grid is left. Telok Ayer Street bends down the west side along the old shore, with a row of
shophouses on each side, a temple in a walled court on a lane off it, and a green beside it. Robinson Road and
Shenton Way run on the slant across the south-east from the quay to Cross Street, with four towers turned to stand
on the blocks between them; each tower's ground floor is set back behind columns, so there is a covered walk under
it on every side. Cecil Street and Battery Road carry on south past the market to Cross Street. The south-west and
south-east corners, which were a tower on a lawn and bare paving, are parks with trees and benches. Far East Square
has its third row, and a lane runs between it and the old arcade. A satay street runs down the market's east side.

What went: the west and south loop roads, the old cross street and the four straight streets south of it, the Cross
Street and Robinson Road towers, and the lawn that Telok Ayer Street now crosses.

### Where the build departs from the drawing

- **The market keeps its hall.** The plan draws Lau Pa Sat as an eight-sided market with four arms. The hall that
  stands has a tiled roof, a clock tower and ironwork that were drawn from reviewed references, so it was left, and
  only the satay street beside it is new.
- **The temple is a compressed stand-in**: one hall under two roofs in a court, not the real temple's sequence of
  halls. It was drawn from general knowledge, with no reference image.
- **The towers' ground floors are plain**: a dark core behind the columns with a glass front, no lobby inside.
- **Trees in the Shenton lanes are few**, placed where they clear both streets.

### Not checked

Rendered from above and at eye level in a software renderer, by day. Not played, not seen at night. The piece count
of the whole district build is about 250 against the shared guard of 292.

## Stage 5: the arenas

Three arenas are drawn from the built place, with no match-only cover in any of them (LEVEL-DESIGN principle 33).

- **Boat Quay** (`raffles-boat-quay`, 4 v 4): the curved quay, the bent lanes through its rows and Circular Road
  behind. One team starts at the quay's west end, the other by the bank tower. A tree behind the quay's row comes
  down across Circular Road at half time.
- **Change Alley** (`raffles-change-alley`, 4 v 4): the roofed passage, the back lane each side of its rows, Flint
  Street and the open stretch by the Ocean tower. One team starts on Battery Road, the other on the quay road. A
  tree comes down along the open stretch at half time.
- **Riverfront** (`raffles-riverfront`, 8 v 8): from the river landing through the square to Market Street. One team
  starts on the quay, the other on Market Street; the square's tree falls at half time.

The Exchange square arena (`raffles-square`) is unchanged, so the district has three small arenas and one large.

### Where this departs from what was asked or drawn

- **Boat Quay's rings are not on the quay.** A Hardpoint ring needs about nine clear metres across and the quay is
  eight between the rail and the house fronts, so all three rings stand on Circular Road and the court by the bank
  tower. The quay is a route in that arena, not an objective.
- **The sketch's two starts, Far East Square and Clifford Pier, are not arena starts.** They are nearly five
  hundred metres apart, twice the length of a large arena. The large arena is drawn round the square instead, as
  LARGE-MATCHES.md asks.
- **The old square arena still has its two match-only slabs.** It was left alone so nothing that names it breaks.
- **The falling trees are the old blob tree**, the one staged prop nine districts share, not a species tree.

### Not checked

The automated checks pass for all three: every ring is clear, every start is clear and can reach every ring, each
event resolves against the scene, and bots play a whole Free for All match on each in `free-for-all.test.ts`. No
Team Deathmatch or Hardpoint match has been simulated on them, and nobody has played them. Whether the two ends of
each are fair has not been judged. They have not been rendered with their stations in place.

The large arena's bot match was the first where a bot passed fifteen kills, the small arenas' count; the test now
holds each arena to the count it plays to.

## Stage 6: street level

The streets are finished as the CBD's are, from Robinson Road and Raffles Place photographs on Wikimedia Commons
(2024 and 2026) and a mockup the owner reviewed on 2026-12-20 (`raffles-street-ground.ts`, the finishes and
crossings in `raffles-layout.ts`). The builder became the shared `street-ground.ts` on the same day, and Raffles
builds identically on it (docs/STREET-LEVEL.md).

- **The carriageway lies a kerb (0.2 m) below the pavements.** Everything else in the district stays where it was
  built; only the tarmac sinks. The ground height (`rafflesGroundHeight`) reads the same step, so players step up
  it, bots too, and cars ride over it (`CAR_GROUND`). The pavement, walks, greens and paving are cut along the kerb
  line (`road-field.ts`, `kerbed-ground.ts`).
- **Kerbs** are painted in black and white metre blocks on Fullerton Road, Chulia Street, Battery Road, Telok Ayer
  Street and Robinson Road, and grey elsewhere.
- **Verges**: Raffles Quay, Cecil Street, Cross Street, Robinson Road and Shenton Way have a 1.5 m bed of clipped
  hedge behind the kerb, with a tree in it every twelve metres or so, and the footway beyond. The hedge stops no one
  and no shot; the trees' trunks do.
- **Footways** are granite pavers (a texture) on the streets that have them, and the district's plain concrete on
  Fullerton Road, the river road and Telok Ayer Street. The walks, courts and the rows' aprons are pavers too.
- **On the road**: double yellow lines along every kerb, gully gratings at the kerb every twelve metres, and the
  broken centre line.
- **Crossings**: eleven zebra crossings where a walk or the square meets a street, each with dropped kerbs that ramp
  down to a landing of yellow tactile tiles, flared sides, yellow zigzags on both approaches and a pair of black
  bollards at each corner. The verge and its hedge stop either side.

### Where the build departs from the photographs

- **One finish a street.** Real streets change finish from one side to the other and block to block; here a street
  has one kerb, one verge and one footway all along.
- **No bus stops, bus lanes or kerb ramps at building entrances**, and no covered linkways.
- **Junction corners are sharp**, not rounded, and where two streets with different footways meet, the line
  between pavers and concrete follows the cut, not a laid edge.

### Not checked

Rendered at eye level on Cecil Street, Battery Road, Market Street and Telok Ayer Street with SwiftShader; not
played, and not looked at on a GPU. The street ground takes about 1.4 s more to build the first time the district
loads (it is kept for later builds in the same page).

## What the build taught

- **Do not let two pieces end flush.** A build pass (`surface-ownership`) gives every coinciding surface one owner
  by cutting pieces out of their batch. Shophouse units that met face to face, a party wall whose foot was level
  with the wall beside it, and a trim whose underside was level with a floor each cost one draw per unit, and took
  the district sixty pieces over the guard. Units now stop short of each other behind a party wall that overlaps
  them, trims and roofs run the length of a row, and anything that stands on another piece sinks a little into it.
- **A street prop needs something under it within a few centimetres.** The cut ground is a hair below the old slab,
  so walks, aprons and pavements are laid where props stand.
