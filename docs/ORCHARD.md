# Orchard

How Orchard is laid out, what was built from the `bends` plan, and where the build
departs from the drawing. The plan is `src/plans/orchard-bends.ts`; the built
streets, open ground and street rows are in `src/game/orchard-layout.ts`, and
the scene is `src/game/orchard-scene.ts`. The game reads the layout, never the
plan (docs/LEVEL-DESIGN.md, principle 13).

The owner let the sketch and the ground plan run through to a build on
2026-12-15 without waiting for a verdict on the massing, and said the ground
used by the small team arena could be redrawn.

## The place

Orchard Road comes in at the north-west corner under the trees, turns at Scotts
junction, runs straight past the malls, and turns again past Ngee Ann City to
leave at the south-east corner. Neither end sees the other.

- **South side:** ION Orchard on the Paterson Road corner, Wisma Atria, Ngee
  Ann City behind its square. Each keeps its atrium and two gallery floors,
  with the gallery links between them and Wisma's bookshop at the back.
- **North side:** TANGS on the Scotts Road corner under its hotel tower, Cuppage
  Terrace, Somerset plaza, Centrepoint, Orchard Point.
- **Orchard Turn** bows behind the malls: loading docks and a car park on the
  mall side, a row of shophouses across the street. Orchard Link and a service
  lane run between the malls from the boulevard to it.
- **Scotts Road** curves north from the junction past three hotels.
- **Cairnhill Road** runs behind TANGS and Somerset plaza, with flats on the
  north side, two of them under towers, and terraces at the top of the hill.
- **Emerald Hill Road** bends up from Peranakan Place between two terrace rows.
- **The Tanglin end** is a hotel behind a round forecourt with a taxi stand.
- **Dhoby Ghaut** has the bandstand at the foot of the green, where it ends the
  view down the boulevard, Plaza Singapura in two halves with an arcade through
  it, and the station on its plaza.

## What moved with it

- The three malls, their stations and the covered footway between Wisma and
  Ngee Ann City crossed the boulevard. Everything inside them crossed with
  them, so the same doors, stairs and shelves are there, the other way round.
- The spawn stays on the boulevard. Stamps, sectors, encounter spawns and the
  street furniture strips follow the new places, and there are new ones for
  Orchard Turn, Cairnhill Road, Paterson Road, the Tanglin forecourt and the
  Dhoby Ghaut plaza.
- The practice range moved from the old east lawn, which the boulevard now
  crosses, to the east side of the Dhoby Ghaut green.
- The ring road is gone, so the checkpoints stand where streets leave the
  district: Botanic Gardens at the Tanglin end, Toa Payoh at the top of
  Scotts Road (it was at the east end of Cairnhill Road until 2026-12-24, when
  the link to Upper Thomson was taken out), Chinatown where the
  boulevard leaves in the south-east, Little India on the Dhoby Ghaut plaza.
- The small team arena and the flood kept their stretch of the boulevard and
  were turned over with the malls.
- The taxi stand moved from beside the hotel slab to the Tanglin forecourt.
  The covered footway west of ION is gone: Paterson Road runs there now.

## Where the build departs from the drawing

- **Rows on a curve are straight pieces.** A hotel, a dock or a terrace along
  a bent street is built as straight stretches turned to the road, each running
  on a little past a corner that opens so the backs meet. The drawing shows them as smooth strips.
- **The hill is flat.** Cairnhill and Emerald Hill are drawn as a rise. The
  district has no ground heights, so the lanes bend but do not climb, and the
  hill steps are a level path.
- **The malls are 65 m back from the middle of the road, all three.** The
  drawing sets Ngee Ann City a few metres further back than the other two. The
  built malls share gallery links, so they were moved together as one piece.
- **Ngee Ann's square is the built forecourt.** It is deeper than the drawn
  square and reaches the kerb.
- **TANGS cannot be entered**, as the sketch says. Opening it is still later.
- **The car park and the docks are solid.** The drawing does not say either
  way. The docks have a raised platform to climb on and a canopy over it.
- **The hotels' porches are shallow.** The hotels front Scotts Road four metres
  from the kerb, so a porch is a canopy over the pavement, not a driveway.
- **No footbridges or underpasses.** None were drawn.
- **Planting.** The rain trees in the boulevard's verges, and the trees and
  gingers in the gardens, are the island's species from the plant kits
  (principle 29). No legacy blob trees are left in the district.

## Arenas

Three, all fought through the place with no match-only cover (principle 33).
The old boulevard strip with its six slabs is gone.

- **Wisma crossing** (`orchard-boulevard`, 4 v 4). From the north footway of
  the boulevard to the yard behind Wisma Atria: the road, which floods at half
  time, the station entrance, the open atrium with its galleries and bookshop,
  and Orchard Link down the west side with its kiosks and planters. Stations:
  the boulevard, the atrium, Orchard Link.
- **Emerald Hill** (`orchard-emerald`, 4 v 4). The foot of the hill:
  Peranakan Place, the bent lane between the porches as far as the hill steps,
  the alley behind the east terrace row, and the gardens the alley and the
  steps both lead into. One team starts on the boulevard's footway, the other
  on the far side of the gardens. An old tree in the gardens comes down across
  the steps. Stations: Peranakan Place, the gate from the alley into the
  gardens, the gardens. The lane is too narrow to hold a station. It was first
  drawn all the way up to Cairnhill Road and cut back: bots took over a minute
  to meet, and some never fired.
- **Mall belt** (`orchard-belt`, 8 v 8). ION and Wisma with Orchard Link and
  the gallery bridge between them. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

Bots have played all three in tests. Nobody has played them by hand, and none
has been judged for fairness: on Emerald Hill one team starts beside
Peranakan Place and the other beside the gardens, and the gate between them
is nearer the gardens.

## Not done yet

- Nobody has played it. The turns hiding each end of the boulevard was
  measured on the drawing, not judged at eye height.
- The walk and the corners of the plan are not drawn.
- The back streets have buildings and trees but few of the small things a
  visitor expects (principle 30): bins, bollards, parked vans at the docks.

## Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Orchard Road has grey granite kerbs and a
granite paver footway out to the grass verges and their rain trees; Scotts Road a clipped hedge verge with trees
and pavers; Orchard Turn and Cairnhill Road painted kerbs and plain concrete. The boulevard's three zebras are now
crossings with dropped kerbs, and its lane lines and arrows are laid with the street paint. The district is paved
wall to wall in concrete, cut round the planting, in place of the old base slab. Ngee Ann City's forecourt used to
run five metres out over the carriageway and now stops at the footway.
