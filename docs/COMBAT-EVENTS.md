# Combat events: design

Expedition facility rules now govern normal infantry waves and fleet replacements: operational command posts, garages and helipads are required, with shared supply costs and local deployment safety. Off-map combat support remains available. See [facilities](FACILITIES.md) for these overrides to the original reinforcement and replacement behavior described below.

Status: **steps 1, 3 and 4 are built**, for the open world (expedition) and
the solo arena: the core, the shared blast resolver, the director, and thirteen
events. They are **stationary and moving artillery**, **troop transports** (truck and helicopter),
**air raid**, **helicopter raid**, **mortar fire**, **loitering drone**,
**rooftop sniper**, **supply drop**, **smoke screen**, **tear gas** and
**blackout**. Still proposals: the range adapter, a World conditions setting,
and LAN. Attack raids use their guns; troop insertion belongs to transport helicopters. Reinforcement transports now have damageable hulls and real drivers; downed raiders pay bounties. Each section below says which it is.

[Back to README](../README.md)

Combat events are scripted, telegraphed hazards that happen *to* a match rather
than being fought by it: an air raid, a helicopter raid, an artillery barrage,
mortars, a drone, a sniper, gas, and one that helps, a supply drop. They are not the same thing
as [world events](WORLD-EVENTS.md), which are weather and celebrations and never
touch damage. The name `combat-events` keeps the two apart.

## What the framework has to respect

The design is shaped by four things the codebase already does:

1. **The host owns damage.** `arena-rules.ts` is the only place an arena actor,
   bot or vehicle loses health, and LAN guests only render snapshots. An event
   that hurts anyone has to run inside that simulation, on the host, and reach
   guests as validated snapshot data (`validArenaSnapshot`).
2. **There are two damage paths.** The range (`fps-engine` with no `arena`) is
   local: `hurtPlayer`, `damageTarget`, `vehicles.damage`. The solo arena, LAN
   arena and expedition (a solo session under the hood) all go through
   `createArena`. Events need one pure core and two thin adapters.
3. **Extensions are registries of statically imported plugins.** Arena roles
   (`registerArenaRole`) validate stats on registration and freeze the plugin.
   Events should look the same, so a fourth event is a new file, not an engine
   change.
4. **Effects are pooled, bounded and never stop a ray.** Everything world-space
   carries `userData.fpsEffect`, has a fixed pool, and is trimmed by reduced
   effects. Event visuals follow the same rules; the one exception is a raid
   helicopter, which is meant to be shot.

## Shape

```
combat-events.ts        types, registry, seeded PRNG, payloads, transport poses (pure)
combat-event-catalog.ts every shipped event, registered on import (pure)
combat-director.ts      when a strike starts and where; where a transport drops (pure, seeded)
combat-blast.ts         blast falloff + stance, shared with vehicle wrecks (pure)
combat-event-visuals.ts shells, fire, smoke, craters, rings, truck, helicopter, ropes (three.js, pooled)
combat-event-audio.ts   whistle, boom, alert, engine/rotor (WebAudio, synthesised)
```

All six exist. The two crew roles an event can field (`mortar-crew`,
`overwatch`) are registered in `arena-roles.ts` as `eventOnly`, so they are
never a squad choice or a balance opponent. Either side can field them: an
event belongs to the side opposing whoever is nearest its target, so a mortar
dropped on a player is the mercenaries' and one dropped on a mercenary patrol
is the forces' fire support (`descriptor.faction`, absent for mercenaries).
The crew wears that side's uniform and fights only the other side.

Integration touches `arena-rules.ts` (host step + snapshot), `arena-runtime.ts`
(snapshot validation, visuals), `fps-engine.ts` (range adapter, HUD, shake,
radio), `FpsMinimap.tsx` (danger zones), `world-zones.ts` (per-district event
tables) and `EnvironmentControls.tsx` (frequency setting).

### 1. An event is a descriptor plus a pure timeline

The key decision. A running event is a small, serialisable **descriptor**:

```ts
interface CombatEventDescriptor {
  id: string;            // unique per match
  kind: string;          // registry id: 'artillery', 'air-raid', ...
  seed: number;          // drives every random choice in the timeline
  start: number;         // simulation `elapsed` when the warning began
  target: { x: number; z: number };
  heading: number;       // approach bearing for flyers / barrage axis
  intensity: number;     // 0.5–2, from the director
}
```

and the plugin turns it into a **timeline** with a pure function:

```ts
interface CombatEventPlugin {
  id: string; name: string; description: string;
  /** Seconds of warning before the first payload may land. Enforced, not advisory. */
  warning: number;
  /** Hard ceiling on the event's length, used for validation and cleanup. */
  duration: number;
  /** Radio/HUD copy for the warning phase. */
  announce: { radio: CombatRadioEvent; banner: string };
  /** Pure: same descriptor in, same payloads out, on host and guest alike. */
  timeline(event: Readonly<CombatEventDescriptor>, world: Readonly<CombatWorld>): CombatPayload[];
  /** Optional live behaviour for events whose actors can be shot (raids). */
  raider?: RaiderSpec;
}
```

Because the timeline is a function of the descriptor, the host sends guests
only the descriptor — a few numbers per event — and both sides compute the same
shells, bombs and flight paths. Guests render what the host will resolve,
without a stream of per-shell messages. Snapshot growth is bounded by the event
cap (see budgets), and `validArenaSnapshot` checks each descriptor the way it
checks actors: registered `kind`, finite numbers, target inside bounds, `start`
within `duration` of `elapsed`.

