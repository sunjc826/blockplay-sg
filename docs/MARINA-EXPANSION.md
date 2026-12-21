# Marina Bay expansion — 13 September 2026

> Historical expansion record. The November 2026 ground-combat pass reduced the
> playable footprint to 435.6 × 369.6 game metres while retaining the landmarks
> and fourteen stamps. See [Marina combat layout](MARINA-COMBAT.md) for current behavior.

## Street level (21 December 2026)

Marina Bay was the last district with flat roads. Its carriageways now lie a kerb below the pavements, as the other
districts' do ([Streets at street level](STREET-LEVEL.md)), with kerbs, footways, verges, road paint and zebra
crossings. `src/game/marina-streets.ts` says where the streets are and how each is finished;
`src/game/marina-street-ground.ts` lays them. Not played, and not seen on a GPU: checked by tests and by renders
at eye level and from the air.

What each street got, and why:

| Street | Finish | Why |
| --- | --- | --- |
| Esplanade Drive (north of the bay) | Grey kerbs, a metre of granite | It runs between the Esplanade's forecourt and the bay promenade, which are its pavements |
| South road (south of the bay) | Grey kerbs, granite | The promenade's planters and shade trees are already its planted verge; the garden courts are its other pavement |
| Raffles Avenue (to the Sands corner, and the north road to the Flyer) | Grey kerbs, grass verge with rain trees, granite footway | The waterfront avenue, tree-lined |
| Bayfront Avenue (behind the Sands) | Black-and-white kerbs, grass verge, granite footway, yellow rain trees on the Sands side | Its reference photographs show the painted kerbs; the gardens' own rain trees line the other side |
| Bayfront Road (past the mall and the museum) | Grey kerbs, granite, 8 m wide | The tower east of it stands on the old road edge, so the road is narrower and the mall's grass and trees are its verge |
| Garden road, and the links to it | Grey kerbs, granite | Paved courts both sides |
| Garden road east of the avenue | Grey kerbs, grass verge with trees, concrete footway | The gardens' edge |
| Harbour road (the southern promenade) | Grey kerbs, clipped hedge with tembusu, concrete footway | A promenade road lined with planting |
| Marina Gardens Drive (the east side road) | Black-and-white kerbs, concrete | A service road; its reference shows the painted kerbs |
| Harbour road's west side | Grey kerbs, concrete | A service road |
| Marina Boulevard, Raffles Quay | Grey kerbs, granite over the 3 m pavement the plan gave them | Their grass verges, trees and lamps stay where they were |

Twelve zebra crossings, each with dropped kerbs, tactile tiles, zigzags and bollards, none in a junction: the
Esplanade's forecourt, the mall's passage on Bayfront Road, one at each end of the promenade's planter row on the
south road, two between the courts on the garden road, the two walks from the Sands into the gardens on Bayfront
Avenue, the way to the Flyer on Raffles Avenue, both ends of Battery Lane (the Helix Bridge stair is beyond the
eastern one, on Raffles Quay) and Civic square on the boulevard.

How the ground is put together:

- The lawn the east and south of the district stand on was five boxes a metre deep. It is one sheet now, cut back to
  the kerbs. Under each crossing's dropped kerbs it is left out, and granite is laid from kerb to back.
- The flat slabs laid on it (the aprons, the garden courts and their seams, the forecourts, the promenade strip) are
  still boxes, each cut back to the footway of any straight road it reached. The courts crossed the garden link and
  lay over the road shoulders; they stop at the footways now.
- The west bank's paving and lawns are cut back to the kerbs of the two bent streets and come down with their dropped
  kerbs; its squares and lanes stop at the back of the footways. The two bridges carry their streets a kerb down over
  the river, and the river's water is left out under the two decks.
- The gardens' walks stop where the footways begin, and the Shoppes' paving stops at the back of the footways north
  and south of it.
