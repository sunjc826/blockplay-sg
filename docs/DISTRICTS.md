# Districts

Twenty-four Singapore districts are playable. Every one is an authored, compressed
interpretation built for play — none is a surveyed map, a reconstruction or a
navigation tool. Real place names label stylised counterparts.

| District | Area | Stamps | Provenance |
| --- | --- | ---: | --- |
| Marina Bay | Downtown | 14 | Reviewed Street View and hotel-atrium architectural photographs |
| Raffles Place | City core | 11 | Street View references, reviewed |
| Queenstown | Southwest | 8 | Street View references, reviewed |
| Chinatown | Central | 11 | Reviewed details; layout redrawn from general knowledge of the streets, no reference image |
| Kampong Glam | Rochor | 17 | Reviewed details; layout redrawn from general knowledge of the streets, no reference image ([KAMPONG-GLAM.md](KAMPONG-GLAM.md)) |
| Jurong Lake | West | 26 | Reviewed details on the Chinese Garden's asphalt walk and Jem's street front; layout redrawn from general knowledge of the place, no new reference ([JURONG-LAKE.md](JURONG-LAKE.md)) |
| Changi | East | 26 | Reviewed details on Jewel's glazing and the control tower; layout redrawn from general knowledge of the place, no new reference ([CHANGI.md](CHANGI.md)) |
| Upper Thomson | North-central | 29 | Reviewed details on the shophouses' roofs and awning and Thomson Plaza's south front; layout redrawn from general knowledge of the place, no new reference ([UPPER-THOMSON.md](UPPER-THOMSON.md)) |
| Punggol | North-east | 25 | Reviewed details on the flats' bands and the mall's street front; layout redrawn from general knowledge of the town, no new reference ([PUNGGOL.md](PUNGGOL.md)) |
| HarbourFront | South | 23 | Reviewed detail on VivoCity's waterfront face; layout redrawn from general knowledge of the place, no new reference ([HARBOURFRONT.md](HARBOURFRONT.md)) |
| Sentosa | Island | 11 | Reviewed details; schematic layout |
| Geylang | East-central | 23 | Reviewed details; layout redrawn from general knowledge of the streets, no reference image ([GEYLANG.md](GEYLANG.md)) |
| Tuas | Far west | 13 | Reviewed details on Tuas Link's concrete and louvers and Tuas Avenue 12's trees; layout redrawn from general knowledge of the place, no new reference ([TUAS.md](TUAS.md)) |
| Woodlands | North | 24 | Reviewed detail on Causeway Point's street front; layout redrawn from general knowledge of the place, no new reference ([WOODLANDS.md](WOODLANDS.md)) |
| Tampines | East | 16 | Reviewed details on the Hub; layout redrawn from general knowledge of the town, no new reference ([TAMPINES.md](TAMPINES.md)) |
| Toa Payoh | Central-north | 22 | Reviewed detail on the Town Park's path; layout redrawn from general knowledge of the town, no new reference ([TOA-PAYOH.md](TOA-PAYOH.md)) |
| Bukit Timah | North-west | 24 | Reviewed details on the reserve's entrance canopy and the rail truss; layout redrawn from general knowledge of the place, no new reference ([BUKIT-TIMAH.md](BUKIT-TIMAH.md)) |
| Bishan | Central-north | 20 | Reviewed details on the park pavilion and the station; layout redrawn from general knowledge of the town, no new reference ([BISHAN.md](BISHAN.md)) |
| Orchard Road | Central | 15 | Reviewed details; layout redrawn from general knowledge of the streets, no reference image ([ORCHARD.md](ORCHARD.md)) |
| Yishun | North | 11 | Researched landmarks; schematic geometry, no reviewed photograph claims |
| Little India | Rochor | 13 | Researched landmarks; layout redrawn from general knowledge of the streets, no reviewed photograph claims ([LITTLE-INDIA.md](LITTLE-INDIA.md)) |
| Katong / Joo Chiat | East coast | 23 | Researched landmarks; layout redrawn from general knowledge of the streets, no reference image and no reviewed photograph claims ([KATONG-JOO-CHIAT.md](KATONG-JOO-CHIAT.md)) |
| Pulau Ubin | Northeast island | 13 | Researched landmarks; rebuilt December 2026 from the `kampong-island` plan; authored geometry, no reviewed photograph claims |
| Botanic Gardens | Tanglin | 11 | Positions from the official visitor map and NParks pages; authored heights; no reviewed photograph claims |