`CombatWorld` is what a timeline may read: bounds, obstacles, the sector list
from `zone-sectors`, and the flight ceiling derived from `flightObstacles`. It
never sees actors, so a guest with a stale actor list still computes the same
timeline.

### 2. Payloads are a small vocabulary

Every event is built from a handful of primitives, each with a fixed time:

| Payload | Fields | Resolved by host as | Rendered as |
| --- | --- | --- | --- |
| `transport` *(built)* | entry, drop, exit, enter/arrive/depart/leave times, cruise/hover heights, `land` or `air` | nothing | truck or helicopter posed by `transportPose`, engine/rotor sound, ropes and downwash |
| `insert` *(built)* | slot, point, time | brings back the bot booked into that slot | a trooper sliding down the rope just before |
| `flyer` *(built)* | straight line `from`→`to`, height, enter/leave, model `jet` or `cargo` | nothing | jet or cargo plane posed by `flyerPose`, jet roar |
| `munition` *(built)* | impact point, landing time, flight time, descent direction, `blast` or spotting `smoke`, `kind` (shell, mortar, bomb, canister), optional `launch` point | a blast where its path first meets the rendered world | shell streak or a falling bomb, whistle 1.2 s before impact, a thump at `launch` |
| `blast` *(built, inside munitions)* | radius, damage, minScale, vehicleScale, stance, `overhead` | `resolveBlast` (below); `overhead` leaves 20% to a body with a roof over it | flash, debris, dust, crater decal, shake, boom |
| `orbit` *(built)* | entry, center, radius, exit, enter/arrive/leave/gone | the raid helicopter's position, from `orbitPose`; its health and gunner are live | the dark helicopter, rotor sound |
| `crate` *(built)* | point, release/land/until, drop height | contested: a player who reaches it opens it, patrols that hold it 5 s carry it off | crate under a canopy, `cratePose` |
| `cloud` *(built)* | center, radius, from/until, `dps`, colour | blocks every line of sight through it; `dps` above zero hurts whoever is inside, past armour | billboard puffs; a screen overlay when you stand in it |
| `jam` *(built)* | from/until | nothing | the map shows static; at night the exposure drops |
| `presence` *(built)* | until | how long a crew, sniper or drone stays if nobody stops it | nothing |
| `marker` *(built)* | point, radius, colour, from, until | nothing; bots run out of a hazard's ring while it is live | pulsing ring on the ground and on the map, HUD banner |
| `raider insert` | point, roles[], time | temporary bots | fast-rope from the raider *(not built)* |

**Ending early.** A descriptor may carry `ended` (simulation time) and an
`outcome` (`downed`, `silenced`, `claimed`, `secured`, `detonated`,
`withdrawn`). `combatTimeline` then cuts its own timeline. Rounds already in
the air still land, nothing more is fired, the presence and markers stop, and
a raid helicopter's orbit turns for home from where it is. Guests get the same
cut from the same two numbers.

A plugin is just an arrangement of these. New events rarely need a new
primitive; if one does, the primitive is added to `combat-events.ts` with its
own resolver and renderer, and every event can then use it.

### 3. Lifecycle

```
scheduled ──► warning ──► active ──► aftermath ──► done
            (siren,      (payloads   (smoke,       (descriptor
             radio,       land)       craters       dropped from
             markers)                 linger)       snapshot)
```

- `warning` lasts at least the plugin's `warning`. Registration rejects a
  timeline whose first damaging payload is earlier than `start + warning`, and a
  test enforces it for every catalog entry: **nothing hurts before it has been
  announced.**
- `active` ends when the last payload resolves, or when a raider is destroyed
  or leaves.
- `aftermath` is visual only (smoke columns, craters) and costs the host
  nothing.

### 4. Blasts: one resolver for everything that explodes

`damageHull` in `arena-rules.ts` already does a blast: linear falloff from
`vehicleBlastDamage`, a line-of-sight check against boxes and rendered cover
(`clearBlast`), crew killed outright, chained hull damage. Extract it:

```ts
function resolveBlast(blast: Blast, cause: DamageCause): BlastResult
```

- falloff via `splashScale(distance, radius, minScale)` from `fps-rules`;
- occlusion via `worldWallDistance` + the arena's `cover` ray, so a wall between
  you and the shell protects you, which is the point of taking cover;
- `overhead: true` for anything falling from the sky also tests a vertical ray
  from the target up to the blast height, so being indoors, under a void deck
  or under an MRT viaduct protects you from bombs (the atmosphere's roof grid
  answers the same question for rain and can be shared);
- vehicles take `damage * vehicleScale`; crew follow the existing rule;
- prone halves blast damage, crouch takes 0.8 — stance should matter here as
  it does for recoil.

Vehicle wrecks then call the same function, which removes a duplicate.

The range adapter calls the same pure falloff/occlusion code with its own
callbacks: `hurtPlayer`, `vehicles.damage`, `damageTarget`.

### 5. Attribution

`hurtActor` takes an optional attacker. Events pass a `cause` instead. *Built
as a plain string (`hurtActor(victim, damage, undefined, 'Artillery')`); the
typed form below is for when a player can call fire support:*

```ts
type DamageCause = { kind: 'actor'; id: string } | { kind: 'event'; event: string; caller?: string };
```

