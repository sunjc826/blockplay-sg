# Marina Bay compact ground battlefield

Marina Bay's playable footprint is now **435.6 × 369.6 game metres**, down from
726 × 616: 40% shorter on each axis and **64% less ground area**. This supersedes
the first garden-only concentration pilot. The entire compact district remains
playable, including the bases of the landmark structures. There is no separate
large, empty exploration map outside the battle pocket.

## Layout and combat

Three equal-priority forward objectives use different routes around the bay:
Esplanade crossing to the north, Waterfront garden court to the south, and
Sands garden approach to the east. Civic and Flyer-approach command posts face
across this network. Spawns, reinforcements and deployment choices now use the
whole compact district; three patrol areas replace the single garden area.
The default population remains 32, with 48 and 64 available. Faction numbers,
weapons, movement speed and vehicle dimensions are unchanged.

The bay, SkyPark, ArtScience Museum, Flyer, Supertrees, conservatories, civic
arcades, road circuits, district checkpoint and fourteen collectibles remain.
The authored scenery is uniformly reduced to 60% in all axes to preserve
landmark proportions. For example, the SkyPark deck is now about 110 × 12 m,
at a tower height of 64.8 m. This is an authored gameplay layout, not a new
geographical reconstruction. Landmark interiors, rooftop objectives, lifts,
Flyer firing positions and rooftop helicopter deployment are future work.

Ground-level cover remains sized for normal players: 2.6 m sight-blocking
screens and 1.05 m low walls. The southern pavilions retain standing clearance,
and their narrower footprints have two tested passages around each counter.
Twelve additional screens break up northern, western and eastern approaches.
There are 23 tactical walls in total, four pavilions and two service kiosks.
Existing road centre lines remain driveable, and all collectibles and sector
anchors are reachable. A few anchors were moved away from narrowed margins.

`marina-layout.ts` is the shared coordinate conversion for scene bounds,
collectibles, sectors, checkpoints, practice positions and minimap geometry.
Static scene geometry and collision are compacted before human-scale cover,
stamps, the car and gameplay actors are added. Elevated civic floors and stairs
use matching coordinates; their rails are generated at normal height. Ambient
walkers keep their original body size. Flyer lighting inherits its wheel's
transform, and the other bay-show effects use the same scenery scale.

Facilities retain the opt-in `combatFocus` allocation policy: multiple squads
can contest a front, and captured fronts are held instead of automatically
swarming the opposing staging camp. Other districts retain their existing
layout and allocation. Camps are still ordinary damageable/capturable sites.

## Vehicle participation

Mixed enemy squads now include a dedicated **Heavy MG** role alongside assault,
tank and sniper infantry; the same role is selectable in arena lobbies. These
armored, slow-moving gunners carry MG4s (standard or sustained-fire variants).
Friendly heavy reinforcements use the FN MAG. This changes the roster mix without
adding soldiers to the configured population.

Heavy gunners prioritize visible hostile helicopter hulls within 220 m, including
occupied drivable helicopters, scripted gunships and air transports. They lead
moving aircraft and fire normal travelling rounds with the weapon's own damage,
falloff, magazines and belt reloads. Cover and smoke block identification;
abandoned and friendly aircraft are ignored. Their aim takes time to settle,
and movement orders, objectives, healing and danger avoidance still apply.
Breaking sight or attacking during a belt change gives a pilot an opening.

Operational command posts no longer veto road/air reinforcement transports.
These still share each faction's existing regular roster, require casualties or
recruitment room, obey the 80-second external reserve clock and avoid overlapping
rides. An operational post permits drops toward the sector needing troops;
without one, the existing edge-entry preference remains. Road/air choice still
requires a clear driving corridor/open descent column. This correction applies
to command-and-control districts generally.

The one drivable Humvee recruits existing eligible soldiers, instead of adding
bots. Marina’s motor pool is now on the Flyer approach beside its owning
command post, where those soldiers can reach it. Distant visible enemies no longer prevent boarding: threats within 35 m
still do. A healthy driver with a gunner and ammunition stops to engage visible
enemies within 90 m, without counting that combat stop as being stuck. A lone
crew, a damaged hull, immediate hazards and genuinely stuck movement still cause
unloading. Ammunition remains finite. Explicit orders and player pickups retain
priority. The drivable helicopter still requires a human pilot; autonomous air
transport and raid crews belong to the separate scripted event system. This
change does not implement autonomous helipad sorties or multiple Humvees.

## Exploratory measurements

The original experiment remains in `.cache/marina-combat/`. The compact-layout
comparison is in `.cache/marina-compact/`, with frozen before/after sources and
raw trial data. These are local experiments, not production telemetry APIs or
shipped analytics dependencies.

The probe uses the actual battlefield scene, collision, AI, navigation,
facilities and reinforcement systems. Three seeds run for 180 simulated seconds
at each of 32 and 64 bots, with 0.05-second simulation steps and one-second
population samples. It records living dismounted infantry, positions, accepted
shots and intended targets, original bullet-origin hit distances, quiet periods
and actor-pair episodes split after five seconds without targeted fire. Final
trials additionally sample hull occupancy, ammunition, transports and raiders.

The observer is idle. No active-player tactics or proxy campaign are simulated.
Vehicle weapons, hazards and temporary event crews are excluded from infantry
fire metrics. The live navigation CPU budget means seeded runs are not exactly
reproducible under different machine load. Spatial proximity does not imply
line of sight, a clear walking route or an ongoing fight. Three-minute runs can
expose pacing and distribution problems but cannot establish long-match balance.

### Results of the compact-layout trial

Three seeds per size, compared with local commit `a715c79` (the earlier
large-map/garden-concentration layout), using the final map and motor pool:

| Mean across trials | Previous 32 | Compact 32 | Previous 64 | Compact 64 |
| --- | ---: | ---: | ---: | ---: |
| Walkable ground samples within 60 m of living regular infantry | 11% | 37% | 13% | 54% |
| First targeted infantry shot | 16.2 s | 22.8 s | 1.3 s | 2.7 s |
| Longest infantry firing gap, including opening | 16.2 s | 22.8 s | 15.3 s | 3.9 s |
| Mean intended-target firing distance | 97 m | 97 m | 100 m | 122 m |
| Mean living allied dismounted infantry | 4.9 | 10.8 | 8.6 | 13.7 |

