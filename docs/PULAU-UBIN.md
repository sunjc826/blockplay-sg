# Pulau Ubin and the Changi bumboat crossing

Pulau Ubin is the twenty-third playable district: an island you go round. It was
first built in October 2026 as a flat field with houses along a loop road. In
December 2026 it was drawn again from the `kampong-island` plan
(`src/plans/pulau-ubin-kampong-island.ts`), with real ground under it. What stayed
is the list of places, the bumboat and the loop. This is a compressed game
landscape, 540 m by 445 m, not a surveyed island or a route map, and its named
places are stylised counterparts.

The numbers are in `src/game/pulau-ubin-layout.ts` (shore, waters, lanes, decks,
houses), the heights in `pulau-ubin-ground.ts`, the building in
`pulau-ubin-scene.ts` and the small things people leave about in
`pulau-ubin-props.ts`. North is -z.

## Travel in the game

In Open World or Training, travel to Changi and follow the Pulau Ubin route marker to the
Changi Point landing at **X -14, Z -216**, the end of the ferry terminal's jetty. Approach on foot. The HUD shows
**T · Board bumboat to Pulau Ubin** within four metres. Press T, or tap the
boarding prompt on touch, to cross. The existing living-player, on-foot,
ground-level and proximity guards apply. The boat is scenery at a fast-travel
crossing, not a newly driveable vehicle or a real-time sailing simulation.

You arrive at **X 0, Z 193** on the island’s jetty. Walk south to
**X 0, Z 205** and board the return bumboat to Changi. Arrivals face inland and
sit twelve metres beyond the return trigger, so they cannot bounce back
immediately. The crossing is free in the game; your health, armour, ammunition
and carried equipment travel with you. Supplies retain their existing seeded
contents across return visits. No fares, queues, schedules or ticket sales are
simulated. The normal district selector can also start an expedition on Ubin.

The mainland landing is Changi Point Ferry Terminal's jetty, on the point beside
Changi Village in the north of the Changi map as rebuilt in December 2026
([CHANGI.md](CHANGI.md)). Airport-to-village distances are compressed. Its new geometry has no accepted photographic-reference claim;
Changi’s existing reviewed features remain scoped to their previous evidence.

## What is there

| Place | As built |
| --- | --- |
| Ubin Jetty and the arrival square | A roofed wait half way out, mooring posts and fish traps, the bumboat alongside. The square has a ferry shelter, the island office, notice boards and the way in under the village's sign |
| Village street | Five rows of low shops under zinc roofs, each with a verandah along its front: bicycles for hire, provisions, drinks, and people's front rooms. Most units can be walked through to the yards behind. Stalls under tarpaulins along the jetty road |
| Corner shophouse | A coffee shop open on two sides, a stair to rooms above, and a gallery over the jetty road. The rain tree that can fall stands beside it |
| Seafood places | Two kitchens on stilts either side of the jetty, joined to it by boards |
| Court, stage and temple | A paved court with the wayang stage on one side, steps at both its ends, and a small temple on the other. No match has a ring at the temple |
| Kampong | Fourteen houses with a verandah, two rooms and a back door, four of them on stilts, along lanes that bend and dip. Wells, washing, fruit trees and vegetable beds between |
| Pekan Quarry | The small one behind the village: deep green water, a rock ledge along its near side, and faces on the far one |
| Ubin Quarry | The large one: granite faces round it, water in the northern half, the old works on a floor in the southern half, with two ramps, a derrick, an engine house and a flight of steps. The old lookout is over its west rim |
| Puaka Hill | The highest ground, 22 m, bare granite with a rail round the top and three ways up |
| Creek and prawn ponds | Mangroves up a creek from the south shore, bridged twice, and two old ponds between earth banks |
| Ketam | Rough trails up and down the west side |
| North shore | A stream, a campsite above a beach, and shelters along the road |
| Chek Jawa | A half-timbered visitor cottage of two floors with its own small jetty, a viewing tower twelve metres high, and boardwalks in a loop through the mangroves and out over the flats |
| Old plantation | An open field by the inland road, kept for the practice range |
| Mown clearings | Six small level lawns by the shore, one of them beside the court, with nothing growing on them: the only ground outside the plantation flat enough for a helicopter |

The lanes are country lanes: concrete in the village, laterite with wheel ruts
beyond it, trodden trails off them. None has a kerb, and beyond the lamps none has town street
furniture. Forest covers the inland and the west, thick in some places and open in
others. Ferns, reeds and shrubs hide a figure and stop nothing; trunks, boulders,
logs, banks and granite blocks stop a round.

Every deck, ledge and trail can be left at both ends, but for the two jetties: the
big one ends at the boat, and the cottage's is a short one to look out from.

### Measured, before and after

`pnpm analyse:layout` counts solid things only, on a level plane at eye height.

| | October's field | Now |
| --- | --- | --- |
| Built on | 2.9% | 2.8% |
| Raised ground to stand on | 0.7% | 2.6% |
| In sight from an average spot (north, middle, south) | 75.6% (72.8, 78.0, 73.8) | 45.0% (50.8, 43.9, 39.1) |
| Clear distance round a soldier, mean and median | 99 and 100 m | 68 and 69 m |