## Reference coverage

The original nineteen maps received a September 2026 correction pass. Their
original three scenes reuse reviewed cached imagery; the other sixteen have
bounded previews, acceptance/rejection records and feature corrections. The
[district review](ALL-DISTRICTS-REVIEW.md) records those changes and limits.

[Yishun](YISHUN.md), [Little India](LITTLE-INDIA.md) and [Katong/Joo Chiat](KATONG-JOO-CHIAT.md),
and [Pulau Ubin](PULAU-UBIN.md) were added later with researched landmark selection and schematic geometry.
The [Botanic Gardens](BOTANIC-GARDENS.md) followed from a level plan, on graded ground, with a second pass in December 2026.
These five additions have no accepted photographic-reference features or
reviewed learning cards. Yishun’s exaggerated danger is fictional game tuning.

`scene.userData.referenceFeatures` lists only features actually informed by
accepted references. It does not certify an entire district. Source and image
reviews retain dates and scope: a shop interior cannot establish a mall facade,
and a park path cannot establish an unseen tower. Capture plans and pending
images are not proof of resemblance.

Learning catalogs remain separate: the original three retain their source-linked
guides. Newly reviewed scene details do not automatically create learning cards.
Existing exhausted Static API allowances remain unchanged. Capture orchestration
is cache-first and selects only changed district plans; see [reference capture](REFERENCE-CAPTURE.md).

## What every district has

- Walk and drive controls, collision, stamps and a schematic map.
- An FPS practice range with eight targets, a car and a helicopter.
- An expedition zone: threat rating, loot profile, patrol preset, encounter
  spawns and reversible checkpoints into the district network.
- A local FPS minimap drawn from the same roads and bounds as the region map.

The expedition network is a connected graph, so every district is reachable
from every other. See [world zones](WORLD-ZONES.md).

## Adding a district

A district is a registry entry plus a scene file. Nothing else needs a new
branch: the walk/drive harness, minimaps, selection, tests and the browser
smoke all read the registry.

1. **Scene** — `src/game/<id>-scene.ts` exports `<ID>_SPAWN`, `<ID>_BOUNDS`,
   `<ID>_MAP_ROADS` and `build<Name>Scene()`. Build it with
   `createSceneKit` (`src/game/scene-kit.ts`), which supplies tracked geometry
   and materials, `box`/`cylinder`/`beam`/`blob`, canvas signs, trees, walkers,
   a car, stamp rings, a street grid, and the instanced-batch/dispose pass.
   Marina, Raffles and Queenstown were built before the kit and now build on
   it without `module`, so their authored shapes stay exactly as they were;
   their extra steps (Queenstown's terrain, Marina's compaction) run in
   `finish`'s `beforeBatch` or before it.
   Pass `module: true` so the district is built on the block module
   ([shape language](SHAPE-LANGUAGE.md)): boxes and colliders snap to the
   0.1 m grid with a 0.1 m thickness floor, rhythm uses `STOREY`, `BAY` and
   `SLAB` from `src/game/block-module.ts`, and landmarks go inside
   `kit.freeform(() => ...)`. Run `pnpm audit:shape-language -- <id>` after.
   Pass `look` with a preset name for the gradient sky, soft clouds, height
   haze, baked daytime indirect light, surface wear and colour grade every district shares
   (see "Picking a look" below).
2. **Stamps** — add the collectible list to `src/data/region-stamps.ts`.
3. **Registry** — add the id to `src/game/region-ids.ts` and the descriptor to
   `src/game/regions.ts`: bounds and movement (`createRegionMovement`), spawn,
   stamps, map roads, schematic furniture and the display copy.
4. **Zone** — add the `WORLD_ZONES` entry and a reversible pair of
   `WORLD_GATEWAYS`, an `FPS_DISTRICTS` range and a `ZONE_LOOT_RULES` profile.
5. **Picker** — add the `src/data/locations.ts` entry and a label slot in
   `SingaporeMap.tsx`, marked `central` if it falls inside the enlarged inset
   and `island` otherwise.

### Picking a look

Every district shares one lighting language (`src/game/district-look.ts`):
named presets derived from shared defaults, each changing only what differs
for its kind of place.