At 32 bots, nearest-front attribution of shot origins is approximately
42% north, 19% south and 38% east: several active approaches rather than one
central choke. At 64, the distribution is less even (52% north, 35% south,
13% east). Attribution is geometric proximity, not a claim about objective
capture or line of sight. The comparison image is `distribution.png` in the
local experiment directory; raw samples retain faction and coordinates.

Every final trial produced both road and air reinforcement transports, with
2–3 arrivals in 180 seconds. The Humvee had a driver and gunner for 66–101
sampled seconds per trial; five of six trials recorded mounted gunfire. This
is evidence of participation, not a guarantee of constant vehicle combat.
The final simulations ran about 3.4–6.3 times real time on this machine.

The smaller map uses substantially more of its playable ground, but the
32-bot opening is slower, and 64-bot engagements are longer-ranged than the
concentrated pilot. Further sightline tuning and active-player playtesting are
still warranted. This pass does not establish perfect pacing or long-term
faction balance.

## Validation

Tests cover actual bullet/sight obstruction, low-cover firing, pavilion passages,
road circuits, collectible reachability, sector anchors and measured cover bands,
minimap/checkpoint alignment, facility placement, practice target sightlines,
landmark transforms, civic traversal, water and animated set pieces. Browser
checks inspect the district at ground level and from above and exercise the real
FPS engine with 32 and 64 soldiers. No paid reference or audio requests are used.


## Dragon boats and the floating campsite

Marina FPS ranges and expeditions have two unarmed four-seat dragon boats,
Red Dragon at the south jetty and Golden Dragon at the north jetty. W/S paddles
or reverses, A/D steers (including at rest), Space brakes, C changes view and V
changes seats. E boards from a jetty or landing and disembarks only at a dry
landing below 0.8 m/s. Touch uses the movement stick and brake control.
Occupied paddler seats improve acceleration; solo steering remains possible.
Maximum forward speed is 5 m/s. Hulls cannot cross quays, decks or each other.
Passengers in the last two seats retain their carried firearms. Open boat
occupants can be hit directly; boats have 300 hull health and no explosive blast.

The centre is now a compact octagonal Merlion islet, about six metres in
radius, replacing the old 24 by 20 metre campsite. Its main dry area is roughly
75% smaller. The existing Merlion model and fountain have moved from the west
promenade onto the islet; its pedestal provides cover, with two low peripheral
barriers. Three landing arms face north, south and east. This is an authored
combat layout, not the Merlion's real-world location or a surveyed Marina island.
All four boat occupants can still disembark to distinct dry positions.

Players can swim in Marina's central bay at up to 1.25 m/s (carry burden can
make them slower), compared with a boat's 5 m/s. There is no swim sprint or
jump, no ADS, no rifle or grenade fire, and no firing while moving. A stationary
player can hip-fire their P30 sidearm with a large accuracy penalty; landed
bullet damage is unchanged. Supplies cannot be used while swimming. Movement
speed, stationary-only sidearm fire and extra shot dispersion are enforced by
the authority as well as the local player. Remote swimmers appear partly
submerged and animate surface strokes. There is no breath or drowning timer.

Gold ladders mark automatic climb-out points at the three islet landings and
both shore jetties. Ordinary quay edges cannot be climbed. Ladder positions and
the Merlion appear on the FPS map. Infantry water blockers remain in place for
cars and dry AI navigation; swimming is player traversal only. There is no
central score objective, extra spawn, bridge, channel or resupply reward. AI
water routes and boat piloting remain unimplemented.

Expedition boats recover at their own jetties after wreck cleanup or distant
abandonment when the berth is clear and players are away. They do not consume
motor-pool supplies or replace an occupied hull. Other districts and vehicle
finish ownership retain their two motor-vehicle choices.

`pnpm test:dragon-boats` runs the dedicated browser fixture with Vite on 5219
and Chrome remote debugging on 9379 (override with `FPS_APP_ORIGIN` and
`FPS_CHROME_ORIGIN`). `pnpm test:swimming` uses the same server/browser ports for swim controls and Merlion views. Unit coverage uses shipped islet collision, a fully
crewed authority crossing and unload, exposed occupants, water confinement,
coasting/braking, clear jetties, camera models and reset behaviour.

## Playable landmarks and AI drivable helicopters

MBS now has two separate service stair towers leading to a covered SkyPark
fighting deck at 66.4 m. The Flyer has a terminal, a service core and fixed
overlooks at 18 m and 33 m (see the next section). Gardens by the Bay has two stair approaches to a connected
7.2 m canopy walk and terraces. Each landmark has a capturable supply site,
bringing Marina to ten facilities while retaining the three ground fronts.
These access structures are authored gameplay additions, not architectural
reconstructions. Flyer capsules are not rideable. Rooftop helicopter spawning
and landing/dismount support are not part of this pass.

`marina-landmarks.ts` holds these walk surfaces, cover and objectives. Infantry
navigation targets the actual elevated floor; supply sites do not create
unsupported rooftop reinforcement spawns. Both SkyPark entrances, both garden
entrances and the Flyer access are tested through the normal movement kernel.

## Ground routes and levels (2026-11-15)

Marina's base ground is flat. `marina-routes.ts` adds the places where a walk
round the bay changes height, all through the shared vertical-places system
(walk surfaces, stairs and solid terraces), so players, bots and vehicles obey
the same geometry:

- **Helix Bridge.** A 110 m footbridge 3.6 m over the bay's northern third,
  from the west quay to the museum side, with two viewing pods. (Straight at
  z = −36 when built; it bows south now, see "Bowed bridge" below.)
  Each landing has a stair north and south along the quay; the shore walk
  continues under the landing. Two piers stand in the water and are part of
  `canPaddle`. It replaces the slab that lay on the north shore.
- **Esplanade steps.** The five skyline towers that stood between the bay and
  the theatres are removed. A paved plaza at the waterfront road rises in two
  tiers (1.2 m, 2.4 m) to a concourse the shells now stand on. Planted blocks
  split each tier into three flights; side and rear stairs leave the concourse.
  The three free-standing cover walls of the old northern crossing are gone.
