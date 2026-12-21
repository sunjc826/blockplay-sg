# Street detail

What stands along a kerbed street and lies in its pavement: traffic lights, street-name plates, zebra beacons,
railings, hydrants, inspection covers and drains. The kerbs, footways and paint under it are
[streets at street level](STREET-LEVEL.md). The owner approved the look from a mockup and the drains from a sheet of
photographs on 2026-12-22.

## How it is made

Every district with kerbed streets gets it, with nothing to do in its scene: `buildStreetGround` leaves the district's
`KerbedStreets` on the scene, and `withStreetFixtures` (in the chain in `regions.ts`) furnishes them.

- `street-fixtures-plan.ts` (data, no three.js) works out where everything goes from the street lines: it finds the
  junctions, stands posts behind the kerb, and keeps off zebras, spawns, arenas' starts, stairs and anything solid.
- `street-fixtures.ts` builds it, merged by material in 128 m squares, and adds the colliders.
- Posts and railings keep out of the places the game needs open (`keptOpen`): spawns, stamps, gateways, sector
  anchors, helicopter pads and vehicle bays, arenas' starts, capture points and the feet of stairs. The merged meshes
  tell flight and cover each post's own box (`flightBounds`), or a square of them reads as one solid block. After a
  change to what stands where, run `node scripts/cast-map-index.mjs`: camps' props move round new posts.
- `street-linkways.ts` lists the covered walkways that have a mesh drain beside them.

Posts are solid and thin. Railings are solid, a metre high and thin enough to vault. Rounds are tested against the real shapes: a
pole, a sign, a lamp or a railing's bar stops one and takes its mark, and a round between two bars goes on. A mark is
cut down to the part it is on (`markLimit`, `recordImpact`'s `widest`). The lights change every 40 seconds for
show only: nothing obeys them. Reduced motion stops the zebras' globes blinking. Lamp posts (`world-night-lights.ts`)
keep off the zebras' dropped kerbs and the drains, and no grass grows through a drain (`userData.bareGround`).

A street's plate shows its `name` (or its id, where that is a real name), shortened as the real ones are: Lor 6 Toa
Payoh, Keong Saik Rd. A road the plan named itself ("River road") or a grid road has none.

## Drains

`drainStyle` gives each street one of these; `STREET_DRAINS` holds the exceptions.

| Style | What shows | Where | Seen in |
| --- | --- | --- | --- |
| `covered` | The footpath is the drain's lid: a steel grating flush in it every 6 m | Towns, main roads, the city | Block 184 bus stop, Kallang, King Albert Park |
| (every road) | Gully gratings in the road at the kerb (`street-ground.ts`) | Everywhere | Chestnut Avenue, Pending |
| `channel` | A concrete channel against the kerb with long gratings | Tuas | Block 7 Industrial Estate |
| `open` | A small open drain along the back of the footpath, lidded every 14 m | Shophouse streets, a few older estate roads | One photograph, place not stated |
| `deep` | A walled drain with a green railing | Bukit Timah Road at the Botanic Gardens | Tuas Road |
| mesh strip | Narrow steel mesh beside a covered walkway | HDB linkways | Ghim Moh Road |
| sump | A raised concrete box with a heavy grating, in a grass verge | Grass verges | One photograph, place not stated |

The photographs are on Wikimedia Commons (categories Covered walkways in Singapore, Bus stops in Singapore). Sizes are
from PUB's Code of Practice on Surface Water Drainage, 7th edition: roadside drains at least 600 mm wide and deep
(4.3.1), common drains 450 mm (4.5.1), gratings on covered drains of 700 x 850 mm every 6 m (9.11.4), railings on open
drains over 1 m deep (9.9). An open drain before the shophouses is a guess: URA's conservation guidelines mention the
roadside drain beside the five-foot way, but no clear photograph was found.

Open drains are drawn, not dug: a flat strip whose shader follows the eye's ray to the drain's wall or floor
(`drainMaterial`). The ground, the colliders and the bots' routes stay as they were, and one walks over it.

## Not yet

Shophouse walls (air-conditioners, downpipes, hung signs), to be placed by hand district by district, Chinatown first;
direction signs on the main roads; bus-stop poles.