- The old road boxes, shoulder bands, centre dashes, kerb lines, kerb blocks, yellow lines, gullies and the zebra
  stripes that lay in two junctions are gone; the street ground draws all of that.

What moved or was trimmed, because it stood in a carriageway or on a footway:

- The north road stops at the Flyer's forecourt. The length beyond ran through the foot of the Flyer's service core
  to a dead end. The road is also 1.8 m further north, out from under the gantry to the wheel's hub.
- The flyover stands 3 m further north: its south piers stood in Raffles Avenue.
- The first lamp on the north road stood in Bayfront Road and is gone.
- One garden wall south of the garden road is 1.8 m shorter at its north end, and the west garden kiosk stands 1.5 m
  further south, clear of the south road's footway.
- The planter row along the south road is one planter shorter at each end, where its two crossings are. It is the
  Bayfront arena's wall between the promenade and the road, so no crossing opens a way through the middle of it.
- Two of Civic square's ring of trees, a bench and a lamp are gone where the boulevard's bend cuts across the
  square's west rim, and the square's paving stops at the kerb there.
- The gardens' planting keeps off the last stretch of the garden walk, which runs out onto the garden road.

What changed for play:

- Two arena control points moved, because a point and the station 5.5 m behind it must stand on one level and be
  reached from both sides: Garden pavilions' west pavilion point stood on the garden road and is now on the court
  north of it, between two benches (-23, 91); the entrance canopy point (Sands forecourt and Bayfront) is 2.5 m
  further east, so the way to it from the west does not start on the east link's carriageway.
- Three sectors measure `broken` where they were `open`, from the verge trees: the barrage approach, the civic
  district and the Flyer (`src/data/region-sectors.ts`).
- A vehicle on a road rides a kerb lower, and the arena snapshot check (`validArenaSnapshot`) took any land vehicle
  below 0.13 m for a bad snapshot. It now reads the ground under the vehicle. This held for every district at street
  level, and showed here because Marina's bounds are what the arena tests run on.
- Patrol points and stamps on a carriageway are where they were, a kerb down (the Bay crossing stamp is on Esplanade
  Drive).

Cost, on the development VM with nothing else running: the first build of the district takes 2.6 s where it took
1.1 (the street ground is cut once, then kept); later builds take 1.15 s where they took 1.1. The scene has about
315,000 more triangles (1.33 million, from 1.01): the street ground's kerbs, granite and paint, the cut edges of the
lawn and the paving, and about fifty verge trees. The number of meshes is unchanged. Frame rate was not measured.

Known faults: outer corners where two roads meet are square, some with a half-metre notch (as in the grid
districts), and the footways do not turn the outside of a corner; where the boulevard joins the garden road on the
slant, a few metres of its corner are bare paving where granite should be; the falling rain tree of the garden
road's event may lie 0.2 m above the carriageway; the real Raffles Avenue and Bayfront Avenue have planted medians,
which these 9.6 m roads have no room for; the verges on the west bank's two streets stand a metre back from the kerb,
where the plan put them, not against it.

## Static reference quality pass (latest)

The approved `reconstruction/marina-static-quality-plan.json` batch adds 25 cached 640 × 640 Static API images using existing panorama metadata (zero additional metadata requests). All 25 were visually reviewed: **19 accepted, six limited, zero rejected/pending**. Full source-to-model notes are in `reconstruction/marina-bay/references/static-quality-review.md`. Cropped or obstructed frames were retained with honest limitations, not re-queried.

The 726 × 616 playable bounds, all 14 stamps, road graph and 389 colliders remain unchanged. Quality changes are focused on the modeled landmarks:

- Garden structures now have straight planted cores, narrower shoulders and flared branching crowns instead of full-height conical cages.
- The conservatories gained 224 fine dark glazing-grid segments between the heavier white ribs.
- The observation wheel gained 16 rounded glazed capsules, window divisions and a central axle.
- Sands gained 3,240 mullion segments that follow both splayed faces; the old floating straight west-side grille was removed.
- The Esplanade-inspired pods gained 472 triangular sunshades. Their placement is an authored motif, not an exact reconstruction of partially tree-obscured imagery.
- Merlion blue/grey tile bands and grout, flyover underside beams and layered southern canopy louvers improve close-up material contrast.