- **Promenade lawn.** The east half of the south promenade steps up 1.2 m to a
  planted lawn with bay-side steps, a ramp at each end and a wall to the road.
  The west half stays level for the range, spawn and vehicle bays.
- **Flyer terminal.** The bare service stair is now a clad core (closed to the
  north and the road, open to the wheel) with an annex. Boarding platforms at
  3 m wrap the foot of the wheel, joined at both ends, with a grand stair from
  the forecourt, a west stair, an open undercroft with two kiosks, and a roof
  terrace at 9 m. The 18 m and 33 m gantries are unchanged.

Roads stay at grade and clear; `marina-routes.test.ts` walks every route, checks
bot routes over the bridge and up the steps, and checks that roads, spawns,
stamps, range targets and authored ground anchors stay off the raised ground.
The "Esplanade gardens" stamp and three sector anchors moved to ground beside
the terraces. These are authored gameplay levels inspired by the waterfront, not
surveyed ones, and no reference image informed them. Review views:
`scripts/fixtures/marina-layout.html` (`?top=x,z,span` or `?cam=…&at=…`).

`helicopter-autopilot.ts` provides drivable mission selection and normal pilot
controls. Existing squads can choose to stay infantry, transport passengers,
or provide short air support. The normalized weights consider ground soldiers
remaining after the proposed crew leaves, objective pressure, useful gun range
and sight, transport distance, and nearby friendly scripted gunship coverage.
Routes and landing clearance are hard gates. Each squad draws once per
opportunity, with a 30-second decision cooldown and an independent RNG stream.

Only eligible members of that squad receive boarding reservations (within
45 m). The pilot waits at least 3 seconds, departs when reservations resolve,
and waits at most 18 seconds. Dead, reordered, healing, unavailable or stalled
passengers lose their reservation; five seconds without approach progress
counts as stalled. A transport without passengers cancels rather than flying
empty. A support mission may fly with only its pilot. Human pickup behavior
continues to work.

Flights climb above a collision-checked corridor, fly to a validated ground
landing or firing station, then return. Support lasts up to 30 seconds on
station; low hull health, exhausted gun ammunition, a resolved objective,
new orders or the 150-second outbound mission limit trigger return. A blocked
home landing column uses a validated nearby recovery point. Weapons
retain their actual ammunition, line-of-sight and damage rules. No extra bots
are spawned. Scripted gunships, raids and deployment transports retain their
existing controllers. Marina starts with an allied operational helicopter
near the allied staging area so squads can actually use this behavior.

Regression coverage includes full arena transport boarding/delivery/return,
a support sortie firing its gun and returning, pilot loss, weighted choices,
reservation expiry, and flight over solid obstacles using real vehicle physics.

## November 2026 CPU profile

A report of sub-20 FPS at 32 bots on Edge prompted profiling. The reported
laptop has an i9-14900HX and RTX 4060; the user confirmed hardware-accelerated
WebGL and an ANGLE RTX 4060 renderer. These are device details, not an on-device
trace. The measurements below were taken locally in Chrome with native Metal
rendering, using the real FPS scene, AI, collision and navigation.

Infantry movement and navigation repeatedly raycast beneath every vehicle to
decide which hulls block walking. With four Marina vehicles, every moving bot
repeated identical expensive scene-mesh queries each tick. Against `d34e22c`,
ground-height queries accounted for approximately 86% of simulation CPU time
in the 32-bot sample. Infantry now shares a lazy hull snapshot per tick, built
after vehicle motion. It refreshes next tick and on reset, preserving ground,
roof and airborne classification, hull dimensions and navigation height bounds.

| 32 bots, same entry and viewport | Before | Shared hull snapshot |
| --- | ---: | ---: |
| Mean simulation CPU per tick | 19.58 ms | 3.74 ms |
| Ground-height queries per tick | 112.8 | 4.7 |
| Native average FPS | 59.5 | 60.0 |
| Average FPS with artificial 4× CPU throttling | 6.3 | 17.0 |

Each trial warms up for 20 seconds, then records 15 seconds of frame timings;
function timers and the CPU sampling profiler cover approximately 17 seconds
including measurement setup. The observer is kept alive. Native trials use
1280 × 800 at device pixel ratio 1. Both native 32-bot runs reach the display
cap, so the approximately 81% CPU reduction represents headroom rather than
an equivalent FPS multiplier. The artificial throttle exposes CPU sensitivity;
it does not model or predict the user's laptop. Live navigation scheduling
and battle evolution introduce variation between runs.

A fixed 64-bot trial at `approach-28` averaged 60.0 FPS and 7.45 ms per
simulation tick. It has no matched baseline in this experiment and is only
one camera view. These short stationary trials do not establish long-session
performance, all-view rendering cost, or the complete cause of the laptop's
slowdown. Raw traces, function timing receipts, screenshots and the temporary
instrumentation harness are in `.cache/marina-profile/`; instrumentation is
not shipped. Tests cover constant query count across different infantry counts,
reset, and rebuilding at the vehicle's newly moved position within the tick.


### Scene and terrain ray indexing

Shared simulation sight, cover and blast traces now use a scene-level bounds
index before the existing mesh/instance raycasts. `scene-ray-index.ts` maintains
private bounds and refits changed world transforms, geometry attributes and
instance matrices/counts before each query. The existing 250 ms scene-membership
refresh remains; visibility and detachment are checked per query. Candidate
order is retained so equal-distance hits, glass and foliage rules stay the same.
Unknown custom raycasts, recursive mesh roots, skinned/morphed meshes and dynamic
vertex buffers use the original path. Static geometry accelerators explicitly
opt into bounds pruning, and fall back if their source geometry changes.

Terrain rays traverse a hierarchy of the existing exact triangle tiles rather
than visiting every tile. Bounds are padded outward for transformed grazing
rays; detailed tile raycasts still decide hits, near/far clipping, holes and
original face identities. No new simplified collision surface is introduced.

An unprofiled browser comparison of the production implementation, including
its mutation checks, tested 6,847 identical live Queenstown queries and found **10.25% less query CPU with both indexes** (125.37
→ 112.52 microseconds), with zero hit differences. Scene-only was 3.70% lower;
terrain-only was 6.85% lower. Each query ran all four methods in rotating order,
so these are controlled ray-cost measurements under extra validation load, not
standalone frame-time or phone benchmarks. Query timing is test-only code.

