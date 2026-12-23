# Connected Singapore districts

Every playable district is an expedition zone; [districts](DISTRICTS.md) lists them and how a new one is added. The Marina Bay, Raffles Place and Queenstown scenes established that these worlds can support an open-world loop built from connected areas. Each district uses its own local coordinates and collision geometry. Load one district at a time and cross an explicit checkpoint to load the next. This keeps rendering and memory costs close to the existing single-scene game on the VM.

The design borrows the connected-area structure of survival shooters. Singapore locations, equipment and world content remain the project's own. The links compress travel distances; they are not a surveyed route between real streets.

## Crossings one walks through

Two links are crossed without pressing T: HarbourFront and Sentosa, described here, and since 2026-12-24 the road between
Bukit Timah and Toa Payoh, which behaves the same. How such roads are made is in [PASSAGES.md](PASSAGES.md).

In Open world or Training, follow the Sentosa Boardwalk from the HarbourFront quay to its
southern playable edge, or follow the boardwalk north from Sentosa. Walk through
the covered wind shelter to cross automatically. This pair has no glowing ring
or T interaction. The map draws the boardwalk as a pedestrian path to the edge,
separate from drivable roads. The matching shelter, staggered windbreaks, deck,
rails and signs are fictional connecting scenery, not surveyed bridge geometry
or additional reference-informed landmark claims.

The next district is made ready while the border is near, and takes over without
a loading screen; if it is not ready in time, a short loading fade covers the change and
the next district resumes without a deployment intro or an Enter click. The
expedition retains its WebGL canvas and renderer so desktop pointer capture and
fullscreen can survive. Lateral position, viewing direction, health, armor,
ammunition and existing expedition state carry through. Held movement keys and
the touch stick continue; releases during loading cancel the corresponding input.
Escape, focus loss or visibility loss cancels automatic resume. A failed asset
load releases mouse capture and offers the existing retry/menu path.

The boundary is directional: standing near it does nothing, continuing into the
destination does not bounce back, and deliberately walking back crosses again.
Cars and helicopters cross with whoever is in them; enemies and squads on foot do
not follow. Other district links retain their explicit
checkpoint interactions; ferry behavior remains unchanged. Public transport as
a general fast-travel system is undecided and is not introduced by this pilot.

Training keeps its selected drill and Practice/Counter-fire setting and starts
fresh targets, score and timer on arrival. Walking away does not award an
exercise-completion bonus. Health, armor, ammunition and remaining session
supplies carry across; using training stock never debits the saved Armory.
The district selector follows physical travel without restarting the game view.
Explicitly choosing a district still starts a new training session. Tutorial and
multiplayer do not gain district travel. See [range drills](RANGE-DRILLS.md).

`world-border.test.ts` checks directional crossings, mapped offsets, return
behavior, invalid input and real collision across the crossing width.
`node scripts/boardwalk-crossing-smoke.mjs` uses Vite on 5196 and isolated Chrome
CDP on 9356. It declares fixture entry poses in a copy of the actual expedition
UI, then uses real keyboard and touch input. It stalls model responses to check
key release and Escape during loading, and checks view/vitals/ammo, retained
canvas/pointer capture, both directions, held/released touch input and cleanup.

## Playing the expedition

Choose **Open world** in the sidebar, then **Enter district**. The expedition starts in the district selected on the Singapore locator, with a copy of your equipped Armory loadout. Marina Bay remains the default selection. WASD moves, Shift sprints, the mouse looks, left click fires, right click aims, and R reloads. E picks up nearby supplies; T crosses a nearby checkpoint. F toggles fullscreen and Escape opens the operator menu. Touch controls sit beneath the scene; drag the scene to look.

The supply scanner lists the nearest remaining crates with their tier, distance and coordinates. The district network and checkpoint guide show connected destinations. Collecting a weapon equips its weapon slot for this expedition; purchased gear and permanent Armory progression remain separate. Leaving the expedition discards temporary gear and its loot seed. The initial expedition is solo; the existing LAN arena is a separate mode.

## Singapore locator integration

The sidebar locator retains its normal click/keyboard region selection outside expeditions. During an expedition, the location cards and map instead select a route destination without unmounting the current scene or clearing loot. The purple current-district marker follows actual checkpoint arrivals; an orange outline marks the planned destination. Dashed links derive from `WORLD_GATEWAYS`, and `findWorldRoute` chooses the fewest checkpoint crossings. Marina-to-Queenstown trips therefore pass through Raffles CBD, and Marina-to-Changi runs Raffles → Chinatown → Kampong Glam → Changi.

