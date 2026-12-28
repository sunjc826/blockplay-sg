# Armed vehicles

The district FPS field ranges now give both existing vehicles a mounted gun and a finite hull-health pool. LAN and solo-bot arenas share host-owned vehicles. Expeditions now use the same vehicles with district spawning, delayed replacement and AI car crews; see [open-world vehicles](OPEN-WORLD-VEHICLES.md).

| Vehicle | Health | Weapon | Total rounds | Damage per hit | Interval |
| --- | ---: | --- | ---: | ---: | ---: |
| Utility 01 | 720 HP | Roof GPMG | 240 | 60 | 0.12 s |
| Falcon 01 | 1080 HP | Chin HMG | 400 | 95 | 0.15 s |

Look to aim; hold LMB or the desktop/touch **Fire** button. The gold impact marker follows the actual gun direction, including elevation limits and cover. Shots check the path from the gun mount so a barrel pushed through cover cannot bypass it. Infantry weapon selection does not change vehicle damage or ammunition.

Each hull retains its own ammo and damage when exited or re-entered. Infantry reloads and ammunition supplies do not refill it. Empty guns stop firing; resetting the exercise restores both vehicles.

Bullets, counter-fire, nearby vehicle blasts, and hard collisions damage hulls. A gun round does only a share of its damage to a car's or a helicopter's hull, by calibre (`hullShare`): a quarter for 5.56 and 5.8 mm rifles, carbines, light machine guns and the 9 mm pistol, 40% for 7.62 mm (the roof GPMG included), 60% for the .408 sniper, and all of it from 12.7 mm and the grenade launchers. Blasts and collisions are not reduced. One soldier's rifle magazine leaves a car or a helicopter standing; three or four, from a squad, bring either down. Dragon boats take every round whole. Counter-fire strikes the occupied hull instead of the player. Low-speed contact does not damage vehicles.

The car and the helicopter's wreck collide as the shape they are, turned as they are turned (`vehicle-hull.ts`), and slide along a wall at any angle. People on foot are kept off the same outline. Low obstacles still stop the car: nearly every one of them in the districts is water.

**Running people over** (`runOver` in `arena-rules.ts`): a car hurts an enemy of its driver it hits at more than 3 m/s, by its speed: a bad knock at 30 km/h, death to somebody unhurt from about 45. It goes through armour, counts as the driver's kill, and still does if the driver has just bailed out. The driver's own side is not hurt, only thrown off balance, as with rounds. Whoever is left alive is put to one side of the car, never carried along or left inside it. The range's dummies are knocked about the same way. Bot drivers do this too.

 Damage thresholds are:

- Above 75%: intact.
- 75% or lower: dented panels and scorched paint.
- 50% or lower: heavy damage, smoke and failed lamps.
- 25% or lower: critical damage with smoke and flames.
- 0 HP: a chain of explosions, a burning charred wreck, stopped weapons/drive, and no re-entry.

Destruction is lethal to the crew. The one damaging blast happens where the hull dies: it damages nearby players, targets, and other vehicles with linear falloff and static-cover obstruction. Utility/Falcon blasts reach 9/12 m with 240/320 maximum damage. On the range, wrecks persist until exercise reset; visual flames do not apply ongoing damage.

A wreck keeps its momentum (`stepVehicleWreck`): the blast kicks it upward and sets it spinning, the air barely slows it, and ground friction stops a car at 8 m/s² and a helicopter at 13 m/s². It stops against the same obstacles as a live hull and falls onto the ground or supporting roofs. Contacts at 7 m/s or more throw another explosion, and a helicopter that hits the ground that hard loses its rotors. These crash explosions are presentation only: they deal no damage, and neither does a sliding wreck. Troop trucks and troop helicopters coast the same way. Tumble, cook-offs and crash blasts are drawn from replicated hull state, so guests see what the host does; reduced effects drops the tumble and cook-offs.

The roof gun fires 500 rounds a minute. The host asks twenty times a second, which 0.12 s does not divide, so a round due before the next time of asking goes now and the next is counted from when it was due (`fireVehicleWeapon`). What a player hears and sees is spaced evenly again by `vehicle-shot-pacer.ts`.

The gun has weight (`vehicle-gun.ts`). It swings at up to 160 degrees a second and eases on to its mark: about 0.8 s for a quarter turn, 1.3 s to face the other way. Anything that crosses more slowly than 45 degrees a second it follows exactly. The host swings the gun that fires, and the player holding it swings their own copy the same way, so it answers at once; the ⊕ mark shows where it points until it catches up. Players fire wherever it points, and bots wait for it to come round. With nobody holding it, it turns with the car. The helicopter's nose gun is quicker.