The preceding local Queenstown prototype compared 2,880 identical live queries
in balanced order: scene indexing reduced query CPU about 11%, terrain indexing
about 9%, and both about 17%. Two 32-bot rendered sessions stayed near 60 FPS;
these results indicate CPU headroom, not an established FPS gain or mobile-device
measurement. Whole-tick timings vary with battle activity. Production validation
includes 51,750 exact hit comparisons over all 23 districts at three animation
times, 432 old/new terrain edge cases, and regressions for moving bounds, instance
updates, custom rays, hit order, visibility, glass, foliage and terrain holes.


### Merlion sculpture

The central Merlion uses a dedicated procedural sculpture: a carved lion face
with almond-shaped eye recesses, muzzle and mouth, layered mane on all sides,
shallow scalloped fish scales, curled tail fins and blue tiled wave arches.
The fountain starts at the mouth and tapers down to the bay surface. Water in
the decorative jet does not block shots. The existing cover envelope, island,
boat landings and swimming exits are unchanged.

The cached September reference images support the fish scales and plinth;
their cropped head does not establish a detailed facial likeness. The new head
and mane are an authored stylization. No new reference capture was made.
Carvings are merged by material, keeping the whole sculpture to seven meshes
and fewer than 30,000 triangles. `pnpm test:merlion` captures front, side, rear,
three-quarter, islet and swimmer views with the same local ports as the swimming
fixture; output is in `.cache/merlion/`.


## Merlion pressure station

In Marina combat sessions the central Merlion is a shared suppression station.
The Marina Field Range also lets you practise with the station.
On foot, approach the brass wheel on the south side of the plinth and press
**E** or tap **Board Merlion**. Mouse or touch look rotates the statue (players: 4.8 radians/second; bots: 1.6);
hold **Fire** for the aimed water cannon, **Q** for a mist burst, and **E** to
leave. Touch controls also provide mist and exit buttons. The operator's body
stays exposed at the wheel; the camera looks from above the mouth. Local steering
is presented every rendered frame between authority updates, with shared turn
limits and bounded prediction. The camera follows the aim direction so changing
impact distance does not jerk the view; the world-space ring shows the impact. The statue's
existing central movement-cover envelope stays fixed while its sculpture turns.

The cannon reaches up to 65m, stops at rendered scenery, vehicle/transport hulls
and the bay surface, and affects actors intersecting its roughly 1.9m-wide jet.
A direct hit produces an almost opaque water-sheet overlay on players and blocks
bot sight/target acquisition while contact continues. Both recover within 0.24s
of leaving the stream. It deals no health damage and can obscure allies. It has
seven seconds of full-pressure firing, replenishes over 18 seconds while idle,
and needs three seconds of pump recovery after exhaustion. Released, dead,
disconnected or paused operators cannot leave a permanently firing cannon.

Mist consumes 40% of the same pressure reserve and lasts 4.5 seconds in a cone
extending 75m ahead of the mouth, widening to an 18m radius. This reaches the
42–48m distant quays and the diagonal promenade corners when aimed at them. The cone follows the
statue's aim, has a visible rim and drifting mist, and shares a 22-second cooldown.
Anyone inside is affected, including allies; actors behind the statue stay
clear. Authority sight checks use the same cone. Mist does not block
bullets.

A bright ring marks the cannon endpoint, with droplets splashing on contact.
Affected actors show **BLINDED · WATER** or **IN MIST** above their names; blinded
bots lower their weapons, shield their eyes with their off hand, shake their
heads and recoil through the shoulders. Bots in mist intermittently wipe their
brows and turn their heads. These reactions blend with walking/crouching/prone
poses and fade back to the normal grip on recovery; swimming, driving, healing,
rolls and death keep their own poses. The operating HUD counts affected bots and explains
whether their firing is interrupted or sight is obscured. Tags clear as the
host's water condition expires.

The marked cache beside the east side of the plinth has **three shared packs**.
Each pickup applies a 25-health field dressing and adds one current-weapon spare
magazine if a rig pouch is free. It cannot exceed maximum health or rig capacity.
There is an eight-second pickup interval per actor; one pack replenishes every
45 active simulation seconds. Spent stock, recharge and cooldowns persist across
expedition district travel. A new arena match resets the station.

Bots already on the island can navigate to the wheel, claim it when free, rotate
and fire at visible enemies. When mist is ready, they acquire targets up to 75m
from the mouth and wait until the aimed cone covers the target before releasing
it. Targets beyond the 65m cannon range receive mist without wasting cannon
pressure. During their burst bots hold their last visible aim, rather than
tracking enemies hidden by the cloud. They release a post with no usable target. Boat missions now bring nearby squads to the island (see below);
infantry still uses dry walking routes to board and disembark. Host authority
owns occupancy, aiming rate, pressure, supplies and water contact in solo and shared combat sessions; clients submit intent only.

Verification: `pnpm test:merlion:gameplay` uses Vite5219/Chrome9379 and the real FPS
engine for desktop/touch operation, mist, finite supplies and a bot-operated
cannon blinding/releasing the player. Unit and arena tests cover cover clipping,
stock/cooldown bounds, timed recovery, bot aiming and network validation.


## Bot dragon boat missions

Nearby infantry can reserve an available dragon boat, walk to its actual dry
boarding point, gather up to three existing squadmates and paddle to the Merlion
island. This works in expedition and shared Marina combat. Recruitment is local
(within 45m), respects explicit orders, and does not add soldiers to the match.
A player approaching an empty boat gets priority; friendly bots join a player's
boat only after a sustained stop, including gather followers. They cannot take
the empty driver seat while a player remains aboard.

Pilots follow water routes for the entire oriented 9m hull, first clearing narrow
jetties before turning. They brake for turns and docks, reverse into shore berths,
choose another landing when blocked, and replan a stalled route at a bounded rate.
Boarding waits are bounded (3s minimum/8s maximum for reserved crew); no gunner or
ammunition is required. Dragon boats remain unarmed transports.