The island went from the most open district by a wide margin to about the middle
of the open ones, level with the Botanic Gardens, with no more buildings than
before. The count misses what the folds of the ground, the ferns and the leaves
hide, and it reads heights from sea level, so nothing standing on a hill counts
either. The sector labels have the same blind spot: Puaka Hill, the kampong and
the lower lanes read `open` with houses and trees all over them, because they lie
higher than the shore. By the same test the village's rows, Pekan Quarry, the north
beach, the cottage, the coconut shore and the mangroves are `dense`, the jetty
`open`, and the rest `broken`. Every sector but the cottage read `open` before.

### Where it departs from the plan

- The prawn ponds are two, not three. A mown clearing lies where the third was drawn.
- The plantation field is level, and the six mown clearings were not on the plan:
  a helicopter only stands on ground at height nought.
- The boardwalk is 5.6 m wide, broader than the real one, with a small platform at
  each hard turn, so that two people pass and nobody catches on a corner.
- Ubin Quarry's faces are cut blocks in courses, not one rough cliff.

## Arenas

All four are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33). No start in any of them can see a start of the other team.

- **Village street** (`ubin-village`, 4 v 4). The same id as before, over new
  ground, with its best idea kept: the rain tree by the corner shophouse still
  comes down. Stations: the crossing in the middle of the street, the well among the
  kampong houses and the square by the jetty. The shops are walked through.
- **Quarry works** (`ubin-quarry`, 4 v 4). The old works on Ubin Quarry's floor,
  the road along the rim above it and the head of the creek in the trees behind.
  Two ramps and a flight of steps join floor and rim.
- **Chek Jawa** (`ubin-chek-jawa`, 4 v 4). The fork in the durian road, a glade in
  the forest and the deck under the viewing tower among the mangroves.
- **Kampong lanes** (`ubin-kampong`, 8 v 8). The well, the orchard path and the
  clearing under Puaka Hill, one behind another half way across. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all four in tests; nobody has by hand beyond standing in each as
a player. The matches below were run on 2026-12-23 in a worktree of the build, so
with the bot code as committed (`arena-rules.ts`, `fps-engine.ts` and
`bot-routes.ts` as they stand at `bc37ee81`). Three Hardpoint matches an arena from
seeds of their own, four for the village, then as many with the two teams' starts
swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Village street | Bravo 4, Alpha 0 | Bravo 3, Alpha 1 | the crossing about half, the well about three fifths, the square a little over a third |
| Quarry works | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the works floor about a third, the rim road a little over half, the creek head three quarters |
| Chek Jawa | Bravo 3, Alpha 0 | Bravo 2, Alpha 1 | the fork about three fifths, the tower's deck two fifths, the glade two thirds |
| Kampong lanes | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the well a little over half, the orchard path and the clearing about three quarters |

Bravo wins from either end, as on most arenas since Kampong Glam, which points to
the factions' weapons more than to the ground: in two-minute Team Deathmatches the
scores were 26 to 35 and 14 to 45 at Kampong lanes, 16 to 25 and 17 to 28 at the
quarry, 16 to 29 and 14 to 31 at Chek Jawa and 15 to 31 and 13 to 38 in the
village, as drawn and swapped, over three or four matches each. The first kill came
between ten and thirty-five seconds in, and every bot fired. In the large arena
whoever starts by the field does better at the well, and whoever starts over the
small quarry does better at the clearing. The works floor stands empty two thirds of the
time: it is the longest walk from the creek head, which is the ring before it.

What was changed because of what the checks showed. The village's western team
started in the street and could see the other team straight down it; it starts
behind the shops now. At Chek Jawa both teams started on the durian road with the
same fault, and one was much nearer the tower than the other; they start off the
road to either side of the forest, as far from the tower as each other, and the
fork's and the glade's rings moved to half way between them. The square's ring in
the village moved ten metres inland, where it is held nearly twice as much of the
time as it was by the water.

## Real-world access and research

In real life, boats leave **Changi Point Ferry Terminal beside Changi Village**,
at 51 Lorong Bekukong. NParks describes an on-demand bumboat crossing of about
ten minutes, typically S$4 per passenger each way, with departures usually
waiting for twelve passengers. Operators manage the service privately; confirm
the fare with the operator. These real arrangements are not game mechanics.

Research checked on 31 October 2026:

- [NParks: Visit Pulau Ubin](https://pulau-ubin.nparks.gov.sg/visitubin/), for
  mainland access, the village context and the island’s quarry history.
- [NParks: Nature-based recreation](https://pulau-ubin.nparks.gov.sg/nature-based-recreation/),
  for quarry viewpoints, designated trails and the Chek Jawa visitor area.
- [MPA: Public landing points](https://www.mpa.gov.sg/port-marine-ops/operations/port-infrastructure/landing-points),
  for Changi Point’s role serving the northern offshore islands.

The scene has an empty `referenceFeatures` list and no reviewed learning-card
catalog. No new paid imagery, voice, sound or model calls were made. Photographic
capture allowances and earlier acceptance/rejection records are unchanged.

## Verification

`src/game/pulau-ubin.test.ts` walks into the shophouse, the cottage, the tower, the
stage, the quarry and all fourteen houses, up and down again. It checks that every
lane and boardwalk is clear from end to end and within a walk, that no grass
grows on stone, sand or water, that nothing is left in the plain white a missing
colour falls back to, and that nothing low enough to trip on is hidden. The shared district tests check water exclusion, vehicles,
supplies, cover labels and batching, and `ferry-travel.test.ts` both landings.
