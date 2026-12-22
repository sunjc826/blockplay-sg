# Streets at street level

A district's ground used to be flat everywhere: roads, pavements and lawns were paint on one level. A district at
street level has its carriageways a kerb (0.2 m, `KERB.height`) below the pavements, with kerbs, footways, verges,
road paint and zebra crossings as Singapore's streets have them. Raffles Place was the trial (docs/RAFFLES-PLACE.md,
Stage 6); Orchard was the first district to join on the shared module.

The owner's verdict on the mockup (2026-12-20), which every district follows:

- Kerbs painted black and white on **some** streets, grey on others.
- Planted verges on **some** streets only.
- Zebra crossings with dropped kerbs, tactile tiles, zigzags and bollards: yes.
- Footways: some streets have granite pavers (a texture), some plain concrete.

## The pieces

- `kerbed-streets.ts` (data, no three.js): `createKerbedStreets(streets, crossingPoints)` gives the carriageway
  (`field()`, `carriageway(i)`), the crossings and the ground's height against the pavement (`height`, `-0.2` on the
  carriageway, a ramp at each dropped kerb). Each street has a `StreetFinish`: `kerb` painted or plain, `verge`
  hedge, grass or none, `footway` pavers or concrete, and its widths. `walkCrossings` finds where walks cross streets.
- `street-ground.ts` (three.js): `buildStreetGround(kit, streets, options)` lays the tarmac, the kerb stones and their
  face, the footways, the verge hedges, the road paint (double yellow lines, centre line, zebras, zigzags, tactile
  tiles, gratings, and the district's own `markings`), and a hidden bed under it all. `offRoad(name, geometry)` cuts a
  piece of the district's own flat ground back to the kerb; `finish()` lays the pavers and returns the verge trees and
  the crossing bollards for the scene to place.
- `street-furniture.ts`: `streetKeepClear(region, own)` keeps trees and bollards off spawns, encounter points and
  gateway checkpoints and arrivals.
- `ground-cover.ts`: a low slab whose middle stands on the carriageway is levelled onto the road, not the pavement
  (the scene sets `scene.userData.carriageway`).

## How a district joins

1. In its layout, build its `KerbedStreets` from its roads: the line as the scene draws it, the width kerb to kerb, a
   finish chosen for the street (what the real one is like), and its footway and verge within the pavement the plan
   gives it. List the crossings: where walks and squares meet a street, never inside a junction.
2. Give its bounds `groundHeight: streets.height`, or for a district that is not flat, its own height plus
   `streets.height`.
3. In its scene, call `buildStreetGround` before the rest of the ground. Then:
   - Stop drawing its own tarmac, pavement ribbons, centre lines and zebras (they would float 0.2 m over the road).
   - Anything at the datum that spans a carriageway (a base slab, a lawn, a square, a lane) must stop at the kerb:
     pass it through `offRoad`, or, for a base slab under the whole district, use `pavement` (concrete wall to wall,
     with the greens left out) instead.
   - A box that overhangs a carriageway (a forecourt, a plaza) is trimmed back to the footway.
   - Place `finish().trees` and `.bollards` where they fit and `streetKeepClear` allows, and dispose `finish()`'s undo
     with the world.
4. For a district on a slope, pass `base` (its ground height off the streets): everything is laid on it.
5. Add its entry to `street-level.test.ts`. Run the full suite: things placed on a road at y = 0 (a bus, a cabinet,
   a spawn check) show up there.
6. Render it at eye level before calling it done (SwiftShader; see `scripts/fixtures` and the handoff notes).

Not every road is kerbed: country lanes (Pulau Ubin, park roads) have none, and stay as they are.

A district whose flat ground is boxes (Marina Bay, `marina-street-ground.ts`): its lawn becomes one sheet through
`offRoad`; its low slabs stay boxes, each cut back as rectangles to the footways of the straight streets it reaches, so
the ground cover reads them as before; and a crossing whose footway is narrower than its dropped kerbs reach gets
granite laid over the whole ramp with `addPaving`. What each of its streets got is in docs/MARINA-EXPANSION.md.

## Street grids

Districts laid out on a street grid (scene-kit's `streetGrid`: Tuas and
Sentosa; Jurong Lake, Woodlands, HarbourFront, Changi, Upper Thomson and Bukit Timah were six until their rebuilds moved them onto the heartland route) join through `gridStreets` in `kerbed-streets.ts`: each grid road gets a finish by name
(`ew40`, `ns-130`, `ring-x+`), and can have four lanes, stop short of the edge (`span`, a dead end) or be left out
(`false`, as the beach side of Sentosa is). The scene passes them to `streetGrid` as `kerbed`, and
the grid then lays the street ground and adds its own paint between junctions: centre lines, lane lines, stop lines
and manhole covers. Its `lay` puts down the district's flat ground (the base, lawns, a quay, an apron) cut back to the
kerbs and round the water, and `furnish` plants the verge trees and stands the bollards, clear of what
`grid-street-clearance.ts` keeps clear (spawns, sector anchors, the practice range and its helicopter). Each district's
scene says in a comment what its streets got and why.

What stands along these streets (traffic lights, name plates, zebra beacons, railings, hydrants) and their drains come
by themselves: see [street detail](STREET-DETAIL.md).