At a valid island landing the crew disembarks to separate dry points and spends
90s contesting/guarding the Merlion. They can operate its existing cannon/mist
controls. With passengers, the pilot stays aboard and returns the boat to a
clear shore berth for reuse; a lone pilot can land and contest directly. Expired
island duties permit return trips. Loss of a pilot at sea permits a surviving
bot to take over only when no player remains aboard. Failed landings retain the
crew aboard and try another berth; bots never jump into open water or teleport
to the campsite. Normal faction, health, cooldown, boat collision and vehicle
snapshot rules apply.

Verification: 10 new route/authority tests cover both boats' round trips, blocked
berths, dry walking approaches, squad delivery in open/shared modes, actual
pilot casualties and player control priority. `pnpm test:dragon-boats:ai`
(Vite5219/Chrome9379) runs the real FPS engine through boarding, crossing,
disembarkation, an island bot operating the Merlion, and the pilot returning to
shore, with screenshots and actor counts.


## Integrated landmark access

The freestanding MBS switchback towers are replaced by three enterable tower
lobbies with bay-facing/north entrances, reception desks, seating and ceilings.
Two enclosed express lift cores in the outer towers connect directly to the
SkyPark. The playable interiors are these lobbies and the roof access rooms;
intermediate hotel rooms are not modeled. The exterior tower silhouette stays
intact, with openings through the lobby and actual holes through the roof deck.

The lifts run opposite phases of the same automatic shuttle cycle: seven seconds
of boarding at each stop and twelve seconds of travel. Signs and a nearby status
prompt explain boarding; walk inside when the doors open. Multiple players and
bots ride the same car. The host carries passengers vertically while ordinary collision permits walking,
crouching and jumping within the moving car. Landing doors release them at a stop. Closed landing doors block
entry when the car is elsewhere. AI navigation includes explicit lift edges and
walks the real approach and exit; it does not invent stairs or teleport to roofs.
Boarding preserves stance and jump offset. Death, respawn and reset clear carriage.

Two Gardens staircases now spiral around the north and south Supertree trunks,
with purple radial brackets, gold handrails, tangential landings and bridges into
the existing canopy circuit. Angular walk surfaces follow the curved treads;
player and bot movement use the same collision. The Flyer access is unchanged.
All of these are authored gameplay adaptations, not surveyed building interiors.

Validation includes full-width stair/landing clearance, ground-to-objective
navigation, actual rendered support faces, shared lift boarding/return/reset,
AI objective approach/ride/exit, and real FPS-engine player ascent/descent and
spiral traversal. `pnpm test:marina:access` uses Vite on 5224 and Chrome remote
debugging on 9384 (override `FPS_APP_ORIGIN` / `FPS_CHROME_ORIGIN`). The fixture
also has a `?render` review mode. Local receipts are in `.cache/marina-access/`.

Lift structure and stair details use instancing. Small façade seam adjustments
avoid hundreds of unique meshes from coplanar-face partitioning; the final Marina
scene stays within its existing scene-child budget. Verticality diagnostics now
include explicitly authored lift service and collision-checked intermediate
points at curved landings, without counting those points as additional floor area.

### Glass lift exposure and arrival signals

MBS lift cabins, landing doors and shaft glazing now use lightly tinted glass
with solid steel frames. Explicitly marked thin panes pass sight and bullets in
both directions without damage attenuation; there is no persistent shatter state.
Opaque hotel structure, frames, floors and roofs still block shots. Ordinary
transparent materials elsewhere retain their previous ballistic behavior.
Movement guards still contain passengers and close absent-car landings; physical
grenade traces collide with the glazing. Bots can track and fire while riding,
with bot navigation held during travel and grenade throws/healing deferred until stopped.

Both landings show car direction/location, a three-second arrival countdown with
an amber flashing lamp, and green boarding/departure countdowns. Signals describe
the car only, not whether passengers are inside. These are visual cues; no new
audio was generated. Cabin matrices update with animation so authoritative cover
queries follow moving floors/frames between scene-cover cache refreshes.


### Lift movement, roof support and interior finish

Lift support now comes from the actual moving cabin floor/ceiling and wall bodies.
Station endpoint surfaces remain navigation hints only; they do not become ghost
floors when the car is absent. Human inputs include a bounded eye offset relative
to the car, separating walking/stance changes from the lift's own travel. Local
prediction carries feet by the car's vertical delta without overwriting horizontal
movement each frame. Collision data is cached per simulation/render clock.

At departure, a capsule straddling the doorway is moved clear: one already inside
boards, while one outside stays on the landing. Gate depth matches the fixed
panels, so closing a door cannot invalidate support underneath a nearby player.
The SkyPark has one continuous walk surface matching the rendered boat outline,
with true shaft cutouts. Both rounded ends are supported, and planter/bench tops
provide explicit footing when jumped onto. Perimeter glazing follows that outline.

The three lobbies use jointed stone floors, bronze inlays, framed glazing, ceiling
coffers with warm diffusers, fluted reception desks/backdrops, upholstered seating
and planted pots. Lift portals have stone surrounds, bronze trim, recessed sliding
doors and compact arrival displays; cabins add floor inlays, round handrails,
control panels and ceiling light strips. Roof planting now sits in stone basins
alongside slatted benches. Repeated geometry is instanced; lights are emissive
surfaces without additional shadow-casting point lights. No emergency stairs added.

`node scripts/marina-lift-repair-smoke.mjs` exercises real FPS walking/crouching/
jumping during ascent, both roof ends, planter landing/step-off, and descent in
the second lift. Unit checks sweep two full cycles against cabin walls, sample the
full roof, test closing thresholds and verify shared passengers and AI navigation.


### Reference-informed hotel atrium

The generic three low-ceilinged lobbies are superseded by a connected tall atrium,
with repeated ivory galleries, inclined glazing, a glazed roof, hotel wing walls,
substantial piers and overhead bridges. The upper hotel shell begins above this
space. A curved lounge/bar island, tree pots and side reception desks create
interior landmarks while keeping a continuous ground route to both express lifts.
See [reference scope and visual review](evidence/2026-11-02-mbs-atrium.md). This is
a compressed interpretation of published original-design photographs, not an
exact floor plan or verified 2026 refurbishment. No emergency stairs were added.

`pnpm test:marina:atrium` walks the concourse, side entrance and lounge approach,
then exercises cabin movement, the full roof/planter route and return lift.

## West bank (December 2026)

The first stage of the basin plan (docs/LEVEL-PLANS.md, "What has been built").
West of the bay the district is no longer towers on a lawn inside three square
ring roads. It is paved city ground with a river through it.

