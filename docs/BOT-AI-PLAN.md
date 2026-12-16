# Bot AI plan

A reference comparison of Blockplay's arena bots with those of Riposte:
Frontline, and a proposed order of work drawn from it. Written 2026-12-16.

Riposte: Frontline is an MIT-licensed browser shooter whose source is public at
`github.com/bendbss/riposte-frontline-source` (snapshot 5.6.0). Its bots were
the prompt for this: classes visibly behave differently, and a bot is both
aggressive and defensive at different moments. Its code is global-state
JavaScript written in French, so the ideas port and the code does not.

Both sides were compared by reading code. Neither game was played to confirm
the behaviour described, so treat each row as a claim about the code.

## How Riposte's bots work

About 2,200 lines of hand-written rules (`src/03-nav.js`, `07-bots.js`,
`07b-tactics.js`, `07d-squad.js`, `07e-humain.js`). No behaviour tree, no
learning.

- **A committed tactic.** Each bot is in one of `roam`, `fight`, `push`,
  `cover`, `flank`, `hunt`, `search` or `mecha`, re-decided every 0.6 to 1.2 s.
- **Sub-modes inside a tactic.** Roam has a pace and a hold; fight picks strafe,
  jiggle, stop or crouch each second; cover is running, hidden or peeking.
- **Overrides above the tactic.** Fleeing a grenade, blinded by a flash,
  startled by an unseen shot, getting unstuck.
- **Decision inputs.** Health, magazine, suppression, fear, allies and enemies
  nearby, whether the target is hurt or reloading, with dice weighted by
  aggression.
- **Class from the weapon.** Each gun carries an ideal range, an aggression
  value and sniper, shotgun and rush flags that feed every branch.
- **Navigation.** A 1 m multi-level grid built from collision boxes at load,
  with walk, climb, drop and vault links. A* over it, then greedy line-of-walk
  smoothing; the body moves through the player's own character controller.
- **Cover.** Points baked from the grid, low (fire over) or high (step out),
  claimed by one bot at a time.
- **Movement safety.** A short probe for walls and drops before any free step;
  a smoothed "how much of my step did the scenery take back" signal; a
  five-level escalating recovery.

## Where Blockplay has more

| Area | Blockplay | Riposte |
| --- | --- | --- |
| Ballistics | Bots lead moving targets and aim up for bullet drop, by rank | Instant hits, no lead |
| Weapon handling | Burst length, cadence and recoil spread come from the gun variant issued | A burst count and a pause |
| Wounds | Field dressings, applied kneeling, interrupted by a hit | Health regenerates after five quiet seconds |
| Spotting | Stance including prone, muzzle flash, flash hiders, recon pings and friendly intel change identification speed | Similar gauge, fewer inputs |
| Squad radio | A bot under fire reports the shooter to its four nearest squadmates | One shared last-contact point per team |
| Player orders | Gather, move, hold, focus, scatter, reinforce | None |
| World | Vehicles, helicopters, lifts, parachutes, boats, swimming, aircraft as targets | Infantry and a mech |
| Structure | Patrol sectors, home leashes, investigation, hardpoint rotation, crate pickup, kill streaks | Lanes, points of interest, a domination plan |
| Navigation scale | Multi-level districts, congestion costs between squads, vehicles as obstacles, graphs baked at build time | One small map, grid built at load |
| Voice | Barks for contact, retreat, healing, incoming | None |
| Combat director | Timed events: artillery, mortars, snipers, raids, supply drops | None |

## Where Blockplay lacks

| Area | Riposte | Blockplay |
| --- | --- | --- |
| Committed tactic | One of eight states, held and re-decided about once a second | None: movement is recomputed every tick from a stateless role function (`think` in `src/game/arena-roles.ts`) |
| Decision inputs | Health, magazine, suppression, fear, local numbers, target weakness | Distance and visibility; health is passed to roles but none reads it |
| Class behaviour | Weapon profile changes cover choice, chasing, flanking, movement style and destination | Roles differ only in distance thresholds, speed and accuracy |
| Cover | Precomputed points, low or high, claimed, with a peek and hide cycle | A four-second dash to one of sixteen sampled points when shot at (`threatCover` in `src/game/arena-rules.ts`) |
| Lost target | Push, flank, flush with a grenade, or search hiding spots | Walk to the last known point; a grenade there if close |
| Field of view | Vision cone with weak periphery and nothing behind | No facing check found, so a bot can identify a target behind it |
| Hearing | Gunshots and footsteps give a guessed position | Only near misses, hits and radio reports |
| Surprise | Startle delay before turning when shot from an unseen angle | Turns at once, limited only by turn rate |
| Pacing | Sprint, jog, careful walk, stop, crouch, slide, jiggle | One speed per role; strafe direction flips on the patrol timer |
| Look before stepping | Probes for walls and drops before strafing or backing up | Steps and lets collision stop it |
| Unsticking | Smoothed blocked-fraction signal, five-level escalation | Only while following a path: under 20% progress for 1.5 s clears the path |
| Personality | Per-bot temperament, grudge against where it died | Rank only |

Smaller differences:

- **Planning pause.** A Blockplay bot stands still while its path is computed.
- **Difficulty.** Blockplay's setting changes accuracy only. Riposte's also
  changes reaction, memory, chase time and how many may shoot the player.
- **Shooter cap.** Both limit how many bots fire at the player. Riposte's
  waiting bots fire wide as suppression; Blockplay's hold fire.

## The pattern

Blockplay invested in simulation fidelity and in the layer above the
individual: who goes where, in what vehicle, on whose order. Riposte invested
in the layer below: what one soldier does in the ten seconds after seeing an
enemy. That lower layer is the gap.

## Proposed order of work

A proposal, not yet agreed with the owner. Each step is usable on its own.

1. **Tactic state per bot.** A persistent tactic re-decided about once a
   second from health, magazine, suppression and local numbers, replacing the
   per-tick role reflex for movement. Aim, spotting and firing stay as they are.
2. **Baked cover points.** Generated alongside the navigation bake, tagged low
   or high with a facing, claimable, with a peek and hide cycle and reloading
   behind cover.
3. **Lost-target behaviour.** Flank to a point that sees the hiding place, and
   search nearby hiding spots, instead of everyone walking to the last known
   point.
4. **Role profiles.** Ideal range, aggression and style flags per role feeding
   the three steps above, so classes differ in what they choose and not only in
   distance thresholds.
5. **Movement feel.** Pacing (sprint, walk, stop, crouch), a room probe before
   free steps, and escalating recovery when blocked outside a path.
6. **Senses.** A field of view, hearing that gives an approximate position, and
   a startle delay.

## Cautions

- Riposte's numbers assume small symmetric maps with a few dozen cover-rich
  metres between teams. Blockplay's districts are larger and more open, so
  cover density, search radii and chase times need tuning here, not copying.
- Blockplay's arena is host-authoritative and shared by vehicles, orders,
  patrol sectors and events. A tactic layer has to yield to standing orders,
  objectives and danger exits the way movement does today.
- Cover queries today share a small mesh-ray budget per tick. Baked points move
  that cost to build time, but district bake time and asset size will grow.

## Open questions

- Any-angle planners (Theta*, Lazy Theta*, navmesh with a funnel) as an
  alternative to smoothing a graph path afterwards. The owner asked to come back
  to this.
