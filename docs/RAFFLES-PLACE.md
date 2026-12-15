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
| 4 | The corners: Telok Ayer, Shenton Way, the market | Not built |
| 5 | Two 4 v 4 arenas and one 8 v 8 arena drawn from the place | Not built |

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