- **The river** runs from the west edge of the map to the bay, 18 m wide,
  drawn in to 13.6 m where it comes out through the west quay wall. It is water
  like the bay: you cannot walk into it, and a swimmer can go up it as far as
  the first bridge. Boats stay in the bay.
- **Two streets** replace the ring roads on this side. Marina Boulevard leaves
  the south road, swings behind the quay blocks, crosses the river and runs
  along the Padang to the north road. Raffles Quay closes the inner ring from
  the Esplanade corner over Mouth Bridge and round the bay. Both bridges are
  level with the street. The outer ring's north-west half is gone.
- **Blocks.** Three quay blocks with a tower each, the Clifford block, the
  three-block Shenton row across the boulevard, two shophouse rows on Boat
  Quay, City Hall behind the Padang and Marina Centre's west block. The stone
  arcade that stood by the water is now the quay front of the middle block, and
  the glass entrance canopy is at that block's boulevard door.
- **Lanes.** Battery Lane and Change Alley cut through the quay blocks to the
  water; Boat Quay is the walk along the river's north bank.

Where it departs from the drawing, and why:

- The river meets the square north end of the bay's west wall, not a rounded
  corner (see "Bay edge" below for why that end stays square), and Raffles Quay
  joins the old south road at the south-west junction instead of sweeping on
  round.
- The west landing of the Helix Bridge lost its north stair, whose foot would
  have stood in the river mouth. Mouth Bridge makes that connection.
- Both river bridges are flat. The drawing gave Mouth Bridge a raised deck.
- Blocks are rectangles turned to the street, not the drawing's exact outlines,
  and the Clifford block sits a few metres west so the south-west connector
  road stays open.
- North of the Esplanade the boulevard meets the existing north road at the
  connector instead of running on to the Flyer; that part belongs to the next
  stage, as do the Esplanade Mall and the centre tower.

Moved with it: the Civic arcade stamp and its sector anchor (now under the
Shenton row colonnade), one Bay crossing anchor, the west column of combat
anchors, the helicopter pad (to the west end of the south promenade), one
walker, and the west prop strip (now tables along the Boat Quay shophouses).
The three garden walls that stood among the old towers are gone; the quay
blocks do that job.

The promenade between Raffles Quay and the water is 20 to 30 m wide and faces
the whole bay, so it carries two staggered rows of 1.2 m planters. With them
the Skyline frontage sector still measures `broken`; without them it measured
`open`.

## Bay edge (December 2026)

The second stage of the basin plan. The bay is no longer a rectangle.

- **The bowl.** South of the Helix Bridge stairs the water opens into a rounded
  bowl: about 9 m further out on the city side, 4 m on the Sands side and 7 m to
  the south, with the old square corners filled in as quay. The shape is
  `MARINA_BASIN` in `src/game/marina-basin.ts`; water collision, the boat limit
  (`canPaddle`), the rail and the drawing all read it.
- **The promenade** follows the rim: coping, a timber boardwalk, a line of
  setts and a strip of slabs, then one band of palms, benches, lamps and four
  planter seats two to four and a half metres back from the water. Behind that
  band a lane stays clear all the way round. The rail has one opening, at the
  south jetty, which is longer because the quay moved away from it.
- **The practice range** moved with the water. Its stands are spread along the
  quay either side of the spawn (`MARINA_RANGE_TARGETS`); the old row stood
  where the bowl now is. The furniture band is left empty across the range.
- **The Merlion terrace.** The islet's north landing is now a stone quay 8 m by
  12 m, and a stair drops to it from the middle of the Helix Bridge. The islet
  can be reached on foot for the first time; before, it took a boat or a swim.
  Two seat walls on the terrace give cover at the foot of the stair. The swim
  ladder that was on the landing's end is on the terrace's west side, and the
  boats' north berth is alongside it.

Where it departs from the drawing, and why:

- The north end stays square from the Esplanade steps to just south of the
  Helix Bridge. The bridge's abutments and stairs, the river mouth and the north
  jetty all stand on that straight quay. (The bridge was bowed in the next
  stage, "Bowed bridge", below; the quay under it stayed straight.)
- The bowl is shallower on the east than drawn, because the road in front of
  the Shoppes is still there. The east quay keeps its straight row of palms.
- The terrace is level with the islet's deck, not a stepped mound five metres
  high. The Merlion's controls, its water jet and the boat landings are all set
  to that deck height. It grows north towards the bridge, not all round.
- The stair comes off the bridge at the middle of the span, as drawn. It is
  longer than the drawing's because it keeps the district's gentle stair pitch.

What to know when changing it:

- A bot landed on the islet by boat used to be stranded there and so held it.
  It can now walk off over the bridge once its guard time (`BOAT_AI.islandSeconds`)
  is up.
- Water patches are convex footprints cut to the rim. A footprint with a
  repeated corner overlaps nothing (`overlapsObstacleRect` reads the zero-length
  edge as a separating axis); `marinaBasinPieces` drops repeats and
  `marina-basin.test.ts` checks for them.
- The bay's water and bed are single sheets under the whole bowl's box. The
  apron's paving hides what lies outside the rim, so the apron polygon in
  `marina-west-bank.ts` (`land().south`) must keep covering it.

## Bowed bridge (December 2026)

The third stage of the basin plan.

- **The Helix Bridge bows south.** It is straight over the middle of the bay,
  4 m south of its west landing and 8 m south of its east one, and swings north
  to each quay. The east landing moved 4 m north, towards the museum; the west
  landing is where it was. The line is `MARINA_HELIX` and `marinaHelixAt` in
  `src/game/marina-helix.ts`; the deck, the piers, the steel tubes and the rail
  all read it.
- **The deck** is three level floors (the middle and a landing on each quay)
  joined by two swings of six straight lengths each. The lengths overlap a
  little at each joint so there is no gap on the outside of the bend.
- **The rail** is the bridge's own, written out in `marina-routes.ts`, not the
  one a floor gets by default. It follows the line on both sides and opens at
  the four stair heads and the two pods. It stands a third of a metre outside
  the walking width, on an edge beam.
- **The pods** moved in to the straight middle, either side of the stair to the
  Merlion terrace. That stair now ends a couple of metres short of the islet,
  with the terrace to either side of it.