The feed reads "Artillery killed Assault Orchid". Event kills credit nobody and
do not count toward `ARENA_KILL_LIMIT`, so a barrage cannot end a match. A
`caller` is reserved for player-called fire support later (an armory quick item
that calls a mortar), which *would* credit the caller.

### 6. The director: when and where

`combat-director.ts` is a pure, seeded scheduler stepped by the host:

```ts
createCombatDirector({ table, frequency, seed, world }).step(dt, view) → CombatEventDescriptor | null
```

**When.** A per-mode table lists eligible kinds with weights and cooldowns. The
director keeps a pressure meter that rises with time and falls when an event
fires, so frequency is "about one every N minutes" without a fixed clock.
Global rules:

- nothing in the first 45 s of a match or within 20 s of the local player's
  respawn;
- at most one major event (air raid, helicopter raid) and one minor event
  (artillery, mortar) at once;
- per-kind cooldown, so two air raids are never back to back;
- `frequency: 'off' | 'occasional' | 'frequent'` from the setting.

**Where.** Targeting policies are shared, so plugins say *which*, not *how*:

| Policy | Picks | Used by |
| --- | --- | --- |
| `hotspot` | the cell where actors have dwelt longest (a coarse heat map the director keeps from actor positions) | artillery: punishes camping, rewards moving |
| `sector` | a named sector from `zone-sectors` | air raid over a recognisable area |
| `crossing` | a straight line across the playable bounds through a chosen point, clipped to bounds | air raid run, strafing |
| `near-player` | a point 25–60 m from a random human, never closer | helicopter raid orbit |

Every policy then applies the fairness filters: no target within 15 m of a
spawn point, no first impact within 10 m of any human (bracketing), and the
target must be on the playable side of `bounds`.

**Expedition.** `WorldZone` already carries `risk`. Add an optional
`combatEvents` table to it, so Tuas or Changi favour air raids, Bukit Timah
favours artillery, and low-risk zones get none, with intensity rising with
`risk`. Districts without a table fall back to the risk default.

### 7. The events

**Troop transports** (built). Reinforcements are what make respawning
believable. With `ArenaEnvironment.reinforcements` (every expedition district
sets it), a bot that falls does not reappear at a spawn point after 3 s. It
waits. A transport is booked when two bots are waiting, or one has waited
`REINFORCEMENT_WAIT` (6 s), and only one transport is on the road at a time
(a debug ride counts). A truck seats eight and a helicopter six
(`REINFORCEMENT_SEATS`, capped by `MAX_TROOPS`).