Each round slams the gun back on its mount, rocks the car away from where it points, shakes the view of whoever is aboard, throws a case off the roof and lights the street. A long burst leaves the barrel smoking. None of this moves where the rounds go: seen from inside, the hull does not rock, so the aim keeps still. All of it is off with reduced motion, bar the flash, the light and the cases. The flash is the same fire as other people's guns (`muzzle-particles.ts`), larger; the sound is the carried machine gun's with more below the crack (`mountedTone`).

**The driver's own car answers at once** (`vehicle-prediction.ts`). The host still decides where every hull is, and other people's are drawn a tenth of a second behind it so that they move evenly. The car you drive is moved on your own machine by your own controls, through the same `driveVehicle`, in the frame a key is pressed. Each state from the host replaces that reckoning from the moment it speaks of, what was driven since is driven again on top, and what difference is left is eased out. For a guest the runtime measures how long their controls take to come back (`controlDelay`). A driver who changes seat, or whose car is destroyed, is handed back to the host's word without a jump. Damage, hits and running people over are the host's alone. The helicopter and the dragon boats are not predicted.

**The camera behind the car** (`vehicle-chase.ts`) comes round after the car in a turn, falls back under power and at speed, closes up under braking, widens a little at speed and takes the edge off kerbs. It looks over the roof gun rather than through the back window. A wall brings it in at once and lets it out slowly; a post or a trunk going by does not move it. The player's look stays theirs: nothing re-centres it. With reduced motion it keeps one distance and turns with the car. The helicopter's and the boats' camera is as it was.

**What the car sounds like** (`vehicle-engine.ts`): its engine goes up through three gears, dropping its revs at each, answers the driver's foot before the wheels have caught up, and goes quieter and duller off the throttle. For somebody else's car the foot is judged by how it gathers speed. Anybody near hears a car or helicopter that has someone at the controls, from its own side and by distance. Tyres squeal in a slide or under the handbrake.

**What its wheels throw up** (`vehicle-dust.ts`): dust off earth, less off grass, spray in the wet, and smoke on a dry road only in a slide. The ground is read from the colour it is painted (`tyreGround`), vertex colours included, five times a second. The puffs share the pool of blast smoke, which comes first when it is busy; they thin out with distance and with reduced effects. `scripts/fixtures/wheel-dust.html` shows each kind.

The handbrake (Space) locks the wheels: about 17 m to stop from top speed, and the tail comes out if the wheel is turned. The foot brake (S) is shorter.

All tuning lives in `src/game/vehicle-combat.ts`. Damage visuals preserve the equipped wrap and original transforms for reset. Smoke/fire use a fixed 96-particle pool, explosions share the combat renderer's fixed pools, and neither blocks gameplay rays. This is arcade balancing, not a real vehicle specification.

## Riding together (LAN and solo arenas)

Both vehicles have four seats: driver/pilot, gunner, and two passengers. Press
**E** near a stopped vehicle to claim the first free seat, **V** (or **Switch
seat** on desktop/touch) to move to the next free seat, and **E** to exit once
slow enough and safely grounded. Occupied seats cannot be taken from another
player. The HUD lists every occupant and highlights your seat.

Only the driver controls movement. The gunner aims/fires the mounted weapon;
a driver alone may fire while the gunner seat is empty. Passengers ride and
look around, with infantry shooting disabled while seated. All seats share
the same hull and finite weapon-ammo pool. Seats and ammo are not replenished
by a player's respawn. Damage kills the entire crew if the hull is destroyed.

The host resolves seat requests, collision/movement, gun cooldown/ammo, hull
hits, blasts and deaths. Guests send bounded controls and aim, not vehicle
positions, damage, ammo or occupant lists. Inputs expire after 350 ms to stop
an abandoned control stream. Disconnect/death frees the occupied seat;
reset clears the roster, wrecks, damage and ammunition for everyone. Late
joiners receive current hulls and occupants. Bots remain infantry and do not
autonomously board vehicles.

Vehicle snapshots include seated actor locations, turret aim and shot endpoints.
Remote avatars ride at seat offsets with a seated pose; translucent glazing
makes occupants visible. The field range also offers seat switching for trying
the gunner and passenger roles alone.

Validation: 826 tests, typecheck, production build. Tests include four-way seat
contention, role authority, finite ammo, moving/airborne exit restrictions,
crew destruction, snapshot validation, and a paired host/guest replication test.
Visual browser play-testing was blocked by the cloud browser's workspace
localhost access restriction.