- **The north-east corner of the bay is rounded**, a quarter circle 12 m in
  radius (`MARINA_BASIN.corner`). The wall, the rail (`MARINA_CORNER_RAILS`),
  the water and the boat limit all follow it.

Where it departs from the drawing, and why:

- The bow is shallower than drawn, and it eases into a straight landing at each
  end. The landings carry stairs that run north and south along the quay, and
  the stair to the terrace has to end on the terrace, which fixes how far south
  the middle can go.
- The bridge ends on the quay where it did, 5 m shorter each side than drawn:
  the west quay has not moved.
- Only the north-east corner is rounded. The north-west corner is where the
  river comes in, and the north quay stays straight under the Esplanade steps.
  The west side between the river mouth and the bowl is still a straight wall,
  where the drawing carries the bowl's bulge north: the bridge's west landing,
  Mouth Bridge and the river's last reach all stand against that wall.

What to know when changing it:

- A level length of deck that is not square to the axes is a `PlaceConnection`
  with the same height at both ends. `withVerticalPlaces` gives such a
  connection no rail when its ends touch another level connection, which is
  every length of a swing, so the rail has to be authored.
- Infantry step along one axis at a time. A rail hard against a slanted deck
  edge catches the wide walker that `vertical-place-diagnostics.test.ts` sends
  down each lane; that is why the rail is set back.
- The schematic map still draws the north end of the bay as a rectangle.


## Conservatories (December 2026)

The Flower Dome and the Cloud Forest are leaning glass shells with white arches outside the glass
(`src/game/marina-glasshouses.ts`). The glass is see-through and a garden is modelled inside each, but nobody goes
in: each shell is one solid oval as tall as its glass, plus a closed lobby at its south end. A walker can now pass
the corners that the old box collider filled. The tall side of each shell leans out over its oval by up to a few
metres near the top; nothing collides with that overhang.

## Esplanade shells (December 2026)

The two theatres are long pointed shells (`src/game/marina-esplanade-shells.ts`), about 35 by 25 m and 15 m high
against the 25 by 16 m, 7 m domes they replaced. Each is solid and collides as its own outline. The concourse now
runs back to z -130 (it stopped at -118.2), and the north stair moved with its edge. A slab on four posts roofs the
lane between the shells. The Esplanade sector's first ground anchor moved north of the grown concourse.

Where the build departs from the drawing:

- The shells are about three metres shorter and a metre lower than drawn. As drawn, the concourse would have met
  the boulevard pavement with no room for a stair down.
- The foyer blocks and canopies at the bay end were left out. They stood over the top of the steps.
- The lane ends in a stair, not a level walk to the boulevard: the concourse is 2.4 m up.

Not checked: how much of the Padang and the boulevard the shells now hide from the steps, and whether the walk
round the outside of each shell (two to four metres wide) is comfortable under fire.

## The Shoppes (December 2026)

The Shoppes stands on the east promenade where Bayfront Road ran (`src/game/marina-shoppes.ts`). Three humped
halls stand against the hotel, a lower row of shopfronts faces the water, and a covered street runs between the
two. Two open squares cross it, each on a ground door of the hotel atrium. The halls and the shopfront row are
solid; the street and the squares are where you walk. A kiosk stands in each square and two low planters in each
length of the street. The entrance canopy, its fins and the bollards moved from the old podium's south door to the
south end of the street.

What moved with it: the east side of the inner ring road is gone, so a car rounds the bay on three sides and leaves
by the link to the boulevard. The SkyPark stamp, the bayfront sector's anchor and the east patrol spawn moved to the
south entrance. The three promenade palms moved clear of the squares.

Where the build departs from the drawing:

- The squares are in line with the hotel's doors. The drawing had them 7 to 13 m north of the doors, which was a
  mistake in the drawing. The three halls are now nearly equal in length.
- The squares are 8 m across, not 6, to leave room round the kiosk.
- The street is straight in each length and steps 3 m sideways at each square. The drawing showed a gentle bend
  between straight walls, which would have left a clear line from end to end.
- The Shoppes ends 2 m short of the drawing at the south, to leave a forecourt before the road.
- The halls stop a metre short of the hotel, where the old podium's wall was.
- The dead-end length of road north of the Shoppes, as far as Esplanade Drive, went too. It led nowhere.
- The steps into the bay and the glass pavilion are not built. Both change the water's edge and the boat limit.

The finish (the `shoppes-look` plan, agreed by the owner on 2026-12-13): every wall of glass is a row of shop
windows with a shop drawn behind each one, the engine's designed shop windows as on Orchard Road, between stone
piers and under a sign for each shop. The row on the water has two floors of shops and awnings; the halls have two
or three floors under their roofs. The street has lanterns under the vault, hanging signs, and a seat and a tree at
each planter. Each square has a kiosk with a counter and four café tables. The shops are pictures behind glass, not
rooms: nobody goes in. The tables are the only new things that stop a walker; they are low cover and their parasols
stop nothing. The fins at the south end are now a short row over the mouth of the street, not the height of the wall.
The owner's word on it: it works, though it is not quite like the real Shoppes.

Not checked: nobody has played it. The alley between the halls and the hotel is as narrow as it was. Bots were not watched using the street.

## The museum (December 2026)

The ArtScience Museum is rebuilt (`src/game/marina-museum.ts`). Ten tall fingers stand in a ring in a moat, closed
to the ground, so the museum is cover from every side and nothing is shot through it. Three doors, each over a
bridge, lead into a round hall: one towards the Shoppes street, one towards the Esplanade, one towards the Flyer
forecourt. No door faces another. Rain falls from the roof into a pool in the middle. Two stairs start either side
of the east door and climb to a gallery over the south and west doors. A paved path runs from the east door across
the lawn to the Flyer forecourt.

The fingers are solid for their whole height and the moat and the pool rim are low, so shots pass over those two.
The gallery, the stairs and what guards them are a place in `MARINA_LANDMARK_PLACES`, like the Helix Bridge.

Where the build departs from the drawing:

- The museum stands 2 m east and 2 m south of where it was drawn and is a little smaller. As drawn, its pond ran
  into the tower that stands north-west of it. Moved, it clears the tower and the road, so Bayfront Road was not
  bent into Esplanade Drive: the roads are as they were.