Static Merlion details now join the scene's instance batches. The final quality scene has **14,310 instances in 42 batches**, 211 direct scene children and the same 389 colliders. The eight Marina tests cover unchanged bounds/stamps, route and collectible reachability, quality-detail counts and batching. Targeted offline renders were inspected at `/tmp/marina-quality-esplanade.png`, `/tmp/marina-quality-conservatory.png`, `/tmp/marina-expansion-wheel.png` and `/tmp/marina-expansion-greenway.png`. The diagnostic wide render reports 236 draw calls / 194,969 triangles with shadows disabled; it is not a gameplay FPS measurement.

Earlier milestone metrics below are retained as history and are superseded by this quality pass.

## Third-ring milestone (current)

The playable area is now **726 × 616 game units**, 447,216 square units: **1.73×** the preceding 556 × 466 map, and 3.57× the initial 396 × 316 map. All existing landmarks, routes and nine stamps remain. Five new stamps bring the total to **14**.

- Third road circuit: x = −310 / 350, z = −295 / 252. Four new connectors join the previous circuit. The minimap consumes the same `MARINA_MAP_ROADS` data as road traversal tests.
- Eastern garden avenue: canopy structures, ribbed conservatory-inspired shells, entrances, planting, bicycle racks and bins.
- Northern forecourt: a modeled observation wheel with paired rims, spokes, glazed capsules and splayed supports.
- Southern harbour promenade: arcaded retail frontages, glazed shop windows, canopy supports, benches and street lighting. Western civic offices have repeated windows and covered arcades.
- Four decorative pedestrian figures stroll along short paths. They are ambient animation, not traffic/collision AI. Repeated static details continue to share instanced batches.
- New destinations: Garden canopy walk, Conservatory avenue, Observation wheel, Harbour promenade and Civic arcade.

These are authored, compressed interpretations. The new district features do not imply exact geographic placement or measured reconstruction. The dedicated plan, `reconstruction/marina-district-browser-plan.json`, now has **40 cached frames from 10 new panorama positions**. All frames were visually reviewed: **30 accepted, 10 limited**, zero rejected/pending. See `reconstruction/marina-bay/references/district-review.md` and the generated gallery for source-specific limitations. No Static API requests were made.

Validation: the seven focused Marina collision/scene tests pass, including car traversal of every road segment and collision-aware reachability of all 14 stamps. The scene currently has **9,829 static instances in 37 batches**, 203 direct scene children and 389 ground colliders. The existing limit of fewer than 60 instanced batches still passes. Offline aerial, garden avenue, wheel and southern promenade renders were visually reviewed; temporary QA files are `/tmp/marina-expansion-{aerial,greenway,wheel,south}.png`. Aerial QA disables distance fog to expose the entire layout and is not the player camera. The diagnostic render reported 305 draw calls / 143,377 triangles with shadows disabled; this is not a production FPS benchmark.

Applied source refinements include wine-purple branching garden steel with planted cores, golden handrails, grey-green conservatory glazing and heavier white ribs, purple garden bollards, vine-covered splayed flyover supports, glass-grid civic canopies, black/white kerbs, double yellow edge lines and drainage gullies. The flyover is overhead scenery, not another driveable elevation; ground routes remain clear underneath.

The batch captured all 40 frames in 130.1 seconds (67,316,134 image bytes), using 10 panorama loads and zero Static requests. All 10 panorama IDs were checked against the existing Marina cache before capture and were new; no exact prior fingerprints were re-queried. One requested eastern position had no official panorama, so selection moved to the Bayfront garden access route; the failed JS selection remains in the ledger. A subsequent offline dry run reports all 40 cached and zero new requests.