| Preset | For | Districts |
| --- | --- | --- |
| `city` | Glass and stone towers (the defaults, as tuned on Marina) | Marina Bay, Raffles Place, Orchard Road |
| `heartland` | HDB estates: slab blocks, painted walls, softer warmer shade | Queenstown, Toa Payoh, Tampines, Bishan, Yishun, Woodlands, Punggol |
| `heritage` | Shophouse streets: warm light, deep five-foot ways, more grime | Chinatown, Kampong Glam, Little India, Katong / Joo Chiat, Geylang |
| `nature` | Forest, reservoir, island: humid air, green-tinted shade | Bukit Timah, Upper Thomson, Jurong Lake, Pulau Ubin, Botanic Gardens |
| `coast` | Sea fronts and the airport by the sea: bright air, sand bounce | Sentosa, HarbourFront, Changi |
| `industrial` | Yards and plants: flatter colour, harder contrast, bigger panels | Tuas |

A kit district passes `look: 'heartland'` (say) to `createSceneKit`; the kit
turns its `background` into the look's `skyTint`, so the gradient sky keeps
the district's own hue rather than the weather's plain blue. Where a preset
clearly does not fit one field, pass `look: districtLook('heartland',
'#ccd8dc', { bounce: .2 })` instead of copying the preset. Scenes built
without the kit set `scene.userData.districtLook` to the same call. Every walk,
drive, FPS, expedition and arena mode builds the district through
`region.build()`, so they all pick the look up; reduced effects drop the
clouds, surface variation and bake, and software renderers keep three's fog.
Graded ground (`groundHeight`) needs nothing extra: the atmosphere hands it
to the exposure field, which measures wall feet from it.

`src/game/regions.test.ts` then holds the new district to the same bar as every
other: spawn, stamps, checkpoints, FPS spawn and vehicles must all be clear at
car width and reachable from the spawn by a collision-aware flood fill; every
displayed road must be drivable end to end; geometry must batch and dispose.

### Two things that will bite

**Footprints versus roads.** Colliders must stay clear of every displayed road
centreline, or the road test fails. A deliberate median is allowed — the test
checks that a lane is drivable, not that the centreline itself is empty, because
Queenstown's viaduct piers stand in its carriageway. A building that spans a
cross street must instead be split, as Changi's terminal was into three halls
before its December 2026 rebuild moved the district off the grid.

**Water and walls are one-way doors.** A lake, a canal or a seawall is a
collider like any other, and a continuous one will quietly cut a district in
two. Jurong's lake is rows of rectangles with a gap exactly where each bridge's
deck lies, so both garden islands can be left two ways
([JURONG-LAKE.md](JURONG-LAKE.md)); Kampong Glam's canal is bridged at
every cross street. Prefer arranging the obstacle around the route you intend.

Cast water as a list of spans rather than one rectangle when a road has to get
through it. Punggol's waterway bends, so its collision is rows of rectangles
that fill its outline (`punggolWaterRows`), with each level deck's rectangle
left out of them: that gap is what makes a bridge a real crossing instead of
scenery ([PUNGGOL.md](PUNGGOL.md)). Upper Thomson's reservoir is one closed outline with
its jetty and its boardwalk's bay cut out the same way ([UPPER-THOMSON.md](UPPER-THOMSON.md)). Anything drawn along the bank — a bund, reeds, a promenade
rail — has to stop at the same gaps, or it re-closes what the water left open.

Water does not have to be a rectangle, or a wall. Bishan's river bends across
the whole district in a valley cut into graded ground (`bishan-ground.ts`):
one sampled grid is both the drawn bank and the height walked on, the water is
a sheet lying in it, and nothing collides, so a walker goes down the bank and
wades. The bed is half a metre down and no deeper: a prone soldier's eyes may
not go below zero. Where a road crosses, the valley closes up to the embankment
([BISHAN.md](BISHAN.md)).

**The grid helper runs every road edge to edge.** `streetGrid` draws each street
across the whole district, so a street that has to stop short — at a quay, a
shore, a rail corridor — cannot come from it. Lay that one by hand and give
`mapRoads` the partial segment; HarbourFront's middle street did this until its
December 2026 rebuild moved the district off the grid. Keeping
the water clear of the grid entirely is simpler where the layout allows it.
