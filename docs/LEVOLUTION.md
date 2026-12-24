# Levolution: design

Status: **the engine and the first event are built** (2026-11-21): stage parts, the
`set`, `crush`, `dust` and `marker` steps, and the Tuas gantry collapse in Team
Deathmatch, Free for All and Hardpoint. Everything else here is still a proposal;
[What is built](#what-is-built) says exactly where the code differs from it.

[Back to README](../README.md) · related: [combat events](COMBAT-EVENTS.md),
[structures](STRUCTURES.md), [arenas](TEAM-ARENAS.md)

A Levolution event changes the map itself partway through a match: a route opens
or closes, cover appears or goes, the ground floods. It differs from a
[combat event](COMBAT-EVENTS.md), which passes over the map and leaves it as it
was. The map after the event must play differently, or it is only an effect.

## What is built

```
stage-parts.ts          parts and their named states; the one function that swaps colliders (pure but for capture)
levolution.ts           steps, archetype registry, bindings, resolve, stage-at-time, snapshot validation (pure)
levolution-catalog.ts   archetypes, registered on import: stack-topple, gantry-collapse, give-way, lockdown, substation, flash-flood, cannonball
stage-props.ts          pieces a scene stands with one line: tree, canopy, shutters, substation, flood
levolution-bindings.ts  which arena runs which archetype on which parts: container-yard
levolution-host.ts      host: triggers, the obstacle list, what changed
levolution-stage.ts     renderer: swaps a part's meshes, drops tagged meshes into place
```

**Adding an event to a map** is three edits and no engine work:

1. In the scene, wrap the piece in `kit.stage('id', { tags }, () => ...)` and author
   its other state beside it with `kit.stageState('id', 'state', () => ...)`, from
   the same position arguments. A mesh tagged with `stageFall` falls into place.
2. Add a line to `LEVOLUTION_BINDINGS` naming the arena, the archetype and the part.
3. Run `levolution.test.ts`. It builds the arena, resolves the binding, and checks
   every combination of settled events: spawns and patrol points clear, every
   spawn connected, every Hardpoint ring clear and reachable by both teams.

**Tuas, container yard: both gantries come down.** The yard moved to the port with the
district's rebuild in December 2026 ([TUAS.md](TUAS.md)); the parts and what they do are
the same. Scaled up on 2026-11-21 after the
owner found the first version (one stack losing its middle) too small to notice.
Two events, `container-yard-west` and `container-yard-east`, both `gantry-collapse`:

- Each rail gantry tips over across an apron, pivoting on one foot and slewing as
  it goes: the west one south, the east one north, so the two halves of the yard
  change the same way turned half a turn and neither team is favoured.
- The leg that swings up through the two stacks beneath takes their middles out.
  All four stacks end with a 6.4 m lane through them, rows stepping down 4, 2 and
  1 high with crates between (a mantle climb to the second tier, 5.4 m), and three
  containers and crates across the apron beyond.
- Where a gantry lies, its two near legs are 21 m chest-high barriers across the
  apron that a player can climb onto, with the end frames as pillars and the far
  legs, beam and trolley hanging overhead.
- Staged over three seconds after the warning: the gantry starts to go (nothing
  of it collides while it is in the air), the stacks burst at 1.5 s and 2.0 s, and
  it lands at 3 s. One bank of five dust clouds per gantry blocks sight for about
  a quarter of a minute (`collapse-dust`, an ordinary combat event the collapse
  starts, so bots, the screen overlay and guests all get it from existing code).
- Both start at 60% of the match, by the clock or by the leader's score towards
  the limit; the east one warns for nine seconds to the west's six, so the yard
  comes down west then east. Either goes early once blasts near it add up to 300.
- Warning: banner with a countdown, alert tone, a ring on the map, bots leave.
  Whoever is under a box or the gantry when it lands is killed, through armour,
  credited to nobody.
- The crane's working hoist is a clock-driven set piece (`district-set-pieces.ts`);
  it is tagged `userData.stagePart` so the stage view hides it with its crane.

**Twelve more maps (2026-11-22).** Each is one line in its scene, from a shared
piece in `stage-props.ts`, and one binding. The pieces are new props stood where
the arena's own layout gives them something to change, not existing scenery.

| Map | Event | Archetype | Piece | Where |
| --- | --- | --- | --- | --- |
| Bukit Timah | A rain tree at the foot of the station yard's west bank falls along it (Old railway station) | `give-way` | `stageTree` | (86, 182), 11 m |
| Bukit Timah | A rain tree on Beauty World's forecourt falls north along the main road's pavement (Beauty World) | `give-way` | `stageTree` | (-41, 49), 11 m |
| Bukit Timah | The steel shelter on the summit comes down (the large arena) | `give-way` | `stageCanopy` | (52, -120), 4.4 × 6 m, 34 m up |
| Sentosa | The steel shade beside the magazine on the upper battery comes down (Fort Siloso) | `give-way` | `stageCanopy` | (-193.9, -118.6), 4 × 5 m, 17 m up |
| Sentosa | The steel shade on the north side of Imbiah's summit comes down (the large arena) | `give-way` | `stageCanopy` | (-48.2, -23.6), 5.2 × 4.4 m, 26 m up |
| Botanic Gardens | The tree on the lawn north of the Cool House comes down across it (Cool House) | `give-way` | `stageTree` | (-146, -190), 12 m |
| Botanic Gardens | The awning in the gallery court comes down (Botany Centre) | `give-way` | `stageCanopy` | (64, 193), 9 × 6 m |
| Botanic Gardens | The shelter on Palm Valley's east lawn comes down (the large arena) | `give-way` | `stageCanopy` | (60, -71), 10 × 6 m, on the hill |
| Tuas | The awning over the lorry yard comes down (Workshops) | `give-way` | `stageCanopy` | (61.5, -66), 8 × 6 m |
| Tuas | The awning at the dry dock's mouth comes down first (the large arena) | `give-way` | `stageCanopy` | (165, 89), 10 × 6 m |
| Tuas | The welders' shelter beyond the ship's bow comes down later (the large arena) | `give-way` | `stageCanopy` | (165, 184.2), 8 × 4 m |
| Upper Thomson | A rain tree on the eating strip's pavement, opposite the shop lane, falls along the pavement (Eating strip) | `give-way` | `stageTree` | (15.2, -52), 11 m |
| Upper Thomson | A tree beside the Peirce Track falls west across it (Windsor Nature Park) | `give-way` | `stageTree` | (-150.5, 14), 11 m |
| Upper Thomson | The event tent on Thomson Plaza's south forecourt comes down (the large arena) | `give-way` | `stageCanopy` | (76, -12), 12 × 6 m |
| Upper Thomson | A rain tree by the plaza's south door falls north towards the planters (the large arena) | `give-way` | `stageTree` | (124, -8), 11 m |
| Jurong Lake | A tree by the pagoda's terrace falls east across the Chinese Garden's main walk (Chinese Garden) | `give-way` | `stageTree` | (-109, -37), 12 m |
| Jurong Lake | The event tent on the Science Centre's forecourt comes down (Science Centre) | `give-way` | `stageCanopy` | (26, 47.5), 8 × 5 m |
| Jurong Lake | The rest shelter beside the butterfly garden comes down (Lakeside Garden) | `give-way` | `stageCanopy` | (-187, -69), 8 × 5 m |
| Jurong Lake | A rain tree on Westgate's forecourt falls east across the plaza's south mouth (the large arena) | `give-way` | `stageTree` | (112, -45), 12 m |
| Jurong Lake | The event tent in the station's plaza comes down (the large arena) | `give-way` | `stageCanopy` | (134, -66), 8 × 5 m |
| Pulau Ubin | The rain tree beside the corner shophouse falls north-west across the jetty road (Village street) | `give-way` | `stageTree` | (7.6, 129), 12 m |
| Pulau Ubin | The shade by the rim road comes down (Quarry works) | `give-way` | `stageCanopy` | (-132, -27.4), 8 × 5 m, on the rim |
| Pulau Ubin | The bicycle shelter at the fork comes down (Chek Jawa) | `give-way` | `stageCanopy` | (160, 51), 8 × 5 m |
| Pulau Ubin | The fruit shed on the orchard path comes down (the large arena) | `give-way` | `stageCanopy` | (26, 13), 8 × 5 m, on the slope |
| Chinatown | Roof over the east food street comes down | `give-way` | `stageCanopy` | (11, 80), 14 × 7 m |
| Chinatown | Rain tree at the mosque's corner falls south across Pagoda Street (Sri Mariamman, and the large arena) | `give-way` | `stageTree` | (118, -27), 13 m |
| Chinatown | The market's shutters come down along the south side of Chinatown Complex (Complex market) | `lockdown` | `stageShutters` | x -155 to -85 at z 9 |
| Woodlands | The shelter on the waterfront's event lawn comes down (Waterfront Park) | `give-way` | `stageCanopy` | (85, -121), 12 × 6 m |
| Woodlands | The awning on Marsiling station's forecourt comes down (Marsiling Mall) | `give-way` | `stageCanopy` | (-94, 32), 8 × 5 m |
| HarbourFront | The inspection canopy inside Keppel wharf's gate comes down (Keppel wharf) | `give-way` | `stageCanopy` | (216, 135), 12 × 5 m |
| HarbourFront | The coach shelter on the cruise centre's forecourt comes down (Cruise Centre) | `give-way` | `stageCanopy` | (-65, 65), 8 × 5 m |
| HarbourFront | The awning beside the taxi stand comes down (the large arena) | `give-way` | `stageCanopy` | (120.5, 56), 4 × 8 m |
| HarbourFront | The event tent in VivoCity's court comes down (the large arena) | `give-way` | `stageCanopy` | (32, 56), 8 × 5 m |
| Woodlands | A rain tree on Causeway Point's forecourt falls west across the plaza's south mouth (the large arena) | `give-way` | `stageTree` | (35, 95.5), 12 m |
| Woodlands | The event tent in the station's plaza comes down (the large arena) | `give-way` | `stageCanopy` | (14, 53), 8 × 5 m |
| Yishun | The awning at the shop row's corner of the hawker square comes down (Chong Pang market) | `give-way` | `stageCanopy` | (-149, -104), 12 × 6 m |
| Yishun | The night market's food tent comes down (Northpoint night market, and the large arena) | `give-way` | `stageCanopy` | (-70, -63), 14 × 6 m |
| Yishun | Rain tree at the corner of Avenue 2 falls west across it (Bus interchange, and the large arena) | `give-way` | `stageTree` | (1.5, -57.5), 13 m |
| Little India | The garland sellers' shelter in the temple's forecourt comes down (Temple court) | `give-way` | `stageCanopy` | (-22, -106), 6 × 10 m |
| Little India | The taxi shelter on Tekka's south apron comes down (Tekka Centre, and the large arena) | `give-way` | `stageCanopy` | (-150, 150), 12 × 6 m |
| Kampong Glam | The awning over the cafe tables on Bali Lane's lawn comes down (Haji Lane and Bali Lane) | `give-way` | `stageCanopy` | (158.5, 24), 7 × 12 m |
| Kampong Glam | The bazaar's dining tent comes down (Ophir field bazaar) | `give-way` | `stageCanopy` | (154, -100), 14 × 12 m |
| Kampong Glam | The awning by Muscat Street's east arch comes down (the large arena) | `give-way` | `stageCanopy` | (36, -31.4), 8 × 5 m |
| Kampong Glam | An old tree by the Istana's gate falls west across the path (Istana grounds) | `give-way` | `stageTree` | (-108, -34), 13 m |
| Kampong Glam | A tree behind the mosque falls west along the court (the large arena) | `give-way` | `stageTree` | (42, 54), 12 m |
| Changi | The taxi queue's shelter on Terminal 2's kerb comes down (Terminal 2) | `give-way` | `stageCanopy` | (26.5, 92), 6 × 5 m |
| Changi | The awning over the village lane's tables comes down (Changi Village) | `give-way` | `stageCanopy` | (-76, -160.6), 8 × 3.6 m |
| Changi | The event tent inside Jewel's north door comes down (the large arena) | `give-way` | `stageCanopy` | (-61, 26), 8 × 5 m |
| Changi | The shelter on the control tower's court comes down (the large arena) | `give-way` | `stageCanopy` | (-90, 146), 8 × 5 m |
| Tampines | Shutters close the west ground concourse | `lockdown` | `stageShutters` | x 6 to 24.5 at z -35 |
| Geylang | Substation fails, lights out (Lorong crossings) | `substation` | `stageSubstation` | (-77, -49.4) |
| Geylang | The bazaar's dining tent comes down (Serai market) | `give-way` | `stageCanopy` | (202, -35.5), 10 × 8 m |
| Geylang | The awning on the pavement in front of the kopitiam comes down (the large arena) | `give-way` | `stageCanopy` | (0, 18.8), 12 × 2.6 m |
| Geylang | An old tree by Joo Chiat Road falls west across the village (Malay village) | `give-way` | `stageTree` | (196, 146), 12 m |
| Geylang | A rain tree by the temple's wall falls north across Geylang Road (the large arena) | `give-way` | `stageTree` | (30, 19.5), 12 m |
| Katong | The awning over the food centre's north way in comes down (Dunman Food Centre) | `give-way` | `stageCanopy` | (-196.5, -25.4), 12 × 3.6 m |
| Katong | The awning on the pavement in front of the laksa corner comes down (the large arena) | `give-way` | `stageCanopy` | (-106, 100.2), 12 × 2.6 m |
| Katong | A rain tree on East Coast Road's south pavement falls north across the road (the large arena) | `give-way` | `stageTree` | (-68, 114.6), 12 m |
| Tampines | The awning over the tables at the market's north-east corner comes down (Round Market) | `give-way` | `stageCanopy` | (-53, -66), 12 × 6 m |
| Bishan | The shelter in front of the shade court comes down (Shelter court) | `give-way` | `stageCanopy` | (-60, -123.4), 12 × 4 m |
| Bishan | The awning on Bishan Place comes down (Junction 8) | `give-way` | `stageCanopy` | (75, 68), 12 × 6 m |
| Bishan | A rain tree on Avenue 1's verge falls south across the park connector at the bend (the large arena) | `give-way` | `stageTree` | (0, -99.6), 13 m |
| Bishan | The shelter on the playground lawn comes down (the large arena) | `give-way` | `stageCanopy` | (31, -27), 12 × 6 m |
| Punggol | The shelter between the lily pond and the playground comes down (Punggol Point) | `give-way` | `stageCanopy` | (54, -160), 8 × 6 m |
| Punggol | The awning on the lawn south of the hawker centre comes down (One Punggol) | `give-way` | `stageCanopy` | (-56, 118), 12 × 5 m |
| Punggol | A rain tree on the north bank falls south across the promenade (the large arena) | `give-way` | `stageTree` | (-8, -96.5), 13 m |
| Punggol | The event tent in Waterway Point's court comes down (the large arena) | `give-way` | `stageCanopy` | (10, -8.5), 10 × 5 m |
| Toa Payoh | The awning over the tables in the market's yard comes down (Lorong 8 market) | `give-way` | `stageCanopy` | (214.5, -153), 6 × 12 m |
| Toa Payoh | A rain tree at the Hub's wall falls east across the mall (Central mall) | `give-way` | `stageTree` | (-125.4, -160.5), 13 m |
| Toa Payoh | A rain tree on Lorong 4's verge falls east across the road (the large arena, which also has the water main) | `give-way` | `stageTree` | (-30.5, -52), 12 m |
| Tampines | The event tent on the town square comes down (Town square, and the large arena) | `give-way` | `stageCanopy` | (111, 79.6), 12 × 6 m |
| Tampines | A rain tree by Tampines Mall's door falls west across the square (the large arena) | `give-way` | `stageTree` | (128, 68.6), 12 m |
| Little India | Substation in the arcade's passage fails, lights out (Campbell Lane and the arcade, and the large arena) | `substation` | `stageSubstation` | (-25, 85.3) |
| Yishun | Substation fails, lights out | `substation` | `stageSubstation` | (0, 24) |

- **Tree.** A fallen trunk is 1.05 m high: a player vaults it, a bot goes round.
  The crown beyond it blocks. Starts at 50% of the match or after 200 blast
  damage at its foot.
- **Canopy.** The overhead cover goes (so air strikes and rain reach); two roof
  panels lie on the ground as crouch cover and two posts stay as stumps.
- **Shutters.** Clock only, at 50%. Whoever is under them takes 40 damage and is
  pushed clear; nobody is killed. The east concourse and the raised court stay open.
- **Substation.** The kiosk burns out and the lamps, signs and windows go out for
  the rest of the match. **It only shows after dark.** By day nothing changes but
  the kiosk, so on the default Singapore clock it matters in evening matches only.
  Blast damage of 150 on the kiosk, or 50% of the match.

Two changes from the list agreed on 2026-11-21: Changi has a canopy instead of a
terminal lockdown (shutters across the east strip would have trapped a team's
spawns), and Jurong Lake and Pulau Ubin have trees instead of a bridge and a tide
(no bridge inside the Jurong arena; a tide needs the `water` step).

**Six floods (2026-11-22).** `stageFlood` in `stage-props.ts`, the `flash-flood`
archetype and a `wade` step. A sheet of water 0.3 m deep rises over level ground
in six seconds and stays; from halfway up, everyone on foot in it, player or bot,
moves at 58% of their speed. Nobody is hurt. Each starts on the clock only.

| Map | Event | Ground that floods |
| --- | --- | --- |
| Orchard | The boulevard floods | the middle strip, x -62 to 38, z -12 to 2 |
| Punggol | The waterway comes over its south bank | the promenade west of Punggol Road and the lawn behind it, x -200 to -132, z -32 to -6 |
| Toa Payoh | A water main bursts | both sides of the playground alike, z -80 to -72 and z -28 to -20 |
| Katong | A water main bursts | Koon Seng Road between the two pastel rows, x -30 to 26, z -60 to -49 |
| Sentosa | The tide comes in | Palawan's promenade and the back of its court, x -26 to 30, z 108 to 126 |

- Every flood is either across both teams' way to each other or the same on both
  sides, so neither is favoured. A test holds that no spawn is in or beside the
  water and that at least 90% of it lies on level ground.
- The slowing is applied where speed is decided: in the client for players
  (`stagePace` on the foot speed) and in the host for bots. The host does not
  police a player's speed, here or anywhere else.
- Shots into the sheet splash and stop, as into any water. It is kept to 0.3 m so
  that someone lying prone in it still shows above the surface.
- The Sentosa tide comes in and stays; it does not go out again, because events
  are one-way within a match.
- Not built: deep water to swim in, the water changing what a boat can reach, and
  a ring or marker for a flood (it warns by banner only).

**The last four maps (2026-11-22).** A rain tree each, so that every
arena has an event; a test holds that. They stand in for the events
the list names, which are still to build:

| Map | Built | Listed, not built |
| --- | --- | --- |
| HarbourFront | The inspection canopy inside Keppel wharf's gate comes down, (216, 135), 12 × 5 m (`stageCanopy`; the rain tree went with the gateway court in the December 2026 rebuild) | quay crane drop |
| Raffles Place | Rain tree falls east across the central spine, (-12, -45) | scaffold fall |
| Queenstown | Rain tree falls east across the market square, (-212, 78); a second, for the town centre arenas, falls east across the ball court's south end, (64.5, -40), lifted onto the court's level; a third, for Strathmore, falls west along the lane in front of the Dawson block, (104, 135) | stalled train on the viaduct |
| Marina Bay | Rain tree falls south across the garden road, (24, 88). The pool event is built in its own arena: see [Cannonball](#marina-bay-cannonball) | Flyer wheel drop |

Queenstown, Raffles Place and Marina Bay are built without the scene kit, so
`createStageKit` in `stage-props.ts` gives the shared pieces what they need from
a hand-built scene. Call it after the scene has merged its repeated meshes.

**Still to do:** the four listed events above; the three maps whose event differs
from the list (Changi lockdown, Jurong bridge, Ubin tide); and the things each
built event leaves out, noted under it.

**Where the build differs from the proposal below:**

- **Steps.** `remove` and `place` are one step, `set`: a part takes a named state
  or none. `move` is a state whose group is tagged `stageTip` and animated by the view;
  a `set` step's `lead` draws a state before it is solid, so a thing is seen falling
  and kills only when it lands. `dust` raises a cloud bank, `light` puts the
  district's lights out and `wade` slows whoever is in flood water. There is no step
  for deep water.
- **After-states are authored, not derived.** The fallen boxes are placed by the
  scene relative to the stack. Nothing chooses the fall direction by rule.
- **Triggers.** `blast` and `clock` only. No `interact`, `streak` or shot-damage
  trigger. A player who sets it off is named in the feed but not credited with
  the kills.
- **No match setting.** It runs in every match on a map that has a binding.
- **No ring on the ground**, only on the map.
- **Navigation.** When colliders change the host builds a fresh lazy navigator
  and bots replan. On Tuas that took about 60 ms in Node including 18 routes,
  for either state. Baked navigation is dropped after a change, which only
  matters once Expedition runs events.
- **Not updated after a change:** the baked sky-visibility and lamp light, roof
  detail, and vehicle collision buffers (arena matches have no vehicles).
- **Starting one by hand.** The debug panel has a Levolution button, but the
  panel is not shown in `/play` matches, so today it is reachable only where
  debug tools are mounted. `scripts/fixtures/levolution.html?area=container-yard&t=8.3&view=south`
  shows any moment of an arena's events (`view=high|south|north|west|east|lane`, no dust); `scripts/levolution-smoke.mjs`
  plays a real Tuas match until the clock starts it.

## Reviewing events in the debug view

Status: **step 1 of the build order is built** (2026-11-21): the timeline strip with
sound, arena dressing, and the ring, landing, dust and collider overlays. The rest
is a proposal. Before this an event could only be judged by playing a match to 60%
or by reading a fixture page on the development Mac. The design puts events on the [level review board](LEVEL-REVIEW.md), which already has
what a review needs: the built district held still under an orbit camera, pins on
real surfaces, drawn routes, areas and sightlines, verdicts, and cloud sync so
nothing depends on this host.

The board's 3D layout builds `region.build()`, and stage parts live in that
scene, so every state of every part is already there to show.

### 1. See it: a stage timeline on the 3D layout

A **Levolution** strip under the 3D layout, shown when the district has stage
parts:

- **Arena and events.** The district's arenas that have bindings, and their
  events as chips (`West gantry`, `East gantry`); select one, several or all.
- **Timeline.** A scrubber from the start of the warning to settled, with a
  tick at every step (`set`, `crush`, `dust`) and the phases labelled. **As
  built** and **Settled** jump to the ends; **Play** runs it at 1x, 0.25x or step
  by step. It drives the same `createStageView` the game uses, so the board
  cannot show something the match would not.
- **Arena dressing.** A toggle draws what a match adds to the district and the
  board does not otherwise build: the arena's bounds, both teams' spawns, patrol
  points, Hardpoint rings, match cover and barricades.
- **Parts.** A list of the district's stage parts and their states, including
  ones no event uses yet. Selecting one frames it and outlines its colliders.

### 2. Judge it: overlays computed from the same data the host uses

Each is a toggle, drawn without a depth test like the board's routes:

| Overlay | Shows | From |
| --- | --- | --- |
| Warning ring | where bots flee and the map ring is drawn | `marker` steps |
| Crush footprint | where standing at that moment kills, per step | colliders each `crush` step adds |
| Colliders | each state's boxes and turned footprints, with top heights | the part's obstacles |
| Walkable change | ground that opened (green) or closed (red) between two moments | `createVerticalMovement` sampled on a 1 m grid inside the arena |
| Climbs | tops a player can reach from the ground by mantles, and the rise of each step | `supportsTop` colliders |
| Dust | the cloud bank and how long it lasts | the `collapse-dust` timeline |
| Sight change | for a chosen standing point, what it could see before and after | the layout metrics' sight disc |

A **Checks** panel runs what `levolution.test.ts` runs, for the selected
combination of settled events, and lists each as pass or fail with the place:
spawns and patrol points clear, every spawn connected, Hardpoint rings clear and
reached by both teams, nothing that falls overlapping scenery or leaving the
arena, the two halves matching where the binding says they should. It also
prints the navigation rebuild time on this device. A failing check drops a pin
where it failed.

### 3. Discuss it: threads that know which moment they are about

A pin on a fallen container means nothing on the map as built. So a level
thread's anchor gains an optional stage:

```ts
anchor.stage?: { arena: string; events: string[]; t: number }   // which events were running, and the second
```

- A pin or drawing placed while the timeline is off **As built** records it.
  Selecting the thread restores the events and the moment, then the saved view.
- Stage threads are hidden when the timeline is somewhere else, with a count
  (`3 comments at Settled`), so the as-built board stays readable.
- The changed-geometry check runs in the thread's own stage.
- Like the rest of the anchor it is part of the immutable header, carried by
  **Copy AI brief** and the cloud CLI.

### 4. Propose it: an event before it exists

The agreed list has two dozen events not yet built. Each goes on the board as a
proposal first, pushed by the AI (the designer does not author proposals), using what the board already draws plus one grouping field:

```ts
thread.proposal?: { kind: 'levolution'; id: string; archetype: string; arena: string }
```

The AI pushes one group per event: an area for what comes down and where it
lands, a route for what opens, a sightline for what is cut, each *proposal*
tone, with the trigger and the reading in the thread text. The board lists
proposed events beside built ones in the strip and shows a group's drawings
together. The designer gives **Agree**, **Disagree** or **Needs rework** on the
group. Nothing is built before Agree. When it is built, the binding's id takes
the proposal's id, the group is marked built, and the same threads carry the
playtest verdict.

### 5. Play it: a match on demand

The debug panel's Levolution button already exists but nothing mounts it in a
match. Add **Play this event** to the strip: it opens a solo match of that
arena inside the debug workspace (`/debug?tool=arena&area=container-yard&mode=team-deathmatch&levolution=container-yard-west`),
where debug tools are mounted, and offers:

- start the event now, or in 10 s so there is time to get into position;
- spawn at a chosen point, taken from a pin on the board;
- restart the match, which puts the map back.

### What it touches

| Piece | Change |
| --- | --- |
| `DistrictReviewViewer.tsx` | the strip, the stage view, overlays; the scene stays still apart from the stage |
| `level-review.ts` | `anchor.stage` and `thread.proposal`, parsed and validated like `space` and `shape` |
| `district-review.ts` | overlay builders; pin attachment in a stage |
| `levolution-review.ts` (new, pure) | the checks, lifted out of `levolution.test.ts` so the test and the board run the same code |
| Worker and `scripts/level-review-cloud.mjs` | carry the two new fields. Deploy the schema before pushing data that uses it |
| `DebugApp.tsx`, debug workspace URL | an arena match by area and mode, with a named event |

### Build order

1. **Built.** Timeline strip with sound, arena dressing and the collider, ring
   and crush overlays (`levolution-review.ts`, `stage-review-audio.ts`, the strip in
   `DistrictReviewViewer.tsx`; `scripts/levolution-review-smoke.mjs`). Not in it yet:
   the parts list, and collider top heights as labels. Dust is drawn as domes, not
   as the game's particles.
2. Lit view: `createDistrictRenderer` extracted and used by the board.
3. `anchor.stage`, so comments can be left on a moment.
4. Checks panel, with the checks moved into a shared module.
5. Walkable change and climbs. Sight change last: it is the most work.
6. Proposals, then the first unbuilt event (the Geylang blackout) put up that way.
7. Play this event.

### Decided (owner, 2026-11-21)

- **Sound is on.** The timeline plays the alert, the thumps and the dust as the
  match would, through the board's existing mute.
- **The board shows the lit game, not a second renderer.** See below.
- **Proposals come from the AI only.** The board needs no tool for drawing an
  event's footprint by hand; the designer reads the group and gives a verdict.

### Lit view

The game has no single renderer to hand the board. Its look is assembled from
modules that each take a scene and a camera, and the walk and drive view
(`RegionGame.tsx`) already assembles most of them over an orbiting camera:

| Module | Gives | In the walk view today |
| --- | --- | --- |
| `world-atmosphere.ts` | sun and sky by hour, weather, haze, clouds, district look | yes |
| `world-occlusion.ts` | ambient occlusion and the water surface pass (refraction, caustics on Ultra) | yes |
| `world-night-lights.ts` | street lamps, lit windows, rooms behind glass, blackout | no, first-person modes only |
| `fps-sun-shadows.ts` | the camera-following sun shadow map | no, first-person modes only |
| post chain and grade | tone mapping and the per-hour grade | assembled inline in `fps-engine.ts` |

So the board gets a **Lit** switch beside Schematic and 3D layout that assembles
the same modules, with the existing World conditions control for hour and
weather. The assembly moves out of `fps-engine.ts` into one function,
`createDistrictRenderer(renderer, scene, camera, region)`, that the engine, the
walk view and the board all call, so the three cannot drift apart. That
extraction is the real work here and is worth doing for its own sake.

What stays out, because it belongs to a player's eye and not to the place: the
lens (flare, dust, rain on glass), the weapon and its lights, scopes, vision
devices, hit effects.

Limits to expect:

- The sun shadow map covers about 130 m round the camera. An orbit camera high
  over a district sees past that, so far shadows fade out as they do in play.
- A whole district lit from above costs more than a street seen from the
  ground. The board uses the saved graphics preset and falls back to 3D layout
  on a software renderer.
- A blackout can be judged here once the `light` step exists; a flood once
  `water` does. Neither step is built yet.

Build order changes: the lit view goes in after step 1 (timeline and
overlays), since the overlays do not need it and the extraction is the larger
job.

## The portability problem

Maps here are still being redrawn. An event written as "at (112, -40) remove this
box, add these six" breaks the first time the crane moves. So an event is split
into three parts, and only the smallest one knows about a map:

| Layer | Knows about | Lives in | Changes when a map is redrawn |
| --- | --- | --- | --- |
| **Stage ops** | collision, rays, navigation, snapshot, rendering | `stage-ops.ts` | never |
| **Archetype** | what happens and in what order ("a crane drops its load") | `levolution-catalog.ts`, one plugin each | never |
| **Binding** | which named parts of which map, and tuning | `levolution-bindings.ts`, per arena id | only if a named part is renamed or removed |

Bindings hold **no coordinates**. They name parts; positions, footprints and
heights are read from the built scene when the match loads.

### Stage parts: what a scene publishes

A scene marks the pieces an event may act on as it builds them:

```ts
kit.stage('gantry-crane', { tags: ['crane', 'overhead'] }, () => { /* build as usual */ });
```

`stage` records the meshes added and the `Obstacle`s pushed inside the callback
into `scene.userData.stageParts`, keeps them out of the shared static batches
(a part has to be hidden or moved alone), and derives its footprint, top and
bounds. The three hand-built districts get the same thing through a standalone
`stagePart(world, id, ...)`. A part costs nothing if no event uses it.

Parts may also be **places** with no geometry of their own: `kit.stageArea('canal',
footprint)` for a flood basin, `kit.stageLine('track', a, b)` for a rail line.

Moving, resizing or restyling a part needs no change to any event. Renaming or
deleting one fails `levolution-bindings.test.ts`, which builds every real arena
and resolves every binding against it (the way `zone-sectors.test.ts` guards
sectors).

### Bindings

```ts
{ arena: 'tuas-container-yard', id: 'crane-drop', archetype: 'overhead-drop',
  parts: { source: 'gantry-crane', load: 'crane-load', landing: 'north-apron' },
  trigger: [{ kind: 'damage', part: 'crane-load', health: 600 }, { kind: 'clock', at: .6 }],
  tune: { warning: 6 } }
```

Anything positional that the archetype needs and the parts do not give is
*derived by rule* (rubble spreads along the longest clear bearing from the
footprint; a flood rises to the lowest kerb of the basin), so it follows the map.
A binding may pin a choice relative to a part (`toward: 'north-apron'`), never in
world coordinates.

## Stage ops

Every archetype is an arrangement of these. Each op has one host resolver, one
collider change, one navigation change and one renderer.

| Op | World change | Plays as |
| --- | --- | --- |
| `remove` | a part's obstacles and meshes go | a wall or stack is gone: new sightline, new route |
| `place` | a prebuilt hidden part (rubble, a fallen span) becomes solid and visible | new cover, a ramp, a blocked lane |
| `move` | a part follows a pure pose to a new rest (gate, shutter, bridge deck, dropped load) | route opens or closes |
| `water` | a basin's water level rises or falls to a height | wading, swimming, drowned low routes, boats usable |
| `light` | lamps and windows in an area go out or come on | dark sector, NVG matters |
| `hazard` | existing combat payloads (`blast`, `cloud`, `marker`) at a part | the dangerous moment of the transition |

After-state geometry (rubble, the fallen span) is authored with the part, in the
same `stage` call, hidden until placed. Nothing is fractured at run time.

## An event is a descriptor and a pure timeline

Same contract as combat events, so it inherits host authority and LAN for free:

```ts
interface LevolutionDescriptor { id: string; binding: string; seed: number; start: number; cause?: string }
interface LevolutionPlugin {
  id: string; warning: number; duration: number;
  parts: Record<string, PartRequirement>;           // what a binding must supply, checked on registration
  timeline(event, resolved: ResolvedParts): StageStep[];  // pure: host and guest compute the same steps
  safe?(resolved, arena): string[];                 // archetype-specific reasons it cannot run on this map
}
```

Lifecycle: `armed → warning → transition → settled`. The snapshot carries the
descriptors and one `stage` bitset of settled events. A guest joining late
applies settled events at once with no animation.

### Triggers

BF4's were mostly player-made, and that is the better half. Each binding lists
one or more:

- `damage`: a part's weak points have pooled health on the host (shoot the load's
  cables, the dam gate). Credits the shooter in the feed and the match score.
- `interact`: E at a console, through the existing action prompt.
- `clock`: fraction of match time, as a fallback so most matches see the event.
- `streak`: a killstreak reward calls it (fits the new streak loadout).

Proposed default: one player trigger plus a `clock` fallback at 60% of the match.

### Rules every transition obeys

1. **Warned.** Nothing becomes solid, lethal or deep before `warning` has run,
   enforced on registration as for combat events. The affected footprint is
   ringed on the ground and the map.
2. **Nobody is entombed.** At commit, actors inside a footprint that becomes
   solid take the op's crush damage and survivors are moved to the nearest free
   standing point. Vehicles likewise.
3. **The map still works afterwards.** Checked by test for every binding, in the
   after-state: every spawn still connects to every other, no spawn or Hardpoint
   station is inside new solids or deep water, each station keeps at least two
   approaches. A binding that fails is not shipped; an archetype may instead
   declare a replacement station.
4. **One way.** Events do not undo within a match. `reset()` restores the map.
5. **At most two per map**, so a map has four states at most to validate.

## What it touches

- **Collision.** `world.obstacles` is already mutated at install and dispose by
  `installTeamArenaCover` and `installStructureLayout`; stage ops do the same
  mid-match, through one function that also bumps a `stageVersion`.
- **Rays.** `scene-graph-version.ts` already makes the gameplay ray index rewalk
  when a mesh is added or removed. `move` needs the moved part's bounds refreshed.
- **Navigation.** The hard part. [STRUCTURES.md](STRUCTURES.md) says layouts are
  static for a world's lifetime and navigators must be rebuilt. Arenas use the
  lazy planner, so the proposal is to build a second lazy navigator for each
  after-state at load and swap at commit, with bots replanning on `stageVersion`.
  Closed routes alone could use `plan`'s existing `extra` obstacles, but opened
  routes and new decks cannot. **Not measured:** the cost of a second navigator
  per state on the larger arenas.
- **Baked navigation** (expedition). A bake's signature covers one geometry.
  Expedition therefore waits for a later step: either a bake per stage state or
  lazy fallback after an event.
- **Baked light.** The sky-visibility field, the lamp light map and roof detail
  are built once. After a transition the field needs re-baking round the
  footprint (it already bakes in bounded 4 ms steps). Until that exists, v1
  events should avoid large changes in roof cover.
- **Snapshot.** Descriptors plus the bitset, validated in `validArenaSnapshot`:
  known binding for this arena, `start` within duration, bitset within range.
- **Bots.** Leave a warned footprint (existing ring-avoidance). A bot role may
  go for a `damage` or `interact` trigger when its side is behind.
- **Minimap.** Reads obstacles and water from the stage state, not the load-time
  copy.

## Modes

| Mode | v1 | Later |
| --- | --- | --- |
| TDM, FFA, Hardpoint (solo and hosted) | yes, host's setting | |
| Expedition | no | needs per-state bakes and state saved across district travel |
| Range, walk/drive | no | debug trigger only |

A match setting `Levolution: off / on` next to the existing match options; a
debug panel entry fires any binding on the current map.

## Candidate events

What to destroy is a tone question as much as a design one
([combat events](COMBAT-EVENTS.md#open-questions) left it open). Proposed line:
**infrastructure, weather and industry only.** No places of worship, no homes, no
named heritage buildings, and no building is brought down. A landmark may be
changed only under the rules in [Landmark events](#landmark-events).

These are candidates from what the scenes are known to contain. None has been
checked against its arena's bounds yet; that is the review-board step.

| Archetype | Ops | Maps it could bind to | What changes |
| --- | --- | --- | --- |
| `overhead-drop` | hazard, move, place | Tuas (gantry crane), HarbourFront (quay crane) | a container stack lands across an apron: long lane cut, new climbable cover |
| `flash-flood` | water, light | Bishan (the river park is built to flood), Orchard (boulevard), Punggol (waterway), Marina (garden edge) | low ground becomes wading or swimming; high routes and decks gain value |
| `stack-topple` | remove, place, hazard | Tuas (container alleys) | a wall of boxes becomes a ramp to the top row and opens an alley |
| `derailment` | hazard, place | Queenstown (viaduct train), Bukit Timah (rail approach), Punggol (LRT) | a stopped train becomes a long piece of cover and a raised walkway |
| `lockdown` | move | Orchard (mall canopies), Tampines (hub concourses), Changi (terminal edge) | shutters close one flank and open a service passage |
| `canopy-fall` | remove, place, hazard | Chinatown (Smith Street roof), Woodlands (shelters), Bishan (shade court) | overhead cover goes (air raids and rain now reach), debris cover below |
| `span-drop` | move, hazard | Sentosa (suspension bridge), Jurong Lake (garden bridge), Marina | a crossing is cut; the other route becomes the choke point |
| `substation` | light | any map, best at night: Geylang, Little India, Yishun | a sector goes dark until the match ends |
| `tide` | water | Sentosa (palm court to beach), Pulau Ubin (jetty), Changi | slower than a flood, timed: the beach approach comes and goes |
| `tree-fall` | place, hazard | Pulau Ubin, Upper Thomson, Jurong Lake, Bukit Timah (in a squall) | a trunk across a lane: vault-height cover, vehicles blocked |

`flash-flood`, `substation` and `tree-fall` can read the shared weather, so a
thunderstorm makes them likelier. That is free given the automatic conditions
are already the same on every peer.

### Landmark events

Two events on Marina Bay's landmarks, agreed with the owner on 2026-11-21 as worth
keeping on the list. A Sands tower collapse was considered and ruled out: it is a
hotel, with a room drawn behind every pane.

Rules for any landmark event:

1. **The cause is an accident, weather or mechanical failure**, never an enemy
   strike on the landmark. No bomb, missile or killstreak triggers one.
2. **Nobody is imagined inside.** The landmark is visibly closed and empty first.
3. **The structure stays standing.** A part fails; the building does not fall.
4. **It changes the fight.** A landmark event that only plays on the skyline is
   not built.

| Archetype | Ops | What happens | What changes |
| --- | --- | --- | --- |
| `pool-burst` | hazard, water | The SkyPark pool's edge fails. A waterfall comes down the tower face for the rest of the match and the ground below floods. | The promenade under Sands becomes wading depth; the waterfall is a moving sight screen; the SkyPark deck loses its water and gains a dry basin to fight in. |
| `wheel-drop` | hazard, move, place | The Flyer goes dark and stops, its capsules empty. The rim comes off the hub and settles on its side into the bay. | The fallen rim is a walkable arc from the shore out over the water, with the capsules as cover along it; the hub and service core stay as an overwatch point. |

Both use `clock` or weather as the trigger (a squall for the wheel, monsoon rain
for the pool), not `damage`, so no player brings a landmark down. `wheel-drop`
has a mild variant with no `move`: the wheel stops dark and one empty capsule
falls.

**Where they can run.** Both landmarks are in the Marina Bay district, so both
events can run in any mode that plays the whole district. Neither is inside the
small Garden pavilions slice that Team Deathmatch, Hardpoint and Free for All use
(x -57 to 58, z 58 to 117; the Sands lifts and SkyPark deck are near x 90 to 151,
z -18, and the Flyer's service core near x 180, z -165). The district is open
for a redesign, and the events are authored relative to the landmark so they
follow it wherever it ends up.

**Not yet in the scene.** The SkyPark is modelled as a planted combat deck
(`sands-skypark`) with no pool, so `pool-burst` needs the pool built first. The
Flyer's rim and capsules are a non-colliding set piece (`district-set-pieces.ts`)
turning on the world clock, while its service core, terminal and gantries are
solid; `wheel-drop` needs the rim as a stage part with an authored fallen state.

### Marina Bay: Cannonball

Status: **built on 2026-12-14**, the day the owner asked for it and agreed the
design below, with the hotel's ground floor ankle-deep and the wave doing 40
damage and a shove. It takes the place of `pool-burst` above: the same waterfall
and flood, with a different cause and with water that slows by how deep it is.
The design is kept as written; [As built](#as-built) says where the build differs
from it. Figures are in gameplay metres.

#### As built

`src/game/marina-cannonball.ts` builds four stage parts in the Marina Bay scene
(`skypark-pool`, `skypark-jumper`, `sands-fall`, `sands-flood`); the `cannonball`
archetype in `levolution-catalog.ts` runs them; the binding `sands-cannonball`
starts it on the clock at half time in a new arena, **Sands forecourt**
(`sands-forecourt`, x 44 to 103, z -61 to 63). See it without playing a match at
`scripts/fixtures/levolution.html?area=sands-forecourt&t=12` (seconds since the
warning began), or on the level review's Levolution strip for Marina Bay.

New in the engine, for any map to use:

- A flood zone carries a `depth`, and a `wade` step slows by it through
  `wadePace`: 85% to the ankle, 58% from 0.25 m, 40% from 0.6 m. The six older
  floods give no depth and are unchanged.
- From 0.4 m the player cannot sprint, slide or lie down; from 0.75 m cannot
  crouch or jump, though the climb out still works. Water only counts for someone
  standing in it: the SkyPark above the hotel's wet floor is dry.
- A `surge` step hurts whoever is on foot in its zones and throws them away from
  a point, as far as there is room.
- `stageAnimate` lets a staged object pose itself by the seconds since its state
  was drawn, so the jumper, the splash and the curtain scrub on the review
  timeline and settle for a late joiner.

Where the build differs from the design:

- **The arena stops at the hotel's garden wall.** The garden side is outside it,
  because bots could not be relied on to find a way round there. The fast dry-ish
  way is the hotel's ground floor.
- **Marina Bay now has two arenas**, the only district that does. The tests that
  held one arena to a district name this one exception.
- **Nobody gets into the pool.** Its rim is solid before and after: no swimming
  in it, no fighting in the emptied trench. The man sitting in it is cover.
- **No deeper surge.** Each band rises straight to its settled depth; nothing is
  ever over the head.
- **The spray hides nothing.** It is drawn where the fall meets the glass and in
  each square, but shots and bots' eyes go through it.
- **No new sounds.** The existing thump plays at the splash and when the water
  reaches each square. No whistle, creak or roar.
- **Bots are slowed but do not avoid the water** when choosing a route.
- **Not drawn:** a foam front leading the flood, the run-off over the quay, the
  rainbow. People on the SkyPark are not pushed or wetted by the splash.
- **Not played by hand.** Tests cover the match rules and the staging, and it was
  looked at as stills from the fixture on a software renderer. Nobody has yet
  waded through it in a match, so the stance limits and how the moving water
  looks in play are unseen.

The arena also showed that bots' sight checks were slow against the Shoppes'
merged meshes, one object of ten thousand triangles. `triangle-raycast.ts` sorts
such a mesh's triangles into a tree and is used on the Shoppes.

**What happens.** A very, very large man in swimming trunks, cap and goggles
climbs the springboard by the SkyPark pool, bounces twice and cannonballs in.
Most of the pool leaves over the infinity edge. It comes down the bay face of
the hotel as a waterfall, bursts on the Shoppes' roofs, pours into the two
squares and floods the ground between the hotel and the bay for the rest of the
match. He is played for a laugh and nobody is hurt by him: he is not a target,
shots pass through him, and afterwards he sits in the empty pool looking pleased.

**Rules it bends.** Landmark rule 2 says nobody is imagined inside. Here one
person is on the roof, by the owner's choice, and he comes to no harm. The
other three hold: it is an accident, the building stands, and the fight changes.

#### What has to exist first

| Piece | Today | Needed |
| --- | --- | --- |
| The pool | (When designed) The SkyPark is a stone deck with planters and benches, no water | A pool down the bay-side rim between the two lift lobbies, about 46 m by 4 m and 1.2 m deep, with the glass rail on that side replaced by an infinity edge. The three benches on that line move to the garden side |
| An arena under it | Events run only in arena matches. The one Marina arena, Garden pavilions, is sixty metres south-west of the towers | A second arena, **Sands forecourt**: the promenade, the shopfront row, the covered street, both squares and the hotel's ground floor, about x 44 to 104, z -44 to 48. One team starts at the museum end, the other under the entrance canopy, so the flood lies the same for both. This is a level change and goes on the review board on its own |
| Depth | A flood is one sheet 0.3 m deep and one pace | Zones that carry a depth; see [Depth](#depth) |

From Garden pavilions the event would only be something on the skyline, so it
is not bound there.

#### Timeline

Seconds from the trigger. The trigger is the clock alone, at half time.

| At | Seen and heard | Rules |
| --- | --- | --- |
| -8 to 0 | A lifeguard's whistle. He climbs the board, a round silhouette on the roofline from anywhere west of the hotel. The board creaks twice. Banner: `CANNONBALL · GET OFF THE LOW GROUND`, with the countdown | Ring on the map over everything that will flood. Bots leave the squares |
| 0 | He jumps, tucked, and hangs for a second and a half | |
| 1.5 | **The splash.** A white crown 25 m high over the roof, a ring of drops thrown wider than the deck, a deep thump that arrives late the further away you stand | Players on the SkyPark are drenched: screen wet, pushed 2 m from the pool, no damage |
| 1.5 to 5 | **The fall.** A curtain of white water 46 m wide goes over the edge and its front runs down 66 m of glass in about three and a half seconds, trailing mist | Nothing on the ground yet |
| 5 | It bursts on the hall roofs in a cloud of spray and comes off them as two cascades, one into each square. Water pushes out through both hotel doors | The squares flood. Whoever is in one takes 40 and is thrown 3 m towards the bay. Nobody is killed, as with the shutters |
| 5 to 13 | **The surge.** A foam front crosses the squares, runs both ways down the covered street, out across the promenade and over the quay into the bay, at about 5 m a second | Each zone floods as the front reaches it, one band deeper than it will settle |
| 13 on | Settled. The curtain thins to a steady fall a third as wide that stays until the match ends; the mist at its foot stays with it | Depths as below, for good |

The pool on the roof is left an empty tiled trench, 1.2 m deep, with the man
sitting in the middle of it as a lump of cover two metres high.

#### Depth

Marina's ground is flat, so the depths are authored, and each change of depth
is put where a wall line makes it believable: water held between the halls is
deep, water that has got out onto the open promenade is not. A foam line is
drawn where one band spills into the next.

| Band | Depth | Where, once settled | Pace | On foot |
| --- | --- | --- | --- | --- |
| Ankle | 0.2 m | The promenade, the hotel's ground floor, the mouth of the entrance canopy | 85% | Everything allowed. Footsteps splash and carry |
| Knee | 0.5 m | The covered street, all three lengths | 58% (today's flood pace) | Wading: no sprint, no slide. Going prone only gets as far as a crouch |
| Waist | 0.9 m | Both squares | 40% | No sprint, no slide, no crouch, no jump. Climbing out onto something still works |
| Over the head | above 1.3 m | The squares for the eight seconds of the surge, and the pool before the event | swimming | The bay's swimming rules, unchanged |

- **The water is cover as well as a cost.** Shots into a sheet already splash
  and stop, so whoever stands waist-deep cannot be hit below the waist. Slow,
  and half hidden.
- **Dry ground gains.** The planters in the street (1.2 m) and the kiosk roofs
  are islands. The garden side of the hotel stays dry and becomes the fast way
  round. The Helix Bridge and the museum gallery look down on people who cannot
  run.
- **The fall is a screen.** The mist where it lands hides each square from the
  other and from the street, as collapse dust does, for as long as it falls.
- **Hardpoint.** No ring goes in a square. Proposed stations: the hotel's
  ground floor, the middle of the street, the promenade.

#### Making it visible

The point of the event is that the whole district sees it.

- **Splash.** One expanding crown mesh and about two hundred drops on arcs,
  white against the sky, three seconds long. It stands above a 66 m building,
  so nothing hides it from the bay, the Esplanade or the gardens.
- **Fall.** A curtain hung off the infinity edge: a strip of quads with a
  streaked texture scrolling down, brighter than the glass behind, its lower
  edge animated so the front is seen descending. Bright by day; after dark it
  takes the hotel's own window light. On a clear morning the mist carries a
  faint rainbow for anyone looking east.
- **Roof burst and cascades.** Spray sprites at the hall roofs, then two
  narrower curtains from roof to square.
- **Surge.** The flood sheets rise as they do now, but each is led by a foam
  strip that travels with the front, and the surface scrolls towards the bay.
- **Run-off.** Small falls over the quay edge into the bay for as long as it
  flows.
- **Sound.** Whistle, creak, thump, a roar that grows as the front comes down,
  and a steady rush near the foot afterwards.
- On the lowest graphics preset the drops and the rainbow go; the curtain, the
  crown and the foam stay, because they are the event.

#### What it asks of the engine

| Piece | Change |
| --- | --- |
| `StageZone` | gains `depth`, and `peak` for the surge |
| `wade` step | pace comes from depth through one function, used by the client and the host. A `stageDepth(x, z, t)` beside `stagePace` lets the client refuse sprint, slide and stances, and pick the footstep |
| Staging | no new step: each zone is a part state set at its own second, as the Tuas stacks are, with a `crush` of 40 on the squares |
| `stage-props.ts` | `stageWaterfall` (curtain, mist, the thinned settled state), `stageSplash`, `stageJumper`, and bands for `stageFlood` |
| Archetype | `cannonball`: roles `jumper`, `pool`, `fall`, `water` |
| Bots | slowed already. New: flooded ground costs more in route planning, by depth, so they take the dry side when it is close |
| Checks | `levolution.test.ts` as it stands, plus: no spawn in or beside water, every station dry or ankle-deep, the flood the same for both teams about the arena's middle |

#### Not decided, not checked

- The arena does not exist, and its sightlines have not been measured.
- Where the water meets the roofs is described, not modelled: the hall roofs
  are humped and the street between them is covered, so how the cascades reach
  the squares needs drawing.
- Whether the hotel's ground floor should flood at all. Dry, it would be the
  one fast route and everyone would use it.
- Cost of the curtain and mist on a phone has not been measured.
- Baked sky light and lamp light are not redone after an event, here as
  elsewhere.
- Vehicles: arena matches have none. If this ever runs district-wide, a car in
  waist-deep water should stall.

## Event list by district

One headline event per district, agreed as the working list on 2026-11-21.
Features come from the scene notes; exact placement on each map is still open.
**Bold** marks the first batch.

| District | Event | Archetype | What changes in the fight |
| --- | --- | --- | --- |
| Marina Bay | **Wheel drop**: the empty Flyer's rim settles into the bay | `wheel-drop` | A walkable arc over the water, capsules as cover |
| Marina Bay | Cannonball: a very large man empties the SkyPark pool down the tower face ([design](#marina-bay-cannonball)) | `cannonball` | Ground under Sands floods ankle to waist deep; a waterfall as a sight screen |
| Tuas | **Stack topple**: a wall of containers falls | `stack-topple` | An alley opens; the fallen boxes are cover and a climb |
| Tuas | Crane drop: the gantry crane drops its load | `overhead-drop` | A long apron lane is cut by new climbable cover |
| HarbourFront | Quay crane drop | `overhead-drop` | The wharf's apron under the gantries is blocked |
| Bishan | **Flash flood**: the river park fills | `flash-flood` | Low lawn becomes wading; the shade court is the dry high ground |
| Orchard | Boulevard flood in monsoon rain | `flash-flood` | The carriageway slows everyone; canopies become the fast routes |
| Punggol | Waterway surge | `flash-flood` | The channel banks drown; crossings become choke points |
| Queenstown | Stalled train: it stops on the viaduct with doors open | `derailment` | A raised walkway and firing line above the estate green |
| Bukit Timah | Tree fall at the foot of the station's yard in a squall | `tree-fall` | Vault-height cover on the way round the yard's west bank |
| Upper Thomson | Tree fall along the eating strip's pavement | `tree-fall` | The pavement opposite the shop lane is cut; the parking and the back lane matter more |
| Pulau Ubin | Tide: the jetty approach floods and drains on a timer | `tide` | The jetty route comes and goes |
| Sentosa | Span drop: the suspension bridge is cut | `span-drop` | One crossing left; the beach approach becomes the flank |
| Jurong Lake | Garden bridge drop | `span-drop` | The garden circuit stops being a loop |
| Changi | Terminal lockdown: shutters close | `lockdown` | One flank shuts and a service passage opens |
| Tampines | Hub lockdown: concourse shutters | `lockdown` | Ground routes close; the galleries become the way through |
| Chinatown | Canopy fall: the Smith Street roof panels come down | `canopy-fall` | Overhead cover goes; debris cover in the lane |
| Woodlands | Shelter collapse in a squall | `canopy-fall` | The lawn's dividing cover is rearranged |
| Raffles Place | Scaffold fall: hoarding comes down in the square | `canopy-fall` | The central spine is blocked; the arcades are the way round |
| Kampong Glam | Awning fall: street awnings come down in a squall | `canopy-fall` | Lane cover changes; nothing heritage is touched |
| Geylang | **Substation blackout** | `substation` | The lorongs go dark for the rest of the match |
| Little India | Substation blackout | `substation` | The arcade's passage stays lit by its shop windows; Campbell Lane and Hastings Road go black |
| Yishun | Substation blackout | `substation` | The courts go dark; the retail wings stay lit |
| Toa Payoh | Water main burst | `flash-flood` | The courtyard floods ankle-deep and a spray screens the centre |
| Katong | Water main burst in the street | `flash-flood` | Koon Seng Road slows; the back lane and the yard gain value |

Weakest entries: Raffles Place (assumes scaffolding we would add), Kampong Glam,
Katong and Toa Payoh, where the obvious features are heritage or homes.

## Build order

1. **Stage parts and ops** with `remove`, `place`, `hazard`; the binding test;
   debug trigger. Pilot: **Tuas `stack-topple`** (pure add and remove of solids,
   the simplest case, on a map made of boxes).
2. **Navigation swap** measured on Tuas, then the after-state validation test.
3. **`water`** with **Bishan `flash-flood`**: reuses Marina's swimming and the
   shared water surface, and exercises a non-box change.
4. **`move`** with **Tuas `overhead-drop`**; triggers `damage` and `clock`;
   snapshot and hosted matches.
5. Remaining maps, one binding at a time, each drawn on the review board first.
6. Expedition, light re-bake, `streak` trigger.

## Open questions

- **Tone:** is the "infrastructure, weather and industry" line right?
- **Trigger default:** player trigger with a clock fallback, or player only?
- **Hardpoint:** may an event move a station, or must events avoid them?
- **Pilot map:** Tuas first, or a map currently being redrawn (it is the better
  test of portability, and the worse first build)?