- The gallery is over the south and west doors only, not all the way round. A stair needs the gallery's width, so a
  full ring would have had no headroom over the flights. Both stairs lead to the same gallery, so it is not a dead end.
- The gallery is lower than drawn and so are the doors, so the gallery can pass behind two of them.
- The gallery does not look out between the fingers. Dark glass fills the gaps and stops sight as well as shots.
- The pond is a moat outside the fingers; the drawing had water under them too.
- The lilies and the dark outer struts of the old museum are gone.

Not checked: nobody has played it. Bots were not watched using the hall or the stairs. The inside was looked at in
headless renders by day only.

## The Esplanade Mall (December 2026)

A shopping arcade stands on the lawn between the Esplanade's east stair and Bayfront Road
(`src/game/marina-arcade.ts`). Two blocks of shops stand either side of a passage that is in line with the stair, so
the way off the concourse runs straight through to the road. The ground floor stands back behind columns on both long
sides, which makes a covered walk on each. Upstairs stands back on the west and leaves an open gallery that looks
across to the concourse, with a bridge over the passage. One stair climbs to the gallery inside the passage and
another outside the west walk at the south end. The shops are the engine's designed shop windows on both floors;
nobody goes into them. A grass verge with trees runs between the east walk and the road and a lawn lies at the south
end. The small tower that stood on this ground, west of Bayfront Road, is gone; its twin east of the road stays.

Where the build departs from the drawing (`src/plans/marina-mall.ts`):

- The mall is a metre narrower, to leave room for the verge by the road.
- The second stair is outside the south-west, not across the north end, where it would have shut the east walk.
- The tower across the road is not built and not planned. The museum was rebuilt to do its job.
- The passage is not aimed at anything across the road yet. It comes out on the road and the lawn beyond.

Not checked: nobody has played it, and bots were not watched using the gallery or the stairs.

## Cover on the Helix Bridge (December 2026)

Four low planters stand on the swing of the deck, hard against the rail on alternate sides (`HELIX_COVER` in
`src/game/marina-routes.ts`). Each hides someone crouching and nobody standing, and they are a long run apart. The
owner asked for a little cover and no more: the bridge is the short way across the bay and should cost something to
use.

## Grass (December 2026)

An audit on 2026-12-13, from overhead renders before and after the rework: grass was about half of the ground and is
now about a third. West of the bay it went from nearly two thirds to under a tenth; the west bank is paved from the
quay to the edge of the district, with trees standing in paving. East of the bay it is unchanged, a little over half.
The owner's point is that Singapore keeps grass in built-up places: verges with trees between road and pavement,
lawns in front of blocks. The Esplanade Mall was built with a verge and a lawn for that reason.

Grass went back on the west bank the same day, after the owner agreed the `west-grass` plan on the board
(`MARINA_WEST_LAWNS` and `marinaWestVerges` in `src/game/marina-river.ts`): the street trees on Marina Boulevard and
on the landward side of Raffles Quay stand in a grass verge, a green runs from the river's south bank back to the
Shenton row, a lawn lies behind the row with a strip in each gap between its blocks, and there is a lawn beside the
Boat Quay shophouses. Civic square has a ring of lawn round the setts in the middle; the drawing showed a whole
lawn, but the command post camps on the setts. It is all walked on as before and adds no cover. The share of grass
was not measured again after this.

## The gardens (December 2026)

The gardens east of the boulevard lost their road (`src/game/marina-gardens.ts`). The outer ring's east side is gone
from the Flyer corner down to the link from the boulevard, and so are the straight avenue, its three cross paths,
its hedges, posts and rails. The lawn runs out to the edge of the district. One walk winds from the Flyer forecourt
round the back of the Flower Dome, past the Cloud Forest, along a lake and through the Supertrees to the south. A
second comes over from the Sands garden into the Supertrees, a third runs between the two conservatories, and a
fourth goes round the lake. A boardwalk crosses the lake: it is the short way and has nothing on it to hide behind.
The lake is water that stops a walker. Two shelters with a solid back wall, four hedges and two smaller Supertrees
give the walks cover.

The owner asked on the board for more plants than were drawn, since the real gardens are thick with greenery, and
then that the greenery be as detailed as the Botanic Gardens': the very low-poly sort is legacy. So everything that
grows here is one of the island's species from the plant and palm kits (`plant-models`, `palm-models`), placed by
the scene from `gardenPlants()`. About forty trees stand in groups and along the walks: rain trees, yellow rain
trees and tembusu, with kapur at the far edge, grown to about half their full height. About forty
round beds lie beside the walks and round the lake, each with one kind of plant: heliconia, torch ginger, cycads
with a tree fern, or a clump of sealing-wax palm. Trunks, cycads, tree ferns and palm clumps stop a walker. The
heliconia and torch ginger stop nobody; torch ginger is tall enough to hide a standing figure. One meadow at the
south end is left without trees, wide enough to set a helicopter down. The mall's verge and lawn have yellow rain
trees and each planter in the Shoppes street has a sealing-wax palm, from the same kits. The west bank's
trees were replanted from the same kits the next day: rain trees on Marina Boulevard and by the Padang, yellow
rain trees on Raffles Quay and round Civic square, tembusu along Boat Quay. The species add about forty instanced batches to the district.

Where the build departs from the drawing:

- The lake is about half as wide as drawn and the walk round it is closer in. The district ends at x 232.8, which the
  drawing overran.
- The walk between the conservatories is 3 m further south, clear of the Flower Dome's lobby.
- The garden walk passes east of the Supertrees' raised walkway instead of under it, and the two new Supertrees and
  one hedge moved to suit.
- The lake's shelter stands south of the lake walk, not on the shore.
- The road went from the Flyer corner, not from the flyover: a stub would have led nowhere. The north road now ends
  at its corner. The black and white kerb and yellow lines from the Marina Gardens Drive reference keep to the
  stretch of that road that still stands, south of the gardens. (Since then the roads have come to street level and
  the north road stops at the Flyer's forecourt: [Street level](MARINA-EXPANSION.md#street-level-21-december-2026).)
- The boardwalk is level with the lawn, not raised.

Not checked: nobody has played it, bots were not watched in the gardens, and vehicles were not driven round the
shortened ring.

