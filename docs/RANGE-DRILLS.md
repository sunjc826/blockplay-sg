# Range drills and equipment resupply

Every district's field range offers three drills. Choose a drill before entering
or after finishing/resetting; Practice and Counter-fire are independent choices.

| Drill | Targets | Finish |
| --- | --- | --- |
| Classic | The eight lane targets at the firing point, once each; field targets stand all over the district as free practice | Clear the lane's eight |
| Continuous | Up to three active/appearing targets within 180 m of you, replaced indefinitely | Pause, then End drill & view summary |
| 90-second challenge | Up to three active/appearing targets within 180 m of you | Ninety seconds of active play, or end early from pause |

## The field: targets and parking across the district

A district is some five hundred metres across and the lane at the spawn fills
thirty of them. `range-field.ts` plans the rest when a practice range loads:

- **Field targets.** Up to 32 more dummies stand at the sectors' curated
  anchors (`zone-sectors.ts`), one anchor from each sector in turn, clear of the
  lane, the gateways, the resupply box, the gallery wall and the parking places.
  They follow the lane's eight in the director's slots, so a range holds at most
  forty. One further than 260 m from the camera is not drawn.
- **Classic** still counts only the lane (`createRangeDirector`'s `core`): its
  goal, its completion and its reward are the eight, exactly as before. A field
  target pays the usual per-target credits and XP, falls, and stands up again
  eight seconds later, facing you.
- **Continuous and the 90-second challenge** raise their three targets among
  every position within 180 m of the player (`nearbyRangeSlots`, `RANGE_FIELD.reach`;
  the shortest weapon's rounds travel that far), so the drill follows you through
  the map with short and long shots mixed. Where fewer than eight positions are
  in reach, the eight nearest are used. It first drew only from the eight
  nearest, which the owner found dull: every target was close and in the same
  few places. A live target more than 220 m behind you is stood down
  without being counted (`retire`). A drill always opens on the lane.
- **Parking.** A district keeps one Humvee and one helicopter
  (`world-vehicles.ts`); that is unchanged. Up to five sectors far from the
  firing point and from each other get a painted Humvee bay and a ringed
  helipad ten to twelve metres apart, checked with `clearVehicleSpawn`, and marked
  on the map. Once a second the engine looks at each parked, empty hull: if it
  is more than 70 m from the player and a parking place is clearly nearer them,
  the hull is stood there, repaired and rearmed (`reclaimRangeHull`,
  `vehicles.station`), with a notice saying where. A hull that was destroyed
  and has despawned comes back the same way. A hull you are in, one that is
  moving or airborne, and one that left the district with you are left alone.
  The firing point is one of the parking places, and a reset returns both
  hulls to it.

`range-field.test.ts` builds every district and requires at least sixteen field
targets, some more than 200 m from the spawn, and two places each for the
Humvee and the helicopter.

## Passive bots

A third choice beside Practice and Counter-fire replaces the range with real
soldiers who never fire. The engine is built again as a whole-district
free-for-all for one player (`passiveBots` in `createFpsEngine`), whose
simulation environment carries `passive: true` (`arena-rules.ts`): bots move,
take cover, fall and return as in a match, but do not shoot, throw grenades or
fire vehicle guns, and the match has no kill limit, clock, streaks or crate
drop. It takes everything else the district has in Open World, the live props included ([STREET-PROPS.md](STREET-PROPS.md)).
Eliminations pay no credits or XP. There are no dummies, drills, resupply
box, gallery wall or district travel in this mode. A kill goes through the same
feed, death and weapon-drop path as a match, which makes it the quick place to
reproduce those (`data-passive-bots` and `data-arena-kills` on `.fps-game`).

Human-shaped dummies have five armor tiers. Hits use the visible head and
body, and the range marks headshots separately. Dynamic drills
reuse the target positions, the lane's and the field's. A target rises over .45 seconds,
becomes hittable when fully raised, then flips backward when cleared and
disappears 1.8 seconds after the final hit. Its position
cannot be reused for 2–5 seconds, and the director prefers fresh/older positions.
Cleared targets release their movement collider immediately. Positions within
4 m of the player are not selected for new appearances. The
seeded director is independent of rendering; pausing freezes its clock and the
challenge timer. Maps and the AI pilot receive active targets with unique
activation IDs. Clearing a target cancels its pending counter-fire warning.

Each dummy's overhead label shows its armor tier. After a hit it also shows
cumulative hits, last-hit and total health damage, average health DPS, and
separate armor damage. DPS holds at its final value while the dummy is down.
The stats reset after eight active-play seconds without a hit.

The bar under the label is the dummy's health, with a thinner blue line below it for
the armor left, as on the player's own HUD. The line is a share of that dummy's own
armor, so a light and a heavy one both start full; what is spent is dark. A dummy
without armor has no such line.

The HUD shows cumulative clears and either elapsed time or time remaining. Every
elimination retains the existing 20 CR / 25 XP reward. Classic and a fully
finished timed challenge with at least one elimination also pay the completion
bonus; continuous sessions and challenges ended early pay no completion bonus.
Grenade-only clears are valid. Reward IDs remain unique and persisted through
the existing profile ledger. The tutorial and multiplayer/expedition rules are
unchanged. Waves and moving targets are future extensions.

## Crossing between training districts

The HarbourFront–Sentosa boardwalk supports the same physical crossing as Open
world. While playing on foot, walk through the covered wind shelter at the map
edge; no T press is needed. The far side is built while you are within 320 m of the
border, from the start screen on, as in the open world, so on a computer you walk straight on. If it is not
ready yet a loading fade covers the rest of the building; on a phone it covers all of it. Play resumes automatically, retaining the canvas, mouse capture, viewing direction,
held movement and touch stick. Escape or losing focus during loading cancels
automatic resume. Release events during loading prevent stuck movement.

Training also supports occupied vehicles on this link: drive the car through the central boardwalk lane, or fly the helicopter over its canopy. Cross automatically in either direction with hull health, mounted ammunition, motion and your seat retained. Other gateways remain on foot.

Arrival starts a fresh exercise using the same drill and Practice/Counter-fire
setting. Leaving does not claim a completion bonus; already-earned elimination
rewards remain. Health, armor, ammunition and remaining training supplies carry
over without refilling. Practice still uses session-only supplies: it does not
spend saved Armory inventory or carry its free resupplies into Open world.
The equipment box stays at the destination's normal range start. The district
selector follows the crossing; choosing a district manually starts a new session.
Every road of [PASSAGES.md](PASSAGES.md) is crossed this way. The bumboat between Changi and Pulau Ubin runs in training
too: walk to the end of the jetty and press T, or tap the prompt. It carries the same things over, but shows the loading
screen and waits at the range's start panel on the far jetty. Multiplayer, the tutorial and passive bots have no way out.

`node scripts/training-crossing-smoke.mjs` checks the actual GameMenu and FpsGame
with declared entry poses and observation-only HUD/engine exposure. Use Vite on
5197 and isolated Chrome CDP on 9357. It covers desktop return travel, parent
lifetime/picker sync, spent training stock, preserved settings and equipment,
loading interruption, explicit district selection, held/released mobile input
and cleanup without changing the engine or simulation for the test.

## Equipment box

A labelled green equipment box is placed near the range start and marked on the
map. Walk within 3.2 m, with a clear line to it, and press E or tap Resupply.
It works on foot while playing, with no grenade or supply currently in hand.

- Ammunition: restore each carried calibre's reserve to its starting amount,
  counting a shared pool once. Loaded magazines, chambers and reload progress
  are preserved. Reload normally to load the new rounds. Surplus ammunition is
  never discarded, and uncarried guns are not refilled.
- Grenades: top up to two fragmentation and two smoke grenades.
- Utilities: three bandages, one first aid kit, two spare-insert kits and two
  ammunition pouches. Items still use their usual animations and effects;
  insert kits restore the inserts actually equipped.
- Equipment brought from the armory is copied into the practice session. The
  box also restocks those carried consumables up to their starting quantities.
  Repeated interactions top up to the stock level and never stack extra items.

Range resupply is free. Using purchased or box-provided items in a field range
changes only the session's supplies; it cannot consume purchased inventory or
transfer free stock into the armory or an expedition. Reset restores the starting
session kit. Supplies and added rounds still contribute their normal carry
weight. The box supplies infantry equipment, not vehicle repairs or mounted-gun
ammunition. The AI pilot can return for ammunition when all its carried guns
are dry.

## Implementation and checks

`range-drills.ts` owns the seeded lifecycle, activation IDs and clocks.
`equipment-resupply.ts` accepts an extensible `EquipmentStock` definition, so
future stations can provide different ammunition or supply selections.
`range-resupply.ts` owns bounded placement and the procedural box model.
The FPS engine adapts these to targets, damage, inventory, input, maps and the
pilot. The shared completion reward validates each drill's finish rule.

Unit tests cover recycling beyond eight, fixed pool sizes, pause, activation
reuse, eligible positions, clock boundaries, completion payments, shared calibre
reserves, reload/chamber preservation and profile isolation. District tests
check box placement on all nineteen actual maps. Touch tests cover the contextual
action. `pnpm test:range-drills` uses the actual FPS engine for resupply,
consumption, target recycling, classic/timed completion and early termination;
`pnpm test:range-drills:ui` checks the actual player menu and phone resupply
controls. They write screenshots and results to `.cache/range-drills/`. Start Vite and an
isolated Chrome with remote debugging; `FPS_APP_ORIGIN` and `FPS_CHROME_ORIGIN`
override their usual smoke-test addresses.


## The range runs on the match host

The practice range is a solo match with nobody else in it (2026-12-24): one set of rules for hits, armour, blasts, grenades,
knives, vehicles and the Merlion, wherever they are met. What is added to `arena-rules.ts` reaches the range by itself.

- **The host's half.** `range-host.ts` keeps the dummies, their armour and meters, the drill, and shooting back
  (`RANGE_FIRE`). `ArenaEnvironment.range` turns it on and the snapshot carries `range`. A dummy is hit by a soldier's shapes
  and takes exactly what a soldier takes (`range-host.test.ts` compares the two); while it stands it stops people and cars.
  The host waits while its player is in a menu, and so do reloads.
- **The screen's half.** `fps-engine.ts` draws the dummies from the snapshot (`updateRangeTargets`), and `syncRange` counts
  those put down, plays the shots coming back and ends the drill. The gun wall, resupply box, rewards and labels are the
  screen's; whatever they change in the hands is told to the host (`wearRange`, `setFieldSupplies`). Dying ends the exercise:
  nobody gets up until it is started afresh.
- **Crossing a border** is Open World's: `initialVitals`, `checkpointPending` and `restoreVehicleTravel`. A lone driver is a
  whole crew. A standby's host is made after `takeArrival`, so whatever is made before it must run in small yielded steps while
  another district is played: one long step is a visible freeze. Bystanders stand by `district.spawn`, not the arrival, or they
  block the border path. `range-start.test.ts` holds every district's firing point and border arrival to where they were meant.

- **The recruit course** ([TUTORIAL.md](TUTORIAL.md)) is hosted the same way: `onRange` in `fps-engine.ts` is either of them, `practiceRange`
  only the range with its gun wall, resupply, drills and rewards. Its dummies are `bare` (no armour). Skipping a lesson moves the
  player with `placePlayer`, or the host would walk them back.

With both moved, every game has a host, and the engine has no rules of its own for hits, blasts, meals, healing or vehicles.
