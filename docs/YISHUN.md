# Yishun: final boss of the heartlands

Yishun is the twentieth playable district. Its danger is a deliberately
exaggerated game joke. Real residents and real-world safety are not the subject
of the combat rating. The familiar town remains a warm, leafy heartland; the
fictional combat factions supply the chaos.

## Playable layout

The compressed map is a town round its centre, rebuilt in December 2026 from
the `town` level plan (`src/plans/yishun-town.ts`). Yishun Ring Road curves
round it in two halves joined by the dam. Northpoint-inspired twin retail
wings and their terrace face the elevated station across Yishun Avenue 2, with
a bus interchange hall on the far side of the viaduct. Chong Pang market has a
shop row and a hawker square. Twenty blocks of flats stand round four courts
and along Yishun Central; each keeps a void deck to walk through, with a lift
lobby and a shop filling part of its foot. Yishun Pond is rounded, with a path
round it and a lookout deck on its south bank, and a hospital beside it.
Yishun Park is a wood in the north-east. Lower Seletar reservoir takes the
south-east, with Rower's Bay on its south bank, a park and the pavilion on
its north shore, and the dam straight across. A stadium stand and a pool
stand on the south edge. Eleven stamps connect these places.

Four of these places are furnished to be fought through, in the open world as
in a match (see [Arenas](#arenas)): the neighbourhood courts have a street
soccer court, a precinct pavilion with a stage, a playground, a residents'
corner, a bin centre, bicycle sheds and a community garden; Chong Pang has
drink stalls in its aisle, a back wall with a delivery yard behind it and a
bus stop on Ring Road; Northpoint's forecourt holds a night market, kiosks and
an event stage; and the station yard and the interchange have a stair hall, a
lift block, a taxi stand, a kiosk and three buses.

All roads, collectible positions, ground anchors and checkpoint arrivals are
authored for gameplay. They do not represent surveyed distances or access
plans. The pond and the reservoir are impassable water. The eight-target FPS
range and its vehicle spawns are on the stadium pitch.

### The town plan, as built

The streets, paving, water and blocks are data in `src/game/yishun-layout.ts`
and `yishun-scene.ts` builds from it. Where the build departs from the
drawing, or stops short of it:

- The bus interchange is across the avenue from Northpoint, not part of it as
  in the real town. The owner was asked and chose to keep it there.
- The reservoir is two sheets of water with a strip of ground between them;
  that strip is the dam. It is short for a dam and close to the pond.
- Water cannot be swum or boated. Its collision is rows of low rectangles, so
  the review map draws it in the colour of low cover, as it did the old pond.
- Yishun Park is flat. The plan calls it a rise; the district has no terrain.
- The shop at the foot of a block is a plain box with glass. It has no
  interior and no night shop window.
- Only three of the four groups of flats have a playground and hedges;
  Yishun Central is a street, not a court.
- The practice range is on the stadium pitch, not in the reservoir park, which
  is too small for the helicopter.
- The sketch's two team starts (Chong Pang market, Rower's Bay) are not wired
  to anything. The district spawn is as it was.
- The interchange's three buses stand still. The dam has no traffic, the pool
  no swimmers.
- New trees are rain trees from the species kit, with a trunk that collides.

### Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Ring Road
and the Khatib road are estate roads: grey kerbs, a grass verge with rain trees
and a narrow concrete footpath behind it. Avenue 2 past Northpoint and the
station, and Yishun Central between the blocks, are the town centre's streets,
with kerbs painted black and white and granite pavers to the kerb. Avenue 1
has a clipped hedge in its verge and a concrete path. The dam has grey kerbs
and a concrete footway out to each parapet, with nothing planted on it; it is
ground between the two sheets of water, so its road is cut into it like any
other, and the street ground leaves the pond and the bay out.

There are zebras with dropped kerbs and bollards where the station walk meets
Avenue 2, by the market linkway and the station yard on Ring Road, by the
stadium and Rower's Bay on its south side, by the hospital on Avenue 1 and in
the middle of Yishun Central. The old flat tarmac, pavement ribbons and centre
line are gone, and the grass and every square stop at the kerb. Avenue 2's bus
stop stood on the footway's edge and now stands back off it. The Avenue 2
control point moved off the middle of the road onto its east footway by the
station yard: with the road sunk, its two sides were a kerb apart. Central
heartland's verge trees make it dense cover. No road here is left unkerbed.

## Fictional combat tuning

- High risk and tier 3 loot; eight mixed-role bots in its district patrol preset,
  the largest preset at introduction. The current open world uses a shared,
  bounded battlefield roster instead of increasing its size per district.
- Nine sectors with mercenary heat floors of .75–.9, ceilings of 1 and
  hair-trigger curves. Allied bands remain .1–.45. Heat raises enemy kit and
  reinforcement pressure within the existing roster; no new AI rules or
  unlimited population are introduced.
- At rest the actual district heat field has about .988 enemy strength and a
  12.3-second heat-based top-up interval, versus about .732 and 19.5 seconds for
  the existing Raffles Place, Changi and Tuas presets. Other transport budgets,
  protected spawn rules and event cooldowns still apply.
- Thirteen tactical supplies: five weapon, four ammunition, two medical and
  two armour crates. Base weapon probabilities are 55% elite, 35% field and
  10% issued, with normal sector bias. Food is handled separately.
- Chong Pang, the Northpoint forecourt, the station approach and the linkways
  sector (which holds the neighbourhood courts) have measured `broken` cover,
  the last three since the arenas' furniture went in. Market stalls shelter
  players; water and planted crowns do not become bulletproof walls.

The picker says “Final boss of the heartlands”; the road sign says “WELCOME TO
YISHUN — GOOD LUCK”. The briefing explicitly calls this fictional combat.

## Arenas

Five, all fought through the place with no match-only cover (LEVEL-DESIGN
principle 33). The old courts arena, six slabs on bare paving, is redrawn.

- **Neighbourhood courts** (`yishun-courts`, 4 v 4). The paved court between
  block 616 and the viaduct. A street soccer court stands at the north end
  with boards down its sides and a rebound wall at each end; the precinct
  pavilion in the middle has a stage, a notice wall and a feature wall down
  each side, so its four corners are the ways in; the playground is at the
  south behind a hedge. One team starts on the lawn by the welcome sign, the
  other on the lawn in front of block 617. Block 616's void deck and the
  community garden are the way round on the west. The substation by the sign
  fails at half time. Stations: the pavilion, the soccer court, the
  playground. It stops at the paving's east edge: with the viaduct's lawn in
  it bots traded shots across the width and the stations stood empty.
- **Chong Pang market** (`yishun-chong-pang`, 4 v 4). The hall with its two
  banks of stalls and the tables and drink stalls in its aisle, the lane by
  the shop row, the delivery yard behind the hall's back wall, the hawker
  square and Ring Road with its bus stop. Alpha starts on the lawn south of
  the road, Bravo north of the yard. The awning at the shop row's corner of
  the square comes down at half time. Stations: the aisle, the square, the
  yard. The back wall is there for the fight as much as for the market:
  without it the team from the north reached the aisle first, stood in the
  open and lost it.
- **Bus interchange** (`yishun-interchange`, 4 v 4). The interchange's hall
  with two buses in their bays and a third across the apron, the railed
  concourse and the ticket office; the station yard under the viaduct with
  the stair hall, the lift block, a taxi stand and a kiosk; Avenue 2 with its
  bus stop and the covered walk. One team starts at the foot of Northpoint's
  east stair, the other on the apron east of the hall. A rain tree at the
  corner of Avenue 2 comes down across it. Stations: the yard, the bays, the
  avenue.
- **Northpoint night market** (`yishun-northpoint`, 4 v 4). The forecourt with
  two rows of stalls facing each other across a lane, two more stalls across
  the lane, kiosks, the mall's event stage, the seats, and the terrace
  overhead with a stair at each end. One team starts at the west end, the
  other on Avenue 2's kerb. The food tent on the south side comes down.
  Stations: the lane, under the terrace, the seats.
- **Town centre** (`yishun-town`, 8 v 8). The forecourt, Avenue 2, the station
  yard and the interchange in one. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

Bots have played all five in tests; nobody has by hand. In bots' Hardpoint
matches from slightly shifted starts (six each) the interchange, the night
market and Chong Pang split three each, and the town centre went four to two
to the east. Bots' Bravo team wins more than its share on two of them
whichever end it has: on Chong Pang it won five of six from the south, so it
was given the north, where it wins three; on the courts it wins four of six
from the south and all six from the north, so it has the south. In the town
centre the ring on Avenue 2, an open road, stands empty most of its minute.
Bots-only Team Deathmatch, first two minutes: seven to fifteen kills, the
first between twenty and forty-five seconds in.

## Research and provenance

Landmark selection was checked against these public sources on 31 October 2026:

- [HDB: Yishun town](https://www.hdb.gov.sg/about-us/our-towns-and-estates/yishun).
- [HDB: Yishun Town Design Guide](https://www.hdb.gov.sg/-/media/doc/DDG-UPG/TDGs/Yishun-Town-Design-Guide.pdf),
  identifying the MRT, Northpoint and town/park nodes. No PDF geometry was copied.
- [NParks: Yishun Park](https://www.nparks.gov.sg/visit/parks/park-detail/yishun-park).
- [PUB: Yishun Pond](https://www.pub.gov.sg/Public/Places-of-Interest/Our-Reservoirs-and-Waterways/Yishun-Pond).

This addition has schematic geometry and an empty `referenceFeatures` list.
It has no accepted photographic-reference claim, no reviewed learning catalog,
and was not part of the September correction pass for the original nineteen
districts. No paid Google captures, model or audio requests were made.

## Validation

Shared district checks exercise car-width spawn/anchor/stamp reachability,
every displayed road, all checkpoint arrivals, FPS targets, motor-pool clearances,
capture-site placement, upper-floor access, supply placement and disposal.
The Yishun-specific regression checks the shipped district adapter's higher
heat pressure, quiet-time floor, physical passages, pond exclusion and direct
reversible connections. Browser review covers the rendered landmarks and actual
game entry; run evidence is retained locally in `.cache/yishun/`.