The selected destination displays threat, loot tier, patrol count, the route and the next checkpoint's local coordinates. The expedition HUD prioritizes that checkpoint's distance. Map selection never calls travel: the existing living-player/proximity validation and T interaction still govern transitions. Arriving updates the route from the new district and retains the planned destination. These island-map links represent compressed district connections, not street routing or a live local minimap.

## Local FPS minimap

While playing, the upper-left minimap follows the operator in the current district using its authored roads and collision bounds. The arrow points in the view direction; the map keeps north up. Nearby remaining loot appears as green squares. Gold diamonds show checkpoints; outlined diamonds on the map edge indicate distant exits. The planned route's next checkpoint is highlighted. Loot markers disappear on collection and update from the cached remaining supplies when returning to a district. Each zone uses the same SVG component with different map data; no additional renderer or Google request is created.

Dropped weapons and supplies remain for five minutes, fading smoothly during the final fifteen seconds while still allowing pickup. Each district retains up to 48 weapons and 144 other fallen items outside that fade window; excess older drops fade for fifteen seconds before removal. Placed loot crates and their ammunition do not expire. The expedition clock also ages dropped loot in previously visited districts.

## Sectors

Every district is divided into named sub-areas — nine to eleven each, 233 in
all. A sector carries bounds, a measured cover band, a loot weight, an optional
tier bias, a patrol weight and curated anchor positions. They are listed in
`src/data/region-sectors.ts`.

Sectors do not partition a district. Water, road margins and the ground outside
the perimeter loop belong to no sector, which is deliberate: those are places to
cross, not places to be.

What they change while playing:

- **Supplies** are allocated across sectors by loot weight and placed on that
  sector's anchors. A tier bias leans the roll where ground is worth crossing
  for — HarbourFront's Keppel wharf takes about a fifth of the district's
  crates at high elite odds, while its Sentosa boardwalk takes a twentieth at
  similar odds and leaves you exposed for the whole crossing. Bias never
  guarantees a tier.
- **Patrols** spawn from sector anchors as well as the district's own encounter
  points, so encounters stop recurring in the same few spots.
- **The HUD** names the sector you are standing in and the comms log records
  each crossing.