Rides also grow the district. Empty seats are filled with fresh troops while
a side is below its headcount. In expedition districts that headcount comes
from faction heat ([factions](FACTIONS.md#heat)); elsewhere it is
`ArenaEnvironment.population`, which defaults to the starting garrison so only
the fallen come back. With nobody waiting, a top-up ride goes out no sooner
than the side's top-up interval (heat's, or `REINFORCEMENT_TOP_UP`, 20 s)
after the start or its last ride. That interval is read from heat whenever
the ride is checked, so a side that heats up mid-wait sends sooner. A recruit is held in reserve, dead and out
of snapshots, until its seat is called, so it first appears stepping off the
transport. Each side runs its own rides, one on the road at a time; a friendly
ride carries `faction: 'armed-forces'` and the HUD calls it a FRIENDLY TRUCK or
HELICOPTER. A match holds at most `MAX_ARENA_BOTS` (20) bots, and `reset()`
goes back to the starting garrison. A full truck unloads in two files, one
down each side. Concurrent events are capped per kind, three transports and
three hazards, so a busy road never holds back a barrage; `MAX_COMBAT_EVENTS`
(6) bounds the total including aftermath.

`planTransport` chooses the drop
from the district's patrol spawns: at least 45 m from every human, and
preferably within 120 m so the arrival can be seen. It then picks the ride:

- **Truck** (`transport-land`) when some straight street of at least 40 m
  leads into the drop. Sixteen bearings are sampled through the district's own
  `move` and vehicle solids, so water and buildings stop it. It drives in at
  11 m/s, slows into the drop, turns round while the troops get out of the
  side in a file, and drives back out the way it came.
- **Helicopter** (`transport-air`) when nothing overhead blocks a hover. It
  comes in at 55 m, drops to a 9 m hover, and fast-ropes the troops down
  either side, then climbs out over the drop.
- When both are possible it is a coin toss. When neither is, it tries again
  5 s later. A bot left waiting `REINFORCEMENT_FALLBACK` (45 s) walks back in
  at a spawn point as before, so a district with no reachable drop still
  refills.

Each trooper is a real bot, fallen or recruited, set down at its `insert` time and place,
facing the nearest player. The host resolves shots against the transport hull and its driver independently; the visual effect tree remains excluded from scene raycasts. The banner and comms
log say "BLACK KITE TRUCK INBOUND · REINFORCEMENTS · 90 m to your right" for a
mercenary ride, "FRIENDLY TRUCK INBOUND · ARMED FORCES" for a friendly one (see
[factions](FACTIONS.md)).

**Transport damage and evacuation** (built)

- Truck hull: **800 HP**; helicopter hull: **1,000 HP**. Each has a real, visible, unarmored **100 HP** driver/pilot in the cab, with a separate head/body hitbox. Cockpit glazing admits shots; the hull stops them. Friendly small-arms fire does no damage.
- At **25% hull health or less**, the truck stops or the helicopter descends at **5 m/s**. Half the passengers still aboard (rounded down) attempt to evacuate, one every **0.7 s**, then run clear of the hull for up to **3 s** before resuming combat. The rest stay aboard with the living driver. A single passenger therefore stays aboard on hull damage alone.
- Killing the driver/pilot stops normal delivery and lets **all remaining passengers** attempt to evacuate. Helicopter occupants wait for touchdown. A blocked or occupied exit is retried; troops never teleport to the scheduled drop. Killing the driver after a partial evacuation releases the remainder.
- Destruction kills the driver and loses the troops still aboard; it cancels their scheduled inserts. Fallen regulars re-enter the reinforcement queue with a fresh wait, while undelivered recruits are removed. Already escaped troops remain in the fight and can be hurt by the explosion. Wreck blasts use cover and the shared blast resolver; an airborne wreck falls.
- Driver actors and live hull state are bounded and validated in snapshots, and cleared on reset, departure and event cleanup. Drivers cannot fire while seated. Smoke, fire, destroyed hulls, stopped rotors and evacuation notices follow host state. These scripted hulls are separate from the player-drivable fleet.

**Artillery** (built)

- Warning 5 s: two alert tones, a countdown banner, a comms-log line saying
  where, and a pulsing red ring (24 m) on the ground. The minimap ring is
  still to do, and so is the voiced radio line (see Presentation).
- A spotting round lands 30–50 m off target (no damage, coloured smoke), a
  second adjusts to ~15 m, then fire-for-effect: 6–12 shells (by intensity) over
  8 s in an ellipse elongated along `heading`, ~10 m dispersion.
- Each shell: whistle 1.2 s before impact, blast radius 8 m, damage 140 at the
  centre to 20% at the edge, vehicle scale 1.5, crouch 0.8× and prone 0.5×,
  craters that fade over a minute. The host finds the impact by casting the
  shell's own path against the rendered scene, so a shell can burst on a roof
  or a wall face.
- Counterplay: leave the ring, or go prone behind hard cover.

**Moving artillery** (`artillery-creeping`, built)

- Retains the two harmless spotting rounds and the same total **6–12 damaging
  shells**, split across **three salvos**. The first starts at **11 s**, then
  the next two at **15 s** and **19 s**. Their centres advance **18 m** per
  salvo along `heading`, covering a **36 m** path.
- All three **24 m rings** appear immediately. Future sections are amber;
  each turns red at least **5 s** before its first impact. Cleared sections
  disappear **1.5 s** after their last shell. The minimap shows the remaining
  marked path and the banner calls out moving artillery. Every shell's planned ground
  blast footprint fits within its section's warning ring.
- Counterplay: move **sideways out of the corridor**; running along it can put
  you under the next salvo. Bots also escape across the corridor.
- Every risk table splits the previous artillery weight of 3 into **1.5
  stationary / 1.5 moving**, with a shared **45 s** artillery cooldown. Overall event pacing is
  unchanged. Actual placement can favour stationary barrages in cramped areas:
  the moving mission's entire marked path must fit within district bounds and
  stay clear of protected arrival points; every damaging round is checked
  against humans, including later salvos.
- Timeline, effects and host damage share the existing descriptor/seed format,
  blast/cover/stance rules, whistles and craters. No new snapshot fields.


**Air raid** (built)

- Warning 10 s: a siren that wails through the warning and the run, a banner
  ("AIR RAID · GET UNDER A ROOF") with a countdown, an orange 40 m ring.
- One to three jets (by intensity) cross the target in parallel 16 m apart at
  140 m and up, 110 m/s, 2.2 s apart.
- Each drops a stick of five bombs spaced 12 m along its track. Bombs are drawn
  at about their real speed for the last 2.5 s of their fall.
- Blast radius 12 m, damage 200, vehicle scale 2, `overhead: true`. Anyone with
  something solid within 40 m above them (`roofed`: a roof, deck or viaduct, box
  or rendered mesh) takes 20% of what reaches them.
- Counterplay: get indoors or under a deck. This is the event that makes the
  verticality work pay off. Bots run out of the ring rather than for a roof.

**Helicopter raid** (built, except inserts)

- Warning 8 s: the heavier rotor growing as it comes in, a countdown banner.
- A dark attack helicopter flies the pure `orbit` path. It comes in 220 m along
  the heading and circles 30 m round a point 6–16 m from a player. It holds a
  height (`altitude`) 18 m above every roof the host samples round the ring and
  at least 30 m above the ground. It circles for 32–56 s by intensity, then
  leaves. Both sides draw it from the descriptor.
- The pilot controls the existing chin-mounted gun, as a player can. It picks a
  hostile actor within 110 m with a smoke-free line, walks harmless tracers onto
  them for 1 s, then fires a 1.5 s burst at 10 rounds/s, 12 damage each, with
  a 2.5–4 s pause. It carries **400 mounted rounds**, separate from rifles.
  The mount uses the same pivot as the player helicopter. Walls, hulls, bodies,
  friendly-fire rules and the normal projectile resolver stop its rounds.
- Every raid has one real, unarmored **100 HP pilot**, plus **0–2 rifle
  passengers**, drawn once from the event seed. Higher intensity makes riflemen
  more likely; the crew does not reroll per frame or client. There is no
  mandatory copilot or separate cannon operator. Rifle passengers fire their
  own magazines in short bursts through the ordinary infantry weapon system,
  from the side that can see their target. They cannot shoot through their own
  cabin or take over the mounted gun. Killing one stops that rifle source.
- The **700 HP hull** has the same oriented body/cockpit hit rules as the troop
  helicopter. Exposed heads/bodies are separate real actor hitboxes; glazing
  admits return fire while the lower hull and aft cabin stop it. Crew ride
  actual seats, with open door positions and benches, and follow the exact
  helicopter pose in both host and guest renderers.
- Killing the pilot stops the mounted gun and forces a **5 m/s emergency
  descent** at the current location, preserving remaining hull health. Surviving
  rifle passengers stay aboard until touchdown, then use the same safe-exit
  checks as transport passengers and run clear before fighting on foot. A
  blocked exit is retried. They cannot teleport down or resume flight.
- Below **25% hull health**, a raid with a living pilot breaks off as before.
  At zero health it crashes and any crew still aboard die. The shooter receives
  the existing **100 CR / 125 XP** hull bounty once. Real crew deaths count as
  infantry eliminations, consistently with occupied player/fleet vehicles;
  the hull bounty itself adds no infantry kill. A pilot kill and safe forced
  landing alone do not award a destruction bounty. Drones still pay **40 CR /
  50 XP** when shot down; withdrawal and environmental outcomes pay nothing.
- Snapshots carry the existing raider state plus mounted `ammo`; real occupants
  use `actor.transport` and `actor.aircrew` (`pilot`, `door-left`, `door-right`).
  Validation checks unique seats, real ownership, faction, seated positions,
  flight-state pilot presence and bounded ammunition. Event crews have bounded
  actor slots separate from the 20 regular infantry slots, so adding guards
  does not silently reduce delivered troop counts.
- Friendly gunships target hostiles and appear as fire-support news rather than
  an enemy alert. Both hull and crew respect faction rules. When a normal raid
  finishes, the helicopter leaves with surviving crew and cleans up its seats.
  **Raid troop insertion is intentionally omitted**: troop transports own that
  role.

**Rappel transport cover crew** (built)

Troop helicopters retain their existing six delivery seats, real pilot,
damage/evacuation rules, approach, ropes and departure. They can additionally
carry **0–2 optional rifle guards**, using the same seeded crew, seat, weapon,
hit and faction rules as gunships. Guards cover the approach and unloading once
the warning has elapsed, stay aboard during a successful delivery, and fly away
with the pilot. They remain shootable during departure. Shooting a guard does
not trigger pilot-loss evacuation or cancel the troop inserts. Pilot loss
brings all surviving delivered troops and guards out through safe exits after
landing. Destruction kills occupants still aboard and cancels pending inserts.

**Mortar fire** (built)

- The host picks a pit 55–125 m from the target and 40 m from every player,
  preferring one that cannot be seen from the target. Two `mortar-crew` bots
  kneel at it, hold their post, fire at whoever they can see (patrols fight
  them like anyone else), and hold fire until the 4 s warning has passed.
- Five to eight salvos of two rounds, 7 s apart, land inside an 18 m ring:
  radius 6 m, damage 110. Each launch thumps at the pit before the rounds land.
- Kill both crew and the event ends `silenced`. Rounds in the air still land,
  and the banner stops naming the crew's bearing.

**Loitering drone** (built)

- It flies in from 140 m back along the heading, at a height 10 m over the
  roofs round the target (at least 32 m above the ground), and circles 14 m
  round a point near a player, whining.
- From 1.5 s after its 6 s warning it looks for the nearest actor, player or
  patrol, it has a smoke-free line to within 80 m. It locks on for 1.6 s (rapid beeps, "DRONE LOCKED ON"
  banner). Lose it for a second and it goes back to circling. Then it dives at
  28 m/s, steering until 9 m out and then committing. It detonates on contact,
  within 1.6 m of a player, or at the point it was diving for: radius 6 m,
  damage 130.
- 30 health and a 0.75 m sphere: a burst of rifle fire brings it down. It pops,
  keeps falling on its momentum and explodes where it hits the ground; that
  explosion is presentation only and deals no damage. Unused after 60 s, it
  flies home (`withdrawn`).

**Rooftop sniper** (built)

- The host samples 48 points 45–95 m round the target. It slides each roof
  sample toward the target to the parapet, then takes the highest flat roof at
  least 5 m above the street with a clear line to the nearest actor there,
  and no more than 110 m (`OVERWATCH.reach`) from them. Whoever it watches can
  always shoot back: rifles carry 125 m. With no
  rendered scene, or no such roof, it takes a clear spawn 35–110 m away. One
  `overwatch` bot kneels there and holds it (`anchor`, and `ground` in the
  snapshot so the rig kneels on a roof the walk surfaces do not know about).
- Its scope glints (`aiming`) whenever it has a line, and it waits 1.4 s from
  first sight to first shot: 68 damage, 0.006 spread, 2.4 s between shots. It
  holds fire through its 3 s warning, leaves after 80 s, and ends `silenced` if
  killed (90 health, no plates). It appears on the map once it has glinted or
  fired.
- Patrols do not look for a sniper on a roof: only one it has shot (a `grudge`,
  8 s from the last hit) looks up and fires back. Otherwise every bot would
  spend the event staring at the skyline.

**Supply drop** (built; helps rather than hurts)

- A cargo aircraft crosses at 150 m and releases a crate over a point 35–90 m
  from a player. It sinks under a canopy for about 18 s and lies there until
  95 s, marked by a dashed green ring on the map.
- The first player within 2.8 m opens it (`claimed`). On an expedition that
  sets out a weapon rolled a tier up, a double ammunition kit and a medical kit
  (`expedition-loot` `supply`). Anywhere else it tops up ammunition, health and
  plates. Patrols with nobody in sight make for a landed crate; one that stands
  over it for 5 s carries it off (`secured`).

**Smoke screen** (built) and **tear gas** (built)

- Smoke: four canisters land in a line across the heading, 9 m apart, and raise
  8 m clouds from about 3 s to 38–42 s. Nobody sees through a cloud: bots,
  gunners, drones and snipers alike (`smokeBetween`), and a player standing in
  one gets a grey screen.
- Gas: three canisters round the target; 7 m clouds from just after the 4 s
  warning to 32 s, inside a 15 m ring. Anyone inside loses 7 health a second,
  once however many clouds overlap, and plates do not stop it (`piercing`).
  Bots leave the ring. The screen goes yellow and stings.

**Blackout** (built; no damage)

- A `jam` from 3 s to 48 s: the corner map and the district map show static and
  nothing on them, and the banner says COMMS JAMMED. At night (`lighting.shift`)
  exposure falls by up to half, so the district goes dark.

### 8. Bots

Everyone fights everyone, as patrols always have: an event's crew fights
patrols too, and raiders shoot whoever they see. Crew-mates leave each other
alone, and a sniper on a roof is only a target for someone it has hit.

Patrols with nobody in sight make for a landed supply crate, then for a fresh
wreck (a downed raid helicopter or drone, for 45 s), so one event draws a
crowd that becomes the next event's hotspot.

Bots should not stand in a barrage.

- **Built, simply:** a bot inside a warned or active ring (plus 2 m) runs
  straight out of it at 1.3× its speed, still firing if it sees someone.
- Proposed refinement: the director exposes `danger(x, z): number` (0–1) built from the active
  events' markers and remaining payloads.
- `stepBot` adds a repulsion term away from rising danger to the role's
  approach/strafe before clamping, and `ArenaRoleContext` gains `danger` so a
  role plugin can choose differently (a tank might hold, an assault bot runs).
- During an air raid, bots path to the nearest overhead cover using the
  navigator they already have.
- Bots target a raider when it is the nearest visible enemy.

### 9. Presentation

- **Visuals** (`combat-event-visuals.ts`): one pooled renderer reads the current
  descriptors and `elapsed` each frame. Fixed pools: 6 flyers, 32 munitions,
  shared blast particles (extending the `vehicle-effects` icosahedron pool or
  `fps-effects` debris), craters through the existing decal atlas (`crater`
  tile). All `fpsEffect`, all non-raycastable, except raider hulls.
- **Camera shake** by distance and blast size, in the same two-stage manner as
  recoil (impulse to a target that settles), capped, and off under reduced
  motion.
- **Audio** is synthesised with WebAudio in the engine's existing context: a
  siren from two oscillators, a whistle with a falling pitch, a boom delayed by
  distance / 343 m/s so far shells are seen before they are heard.
- **Radio**: new `EncikEvent`s (`artillery`, `air-raid`, `helicopter`,
  `all-clear`). `encik-registers.test.ts` requires every base line to have a
  recording, so new lines either ship with recordings
  ([audition](ENCIK-AUDITION.md)) or start as comms-log `system` entries with no
  voice until they are recorded.
- **HUD**: a warning banner with a countdown, a bearing pip for off-screen
  threats, and danger rings and run lines on `FpsMinimap`. *Built:* an event
  more than 130 m away is news (an Intel line, a quiet notice banner, no alert
  tones) until it comes your way.
- **Touch**: no new controls; everything is information.

### 10. Settings and modes

| Mode | Runs events? | Who decides |
| --- | --- | --- |
| Range | Optional, off by default (like counter-fire) | local |
| Solo arena | Setting | local |
| LAN arena | Host's setting, carried in the snapshot | host |
| Expedition | Per-district table × setting | local |
| Walk/drive districts | No | — |

Today the only switch is **Random events** in Debug survival
(`FpsDebugSettings.combatEvents`, on by default, tab-local). It turns off the
director's events, not reinforcements. The same panel calls in any event in
solo modes only. Area events land ahead of you: 35 m, smoke 25 m, a supply drop
30 m, a blackout on you. Hunters (helicopter raid, drone, sniper) come for you,
and a transport plans its own drop. The intended home is
still World conditions (`environment-settings.ts`), as
`combatEvents: 'off' | 'occasional' | 'frequent'`.

What the director picks from (`COMBAT_TABLES`, weight / cooldown in seconds):

| Risk | Table |
| --- | --- |
| Low | stationary artillery 1.5/45, moving artillery 1.5/45, mortar 2/90, supply drop 2/150, smoke 1/90, drone 1/120, blackout 1/240 |
| Medium | stationary artillery 1.5/45, moving artillery 1.5/45, mortar 2/90, drone 2/90, sniper 2/120, supply drop 2/150, smoke 1/90, tear gas 1/90, air raid 1/180, helicopter raid 1/180, blackout 1/240 |
| High | stationary artillery 1.5/45, moving artillery 1.5/45, mortar 2/75, drone 2/75, sniper 2/100, air raid 2/150, helicopter raid 2/150, tear gas 1/90, smoke 1/90, supply drop 1/150, blackout 1/240 |

**The world, not just the player.** When the host offers `heat` (shots, kills
and blasts, warmed into 16 m cells that cool over 45 s) or `places` (the
patrol spawns), a share of events is aimed there instead of at a player:
70% in low-risk districts, 60% at medium, 50% at high (`COMBAT_WORLD_SHARE`).
Such an event lands within 15 m of a hotspot drawn by weight, or of a random
place when nothing is hot. A patrol firefight across the district draws fire
whether or not anyone is watching. The same fairness rules hold: nothing
damaging is aimed within 10 m of a player.

Only hazards hold the director up: a reinforcement truck, a supply drop or a
blackout running does not stop the next barrage. When the host cannot place
what it is handed (no perch for a sniper, no pit for a mortar) the director
forgets it and looks again 5 s later.

A plugin's `targeting` says where. `area` (the default) aims 25–80 m from a
player (or its own `range`), never with a damaging round within 10 m of a
player or gas within its radius plus 3 m. `player` aims 6–16 m from a player,
for events that hunt and carry their own warning. Per-district tables (the
`sector` and `hotspot` policies above) are still to do.

Director pacing by district risk (`COMBAT_PACE`), in seconds:

| Risk | First strike | Between strikes | Intensity (shells) |
| --- | --- | --- | --- |
| Low | 45–75 | 110–190 | 0.75 (7) |
| Medium | 30–55 | 75–140 | 1 (8) |
| High | 25–40 | 50–100 | 1.4 (10) |

In expedition districts these gaps are at rest. The host passes the director
a `tempo`: 1 plus each side's surge in faction heat ([factions](FACTIONS.md#heat))
weighted by `HEAT_PACE` (contractors 1, forces 0.4). Each wait is divided by
the tempo, and the tempo is read again every step, so a fight that heats up
mid-wait brings the next strike forward. With both sides at their ceilings,
strikes come about 2.4 times as often.

The clock restarts in each district, because each one runs its own match.

## Rare Black Kite squads

Two rare infantry events use the normal host combat simulation, HUD warnings,
map markers and expedition weapon drops. They are hostile Black Kite troops,
including when their arrival point is near a mercenary patrol. Low-risk districts
never schedule them. **Random events** disables automatic calls; **Elite sweep**
and **Command hunt** in the debug panel can call them directly for review.

| Event | Automatic eligibility | Weight, medium / high | Composition | Duration |
| --- | --- | --- | --- | --- |
| Elite sweep | At least 180 s in the district | 0.35 / 0.55 | Two Sentinel riflemen, one Spectre breacher, one Bastion gunner; all Ultra | 150 s |
| Command hunt | At least 360 s, with maximum mercenary sector heat at least 0.8 continuously for 45 s | 0.12 / 0.25 | A commander, Sentinel, Spectre and gunner. An 18% roll assigns one Mythic across commander and gunner. Gunners without Long Count draw Rear Guard 40% of the time. | 180 s |

Weights are relative to the other eligible combat events, not per-frame chances.
Both share a **600 s cooldown**, and only one elite event may be warning or
active at once. Falling below 0.8 heat resets the command qualification timer.
The usual director hazard exclusion still applies, so a barrage is not scheduled
on top of an active elite deployment. District changes reset these clocks.

The host marks a clear four-person formation and gives **10 s warning**. Every
slot must be walkable, at least **45 m from every living player**, **30 m from
the protected arrival**, and 2 m from existing living actors. It checks again
at insertion: a compromised site cancels the event instead of relocating onto
the player. All four slots must fit; partial squads are refused.

| Specialist | Health / armor | Absorption | Movement | Base aim error |
| --- | --- | --- | --- | --- |
| Sentinel rifleman | 120 / 120 | 72% | 2.8 m/s | 0.018 |
| Spectre breacher | 115 / 110 | 72% | 3.3 m/s | 0.023 |
| Bastion gunner | 140 / 150 | 72% | 1.9 m/s | 0.028 |
| Legendary commander | 150 / 150 | 78% | 2.6 m/s | 0.010 |

All are veterans: 0.75× role aim error, improved target leading, composite plates
rated for GPMG rounds, and three dressings. Ultra bands/labels are blue, command
bands/labels gold. They advance toward the event objective and fight visible
hostiles using normal sight acquisition, cover, target-motion penalties, burst
limits, reloads, healing and player shooter limits. They have no wall vision or
automatic hits. Breaking sight, flanking the slow support gunner and attacking
during reloads remain effective.

The actual carried variant is the dropped weapon. All three Ultra firearms and
both legendary rifles are enemy-only: no ordinary patrol draw, purchase, crate,
or permanent ownership. Defeating the squad ends the event `silenced`; surviving
troops withdraw at expiry. None respawn. Reset removes the event and its troops.

Validation: `elite-squads.test.ts` covers equipment, scheduling/heat/cooldown,
warning safety, compromised/blocked sites, combat, snapshot round trips, drops,
deaths and withdrawal. `node scripts/elite-squads-smoke.mjs` uses Vite on 5181
and isolated Chrome CDP on 9231 to inspect both real host deployments and all
five dressed weapon models. Fixtures live in `scripts/fixtures/elite-squads.html`
and `enemy-weapons.html`; evidence goes to `.cache/elite-squads/`.

## Budgets

- Concurrent events: 2 (one major, one minor). Descriptors in a snapshot: ≤ 4
  (including aftermath). Raiders: ≤ 1.
- Payloads per event: ≤ 48; blasts resolved per host tick: ≤ 8 (excess queue
  to the next tick; at 20 Hz this is invisible).
- Each blast casts at most one ray per actor and vehicle in its radius (≤ 16),
  plus one overhead ray when `overhead`.
- Visual pools are fixed at creation; reduced effects halves particles and
  disables shake and lingering smoke.

## Testing

Pure modules carry the weight, in line with the rest of `src/game`:

- registry: rejects bad ids, non-finite stats, and any timeline with damage
  before `warning` — run against every catalog entry over many seeds;
- determinism: the same descriptor gives identical payloads twice and across a
  JSON round trip (host vs guest);
- blasts: falloff, wall occlusion, overhead shelter, stance scaling, vehicle
  crew rule, single destruction under chains (the existing guarantee);
- director: no event in the grace period, cooldowns, caps, fairness filters
  (spawn and bracketing distances), `off` means never;
- snapshot validation: rejects unknown kinds, out-of-bounds targets, oversized
  lists, stale `start`;
- attribution: event kills credit nobody and never end a match;
- raiders: shot down by existing rays, leave at low health, inserted bots are
  removed with the event.

Built: `combat-events.test.ts` (registry, timelines, poses, validation, blast,
director, transport planner) and `combat-arena.test.ts` (warning-period
safety, attribution, a walled-in player against an open control, the
director's on/off switch, guest snapshot validation, a fallen bot returning
at its insert point, the 45 s fallback, and the unchanged 3 s respawn where
reinforcements are off).

`combat-event-catalog.test.ts` covers every new timeline: purity, warning
before damage and gas, the air raid's sticks and ring, the mortar's launches and
its silenced cut, the orbit's path and early turn, the crate, smoke, gas and
jam. It also covers the descriptor's new fields and the full director tables
and targeting. `combat-arena-events.test.ts` runs them in the arena: roof
shelter, the mortar crew, the raid helicopter's warning, gunner and shoot-down,
the drone's lock, dive, line-of-sight loss and shoot-down, the sniper's perch,
glint and relocation and its blindness in smoke, the crate claimed and secured,
and gas through armour and bots leaving it.

`scripts/fixtures/combat-events.html` runs one event from its descriptor in a
small street scene for visual review: `window.show(kind, seconds, view)`, with
kind `artillery`, `artillery-creeping`, `transport-land` or `transport-air` and view `near`, `wide`
or `high` (artillery and transports only). `node scripts/creeping-artillery-smoke.mjs`
checks both barrage renderers, the advancing warning rings, impacts, cleanup and
per-section terrain heights. `combat-creeping.test.ts` covers the mixed director,
whole-path placement safety, warning coverage, deterministic snapshots, host
damage at both ends and bots escaping sideways. `pnpm test:combat-events` drives a
real expedition with the AI pilot playing. A debug truck, helicopter and
barrage must draw, and craters must appear. Then every other event is called
once and must draw something (a pit, jets, a raider, a cloud, a crate, a
jammed map) and announce itself. Finally a soak must see the director call an
event of its own. `COMBAT_SMOKE_ONLY=mortar,drone` limits the second pass.

`node scripts/helicopter-crew-smoke.mjs` runs nine scenarios through the real
host and validated guest renderer: visible pilot/rifle seats, independent crew
hits, emergency descent/evacuation, normal delivery and departure. Evidence is
written to `.cache/helicopter-crew/`. `helicopter-crew.test.ts` also covers seeded
variation, intensity, crew snapshot tampering, mounted ammunition, firing,
cover, friendly support, and unchanged rappel troop capacity.

`pnpm test:combat-transports` runs nine rendered truck/helicopter scenarios in
`scripts/fixtures/transports.html`, using the real host simulation and shared
character rigs. It checks partial/full evacuation and destruction, and saves
cockpit, smoke, troop and wreck screenshots under `.cache/transport-review/`.
Use the same `EXPEDITION_APP_ORIGIN` and `EXPEDITION_CHROME_ORIGIN` overrides as
the combat-events smoke.

## Build order

1. **Done.** `combat-events.ts`, `combat-blast.ts` (wreck blasts now use it),
   **artillery** and **troop transports** in the solo arena and expedition, with
   visuals, audio and debug triggers. The director and bot avoidance were
   pulled forward from step 2, so the open world runs strikes and
   reinforcements unattended.
2. Range adapter, a proper setting in World conditions and voiced radio lines.
   **Shootable transports are built**, including real drivers, emergency exits and hull destruction. *(Minimap rings are done: hazard rings, the supply
   ring and raider pips, hidden while jammed.)*
3. **Done.** **Air raid**: flyers, overhead shelter, siren.
4. **Done, except inserts.** **Helicopter raid**: raider state in
   the snapshot, the door gunner. Built alongside it: mortar fire, the drone,
   the rooftop sniper, the supply drop, smoke, tear gas and blackout, with
   temporary event crews (`temporary`, `anchor`) and the `ended`/`outcome` cut.
5. LAN: descriptors and raiders in host snapshots, guest validation and
   rendering. Then per-district expedition tables.

Each step ships on its own and leaves the game playable with events off.

## Open questions

- **Tone.** These are air raids and shelling on recognisable Singapore
  districts. Framing them as an exercise — an OPFOR "live-fire exercise" with
  the Encik on the radio, blank-fire smoke, "simulated" in the feed — fits the
  game's NS voice and is gentler than depicting a real attack. That choice
  changes copy, not the framework.
- **Rewards.** Raider bounties are built. Rewards simply for surviving an event remain undecided.
- **LAN.** Ship events to LAN at step 5, or keep them solo-only?
- **Player-called support.** Red smoke already calls a credited mortar fire mission (see [grenades](GRENADES.md)). A separate artillery support item remains undecided.