The sections below describe the previous expansion milestone and are retained as history.

## Game changes

- The modeled playable bounds grew from 396 × 316 to 556 × 466 game units (2.07× the area). The inner bay and its original five stamps remain; four district stamps bring the total to nine.
- A connected outer driving circuit runs at x = −223 / 238 and z = −218 / 164. Three clear connector roads join the original loop. `MARINA_MAP_ROADS` is the shared map/route description, and `MARINA_BOUNDS` defines movement limits.
- New districts include the Bayfront greenway, a southern garden court, west-side stone terraces, and a northern pavilion garden. Added exterior skyline blocks, cycle-path surfacing, planting beds, palms, lighting, benches, and road markings make the enlarged area playable rather than only distant scenery.
- Repeated geometry (including palm fronds/trunks and planting) is instanced to keep the larger scene economical. Moving waves, the car and collectibles remain independent.

## Accuracy boundary

This remains an authored, compressed low-poly interpretation, not a surveyed replica or automatic reconstruction. Expanded roads connect destinations for play; they are not an assertion that these exact roads exist. The pavilion roof shapes are architectural motifs, not a measured Esplanade model. Saved reference images inform visible materials and streetscape details; dimensions not supported by measurements remain approximate.

## Validation

- Automated tests cover both road loops, every connector, car clearance at all nine stamps, map boundaries, expanded area, landmark proportions and geometry batching.
- The original bay's spawn remains. Its road loop has since lost its west side to Raffles Quay and its east side to the Shoppes (`docs/MARINA-COMBAT.md`).
- A collision-aware breadth-first traversal confirms all nine stamps are reachable from the spawn at car radius, not just clear at their endpoints.
- Separate offline aerial and Bayfront-greenway camera renders were visually reviewed. The greenway has a clear walk/cycle corridor alongside its lamps, palms, benches, road markings and new road. The aerial confirms the old bay and outer circuit remain connected. Diagnostic images: `/tmp/marina-expansion-aerial.png` and `/tmp/marina-expansion-greenway.png` (local-only QA, not portable references). The direct aerial render reported 249 draw calls / 110,805 triangles with shadows disabled; this is not a production FPS benchmark.

## New cached references and applied observations

`reconstruction/marina-expansion-browser-plan.json` captures eight browser screenshots across four new panorama positions. See `reconstruction/marina-bay/references/expansion-review.md` and the `marina-expansion-batch-02-gallery.html` gallery for full review, source positions and camera settings.

- Merlion (July 2018): ivory sculpture, blue tiled plinth, grey paving and low planter edge. Applied as a simplified modeled Merlion fountain on the west shore, plus stone terraces. Sculptural proportions remain approximate.
- Sheares Link / Bayfront (June 2024): black-and-white curb blocks, double yellow road lines, tall palms, dense planting, broad rain-tree canopies and green road signs. Applied to the expanded Bayfront greenway and roadside.
- Southern selection (March 2022) actually landed at an MBFC entrance, not the intended promenade. Accepted only for glass, dark canopy beams and silver cylindrical bollard details; applied to an outer city-block entrance, not used as promenade evidence.
- Esplanade (February 2020): both frames are an indoor exhibition. Rejected for exterior modeling and retained with rejection notes to avoid repeat requests. The new northern pavilions are explicitly authored motifs, not inferred from those indoor images.

Eight captures took 20.962 seconds with four panorama loads and zero Static API calls. A cached rerun reused all eight in 12ms with zero network requests. All frames and source metadata are stored locally with attribution; six are useful exterior references, two are rejected. Static allowance is unchanged.

## Next work

Replace compressed layout choices with a consistent geographic coordinate projection if exact distances become a requirement. Add region-specific traffic/pedestrian behavior only after geometry and route QA; improve curved collision shapes for landmarks if close-up movement becomes a priority.
