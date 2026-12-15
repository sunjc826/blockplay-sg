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
  to anything. The district spawn and the `yishun-courts` team fight are as
  they were, cover slabs included.
- The interchange has no buses, the dam no traffic, the pool no swimmers.
- New trees are rain trees from the species kit, with a trunk that collides.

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
- Chong Pang has measured `broken` cover; the remaining sectors were measured
  `open` before the December 2026 rebuild and have not been measured since. Market stalls shelter players;
  water and planted crowns do not become bulletproof walls.

The picker says “Final boss of the heartlands”; the road sign says “WELCOME TO
YISHUN — GOOD LUCK”. The briefing explicitly calls this fictional combat.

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