- **The minimap** tints sectors by cover band beneath the roads.
- **Faction heat** is held per sector and per side. A sector may set its own
  heat bands (`heat`), and a sub-sector names its `parent` to inherit them and
  pass heat up. Heat decides how many troops each side sends, where they drop,
  how often and how well kitted; see [factions](FACTIONS.md#heat). The HUD
  shows both sides' heat where you stand.

Cover bands are measured from the scene geometry, not declared by hand: run
`pnpm analyse:cover -- --sectors` to see them, and `zone-sectors.test.ts` holds
every label to the built scene. Most sectors read `open`, because only
HarbourFront has had a cover pass so far.

## Random supplies

Each expedition gets a fresh seed. Each district rolls its contents and positions once; re-entry reuses the same remaining crates. Weapon rarity is rolled per crate:

| District | Weapon crates | Issued | Field | Elite | Total supplies |
| --- | ---: | ---: | ---: | ---: | ---: |
| Queenstown | 2 | 65% | 30% | 5% | 6 |
| Kampong Glam | 2 | 54% | 38% | 8% | 7 |
| Chinatown | 3 | 38% | 50% | 12% | 9 |
| Marina Bay | 3 | 30% | 55% | 15% | 8 |
| Jurong Lake | 3 | 36% | 46% | 18% | 9 |
| Raffles CBD | 4 | 10% | 40% | 50% | 10 |
| Changi | 4 | 14% | 44% | 42% | 11 |
| Upper Thomson | 2 | 60% | 34% | 6% | 7 |
| Punggol | 3 | 42% | 44% | 14% | 8 |
| HarbourFront | 4 | 18% | 44% | 38% | 11 |
| Sentosa | 3 | 20% | 46% | 34% | 10 |
| Geylang | 3 | 34% | 50% | 16% | 9 |
| Tuas | 4 | 22% | 42% | 36% | 10 |
| Woodlands | 3 | 32% | 46% | 22% | 10 |
| Tampines | 3 | 38% | 47% | 15% | 9 |
| Toa Payoh | 2 | 58% | 35% | 7% | 7 |
| Bukit Timah | 3 | 38% | 44% | 18% | 8 |
| Bishan | 2 | 56% | 36% | 8% | 7 |
| Orchard Road | 3 | 32% | 48% | 20% | 9 |
| Yishun | 5 | 10% | 35% | 55% | 13 |
| Little India | 3 | 35% | 49% | 16% | 9 |
| Katong / Joo Chiat | 2 | 55% | 36% | 9% | 7 |
| Pulau Ubin | 3 | 36% | 46% | 18% | 8 |

Other crates contain loose ammunition, medical supplies or armor plates. Elite odds apply to weapon rolls; a particular visit does not guarantee an elite drop. Supply locations are checked against each district's bounds and obstacles, and are distributed across the district's sectors rather than scattered around the spawn.

Loot shows its tier in its colour but carries no floating name. Its card (tier, type, description, figures against what you carry, and what E does) comes up only when a living player is within 2.8 metres on the same level and looking at it: inside a cone round the view that widens as the item gets closer (`src/game/loot-focus.ts`). A tier-coloured ring marks the item looked at, and E takes that one, not the nearest. Medical supplies and food go on the utility belt, to be used later with 4–8 or G, and a full belt slot leaves the item where it lies. Food at a stall waits on a hawker tray on a red plastic stool, the tray's rim in its tier colour; dropped food lies on the ground as itself. Each food is modelled as the order the stall hands over, and the same models fill the hands while eating (`src/game/food-models.ts`).

Ammunition is by calibre (`CALIBRES` in `src/game/expedition-loot.ts`): 5.56 mm (SAR 21, Ultimax, XM8, G36, MG4), 9 mm (P30), 7.62 mm link (FN MAG) and 12.7 mm link (CIS 50). A weapon, from a crate, a supply drop or a fallen soldier, carries only its loaded magazine; its rounds lie beside it as a separate pickup (a crate or supply drop its full issued reserve, a body half). Loose ammunition crates hold one calibre each, weighted 55/20/15/10 in that order, with the district's `ammoAmount` scaled per calibre. Rounds go straight into the reserve of a carried gun that fires them, the one in hand first; with none carried, or every such reserve full (999), they stay where they lie and the card says why. A found gun of a new variant keeps the reserve of the gun it replaces when the calibre matches, and otherwise starts with only its magazine; taking a second copy of a gun already carried adds a magazine's worth to its reserve. The shop's SAF ammunition pouch is unchanged: a belt item for the weapon in hand. Supplies picked up this way belong to the expedition: they are spent before your own stock, carry across checkpoints, and never debit or add to the saved Armory profile. Weapons and inserts are equipped at once, as before.

A found weapon replaces its family slot and uses existing catalog stats. Plates equip and replenish their protection pool. Field changes apply to a private profile copy and never award permanent ownership, levels, credits or tokens. Health, armor, selected weapon and ammunition carry across checkpoints. Patrols repopulate when a district is reloaded; picked-up loot does not. No inventory or expedition state is retained after leaving this mode or reloading the browser.

## Zone contract

`src/game/world-zones.ts` is the pure catalog and transition validator. It owns no Three.js resources, browser state, inventory, loot generation or network sessions.

| District | Threat | Loot tier | Patrol preset | Routes |
| --- | --- | --- | --- | --- |
| Queenstown | Low | 1 | 3 assault bots | Raffles Place, Jurong Lake |
| Kampong Glam | Low | 1 | 3 assault bots | Chinatown, Changi |
| Marina Bay | Medium | 2 | 4 mixed-role bots | Raffles Place |
| Chinatown | Medium | 2 | 4 mixed-role bots | Raffles Place, Kampong Glam |
| Jurong Lake | Medium | 2 | 4 mixed-role bots | Queenstown |
| Raffles Place / CBD | High | 3 | 6 mixed-role bots | Marina Bay, Queenstown, Chinatown |
| Changi | High | 3 | 5 mixed-role bots | Kampong Glam |

The mixed preset includes the existing heavy and sniper behaviors. These values describe an initial encounter budget, not a guarantee of a particular item drop. Raffles is a contested high-tier hub. Yishun is the deliberately exaggerated
late-game alternative: high risk, tier 3 loot, an eight-bot mixed patrol preset
and mercenary sector heat floors of .75–.9 with hair-trigger curves. Its two
reversible routes lead to Woodlands and Upper Thomson. The current open world
uses the shared battlefield roster; heat increases kit quality and reinforcement
pace within that roster, rather than adding unlimited enemies. The danger is
fictional game tuning, not a claim about real-world safety. See [Yishun](YISHUN.md). Loot generation consumes this metadata separately.

`WorldZoneId` matches the application's location IDs. `ZoneSpawn` is a ground-level `{x,z,yaw,pitch}` transform; the FPS engine adds eye height. Each zone has several collision-tested `encounterSpawns`. Scene adapters should use the zone's existing `*_BOUNDS`, `moveIn*` function and scene-produced obstacles. Never apply Marina's bounds or movement function to another district.

Little India adds medium-risk market lanes connected to Kampong Glam and
Orchard Road. Katong/Joo Chiat adds low-risk terrace streets connected to Geylang
and Changi. Both use normal district heat, NPC vendors, bounded battlefield
populations and the shared capture/vehicle systems.

## Pulau Ubin ferry

Pulau Ubin connects to the mainland through a bumboat gateway in Changi. The
marked Changi Point landing is at X -14, Z -216, the end of the ferry terminal's
jetty; walk there and press T within 4 m to board. Arrival is at Ubin’s village
jetty (X 0, Z 193). The return boat boards at X 0, Z 205 and lands back at
Changi on the jetty (X -14, Z -206). The game crossing
is free and instantaneous; no wait for passengers is simulated. Exit a vehicle
before boarding. Health, armour, ammunition and carried gear use the same
checkpoint persistence as land travel, and supplies do not reroll on return.

The landing is Changi Point Ferry Terminal's jetty, on the point beside Changi
Village in the north of the rebuilt Changi map ([CHANGI.md](CHANGI.md)); the
airport is south of it, compressed to a few hundred metres away. The district selector still allows starting directly
on Ubin. [Island layout, research and travel scope](PULAU-UBIN.md).

## Checkpoints

| Route | Departure x,z | Destination arrival x,z |
| --- | --- | --- |
| Marina → Raffles | -103, 94 | 246, 45 |
| Raffles → Marina | 258, 45 | -91, 94 |
| Raffles → Queenstown | -258, 45 | 223, 22 |
| Queenstown → Raffles | 235, 22 | -246, 45 |
| Raffles → Chinatown | 0, 238 | 100, -168 |
| Chinatown → Raffles | 100, -180 | 0, 226 |
| Chinatown → Kampong Glam | 155, 200 | 11, -166 |
| Kampong Glam → Chinatown | 9, -187 | 150, 188 |
| Queenstown → Jurong Lake | -235, 22 | 233, 20 |
| Jurong Lake → Queenstown | 245, 20 | -223, 22 |
| Kampong Glam → Changi | 8, 178.5 | -223, -30 |
| Changi → Kampong Glam | -235, -30 | 9.5, 158 |

These positions lie on the authored Marina inner road, Raffles Market road and Queenstown Commonwealth road. Each trigger has a four-metre radius. Arrival is twelve metres inside the destination's reverse checkpoint and faces into the district, preventing immediate return travel. Marina's checkpoint is roughly 65 metres from its default spawn; crossing the CBD between checkpoints is a longer exposed journey.

Call `findWorldGateway(zone, playerPosition)` to show an interaction prompt. On a deliberate travel input, call `resolveWorldTransition(zone, gatewayId, playerPosition)` again. It returns `{gatewayId,from,to,spawn}` or `null` for an invalid, remote or wrong-zone request. The caller must also require a living on-foot player, stop held fire/movement during loading and prevent overlapping transitions. Proximity does not automatically teleport the player.

## Engine integration

Keep progression, equipped items and field inventory above the scene's lifetime. Snapshot the relevant health, armor and ammunition before unloading; restore that session state after the new scene is ready. Returning to a zone should reuse its cached loot rolls and picked-up state so checkpoint travel cannot reroll supplies. A scene transition must not award practice completion or reset the player's purchased equipment.

Dispose the outgoing scene, avatar geometry, render listeners and pending interactions before mounting the destination. Display a loading state, then require the normal browser gesture to resume pointer capture if scene replacement released it. Never retain three complete scene graphs merely to make transitions appear instant.

The initial combat adapter can run the existing role-based bots with zone-specific collision and spawns in an endless solo session. The pure catalog alone does not add objectives, schedules for unloaded NPCs, faction simulation, persistence across browser restarts or continuous streaming terrain. Those can be added independently after the travel loop works.

LAN currently has a shared arena contract. Multiplayer travel needs host-authoritative zone membership, world/zone IDs on snapshots, a transition acknowledgement and consistent loot claims. A guest must never switch its local scene while remaining in a Marina authority simulation. Keep arena LAN behavior unchanged until that protocol exists, or have the host move the entire party together with an explicit load barrier.

## Validation

`pnpm exec vitest run src/game/world-zones.test.ts` checks reversible graph connectivity, proximity validation, non-finite input rejection, independent returned spawn state and arrival orientation. It builds all three actual scenes, validates checkpoints, arrivals and encounter spawns at 1.35-metre clearance, then flood-fills with each scene's real collision movement to prove those positions are reachable from the authored spawn. Geometry changes that block a route should fail these tests.


Browser verification: `pnpm test:expedition` uses the running app (Vite port 5175, Chrome debug port 9228) for UI, combat inputs, fullscreen, mobile layout and cleanup. `pnpm test:expedition:travel` uses a temporary engine fixture with declared starting locations and vitals (Vite 5175, Chrome 9224); it checks real seeded pickups, live firing, all checkpoint directions, equipment/vitals/ammo carry, collected-crate persistence and renderer disposal. The fixture does not teleport a live player or alter the permanent Armory. Both browser scripts support origin overrides; see their source headers.
