# Street props

The [object library](https://blockplaysg.fun/prop-designs) previews thirty-five original,
procedural models at game scale. Drag to orbit, switch lighting, and try the
break/knock-over and reset controls. The gallery is also linked from faction
studies.

| Behavior | Models |
| --- | --- |
| Fixed, solid scenery | Rain-garden planter, estate bench, reflective bollard, utility cabinet, cold-drinks machine, cycle stand, picnic set, kopitiam table, parasol, delivery pallets, bagged supplies, community noticeboard, blue commingled recycling bin, fixed hawker dining set, tray-return rack, mosaic chess set, letterbox bank, hooded park bin |
| Breakable decoration | Slatted produce crate, terracotta plant pot, and the potted snake plant, money plant and bird’s-nest fern |
| Movable decoration | Roadwork cone, kopitiam stool, estate wheelie bin, delivery hand trolley, workshop drum, money plant on a coir pole |

Six catalogue models are gallery-only for now: no furnishing in `SITE_FURNITURE`
uses the planter, bollard, utility cabinet, drinks machine, terracotta pot or
wheelie bin.

[Singapore research](SINGAPORE-PROP-RESEARCH.md) informs both new models and
placement. `street-prop-sites.ts` attaches furniture to named existing features:
hawker dining bays, coffee-shop frontages, sheltered residential bays, exterior
collection points, service edges and path-side rest areas. Counts follow those
uses. The former map-wide random scatter and equal district target are removed;
240 total / 80 reactive objects remain performance ceilings only.

Complete arrangements must fit: a blocked table cannot leave orphan stools.
Roads, water, existing obstacles, stamps, district spawns, training areas,
sector anchors, gateways, stairs and building-entry connections remain protected.
Buildings, roads, landmarks and terrain are unchanged. Sources support furniture
types and their relationships; exact game positions and dimensions are authored.
`streetPropPlacements` records a site's purpose for each object, while
`streetPropSiteAudit` records acceptance and rejection reasons.

Fixed fixtures contribute movement bounds and rendered bullet cover. A fixture
is solid across its whole bounds unless it lists its own solids in
`streetPropColliders`: parasols use a narrow pole and a separate canopy above
head height, the planter is solid only up to its concrete rim, and the chess
and hawker sets are a table plus four seats, so the floor between them stays
open. Planter and pot leaves are foliage (`visualCover`) and never stop rounds.
Bounds come from the true vertices of the original model before batching, so
rendering precision cannot change collision. Every model is built to rest on
y=0; the 2.5 cm a site adds (`groundOffset`) is the only gap to the floor.
The catalogue's width, depth and height are the measured geometry, held by a
unit test; plant sizes remain clearance envelopes. Production navigation is rebaked by the normal build.

Small props are cosmetic: visible infantry and vehicle rounds can fracture or
tip them, using the round segment clipped to its actual collision. They do not
block walking, stop bullets, absorb blasts or become cover. Motion uses bounded
floor gravity, damping and settling. A toppled prop falls about whichever of
its own axes is nearest the push and turns to where its middle is lowest, so a
bin lies on a side and a cone on its base edge and tip, resting on its real
vertices; there is no full rigid-body simulation,
prop-to-prop collision or vehicle pushing. Fragment motion remains within 1.15 m
of the original footprint; whole props move at most 0.8 m along each horizontal
axis. Reactions are local presentation, not network-authoritative state. A world
reset restores the original transforms. Grenades do not trigger these props.

`src/game/street-props.ts` owns the model catalog, shared geometry/material pool
and cosmetic motion. `district-street-props.ts` validates named site arrangements and manages them, while
`fps-engine.ts` supplies the visible round segments. Resources are shared per world and released on disposal. `street-prop-batches.ts`
instances matching material/geometry parts in 256 m spatial cells, including
sleeping reactive models. Only active models upload changed matrices; reset
restores their instances. At most 80 props per district are reactive.
The cover audit uses the FPS candidate filter to exclude cosmetic decoration.

Validation: `pnpm test:props` uses Vite on port 5175 and Chrome remote debugging
on port 9224 (override with `FPS_APP_ORIGIN` / `FPS_CHROME_ORIGIN`). It checks all
models and their reactions, reset, lighting, phone layouts and actual district
renders. `scripts/fixtures/street-props.html?region=chinatown&prop=crate` is a
local world review fixture; `&site=complex-dining-0&focus=first` frames a specific furnishing bay. Unit tests additionally cover every district,
placement exclusions and ballistic-cover isolation.

## Live props

Everything above is scenery on one player's screen. Live props (`src/game/live-props.ts`) belong to the match: the host decides
what happens to them, so everybody sees the same thing and it can hurt. They are gas cylinders, water drums, fire
extinguishers, sacks of rice, flour, cement, turmeric and chilli, fire hydrants, parked cars, drinks machines, durian stalls and roller shutters.

- **Gas**: a hole hisses fire for three seconds and then it goes off; a second hit after a moment sets it off at once. A hit
  on the valve sends it skidding. The blast kills up close, hurts further out, sets people alight, does not hurt the
  shooter's team mates, and is stopped by walls. A drum's water, a swim or the extinguisher's powder puts a burning person out.
- Bots shoot a gas cylinder on purpose when somebody goes out of sight beside it
  ([The gas cylinder](BOT-AI-PLAN.md#the-gas-cylinder)).
- **Drum**: leaks from each hole down to that hole; enough holes, or a blast, and it goes over and rolls.
- **Extinguisher, flour, cement, spice**: a cloud that blocks sight for players and bots alike. **Rice** only spills.
- **Hydrant**: the outlet on the side that was hit breaks off (the other one, if a wall is in the way) and water runs for 22 seconds.
  It carries whoever stands in it along, bots by the host and each player by their own game, hides what is behind it, and
  puts out somebody on fire. Every hydrant the street planner stands on a kerb is one; none are placed by hand.
- **Parked car**: a round, or a blast down the street, sets the alarm off for 18 seconds, and it can be set off again. Bots with
  nothing better to do may go and look, once for each alarm, and nobody's footsteps are heard close to one. The car itself
  is cover and is never used up. A scene parks one with `parkCar` (`parked-cars.ts`) and keeps its own footprint for it.
- **Drinks machine**: three hits, two cans each, then it goes dark. A can gives back 10 health to whoever is hurt and walks over
  it, and hurt bots go for one nearby. `DRINKS_MACHINES` in `live-prop-sites.ts` says where they stand.
- **Durian stall**: any hit, or a blast, and the rack gives way a moment later. Whoever is within about two metres of its front
  loses 35 health, armour or not, but never the last of it; the shooter too, though not their team mates. The counter is cover
  before and after, the rack only stops rounds while it is full. `DURIAN_STALLS` says where they stand. Bots do not yet
  shoot one on purpose.
- **Roller shutter**: whoever stands at one, on either side, can pull it down or lift it again (E, or the button on a touch
  screen), so nobody is locked in. Down, it stops people, rounds, grenades, blasts and sight. It does not come down while
  somebody is under it. Eight holes close together, or a blast against it, wear a hole through it that rounds and sight pass and people do not,
  and a vehicle takes the whole curtain with it. A bot goes round a closed one when the way round is short and otherwise lifts
  it. One that is hurt, reloading or getting away pulls one down behind it now and then, if none of its side is still
  outside. Left down with nobody about for 90 seconds, it goes up. `SHUTTERS` says where they are: all in doorways that were already there, in
  Chinatown, Tuas and the village on Pulau Ubin (`live-prop-shutter.ts` draws them).
- They stop rounds and stand in the way. A spent one comes back after 90 seconds, once nobody is within 18 metres.

`live-prop-sites.ts` says where they stand, `live-prop-sites.test.ts` checks each is on the ground, reachable and clear of the
spawns, and `scripts/fixtures/live-prop-places.html?region=chinatown` pictures every one in its place (`&kind=vending` for one kind). Look at that page
after moving any: the test cannot tell a stall from a parked bus. `scripts/fixtures/live-props.html` shows every state.
At the range they work with **Passive bots** (Briefing & settings), which has a match host. With the range's dummies there is no
host and they are scenery, until the range itself moves onto the match host.

What the models rest on: the cylinder follows photographs of Esso cylinders in Singapore, without the brand, its size taken
from similar ones elsewhere; the drum a product photograph from outside Singapore; the extinguisher a photograph of one on a
wall in Indonesia; the rice sack a photograph of a Songhe gunny. The flour and cement sacks and the sign are inferred.
The hydrant follows two photographs of Singapore ones; the drinks machine one close photograph taken in Singapore, its
lower half a more distant one; the durian stall a photograph of one in Singapore; the cars are street photographs simplified, of no make; the
roller shutter is from general knowledge, no good photograph having been found. How each looks once it has been hit is
invented. The car alarms are made in code (`car-alarm-audio.ts`), three kinds.
The owner finds them small beside the world round them:
[left for later](LEVEL-DESIGN.md#for-later-sizing-the-world-and-its-props-together).

## Species-specific vegetation

The library includes ten plant variants covering seven Singapore species.
[Vegetation research and placement](SINGAPORE-VEGETATION.md) records native status,
visual references, inferred habitats and accepted-site rules. Ground ferns and
new foliage are non-solid; tree wood and concrete troughs are fixed.

## The damage bill

After a match the end screen lists what was broken and what it would cost (`src/game/damage-bill.ts`, drawn by `PostMatch.tsx`).
It is only for show. The dearest five are named and the rest are added up in one line.

Most arenas have nothing in them that falls over, so it also counts holes in walls and woodwork, dents, panes of glass, bolted-down
furniture that was hit (once each) and the map's own events. Hits on people and on the ground are left out. Live props and map
events come from the host; everything else is what this screen saw, so two players' totals can differ a little, and somebody who
joins late has a shorter bill. A new prop that falls over, a new live prop or a new kind of map event needs a price there;
`damage-bill.test.ts` fails without one.
