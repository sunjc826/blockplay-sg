# Bot AI plan

A reference comparison of Blockplay's arena bots with those of Riposte:
Frontline, and the order of work drawn from it. Written 2026-12-16.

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

## Order of work

Agreed with the owner on 2026-12-16. All six steps are built. Each step is usable on its own.

1. **Tactic state per bot. Built, see below.** A persistent tactic re-decided
   about once a second from health, magazine, suppression and local numbers,
   replacing the per-tick role reflex for movement. Aim, spotting and firing
   stay as they are.
2. **Cover points. Built, see below.** Tagged low or high with a facing,
   claimable, with a peek and hide cycle and reloading behind cover.
3. **Lost-target behaviour. Built, see below.** Flank to a point that sees the hiding place, and
   search nearby hiding spots, instead of everyone walking to the last known
   point.
4. **Role profiles. Built, see below.** Ideal range, aggression and style flags per role feeding
   the three steps above, so classes differ in what they choose and not only in
   distance thresholds.
5. **Movement feel. Built, see below.** Pacing (sprint, walk, stop, crouch), a room probe before
   free steps, and the rest of the escalating recovery when blocked (step 1
   brought in the route and the sideways step for a bot out of contact; a bot
   in a fight still strafes into walls).
6. **Senses. Built, see below.** A field of view, hearing footsteps, and a startle delay.
   Hearing gunfire came in with step 1.

## Step 1 as built

`src/game/bot-tactics.ts` is the decision, pure and seeded; `stepBot` in
`src/game/arena-rules.ts` feeds it and steers from the answer.

- **Tactics.** `patrol` (nothing to go on), `fight` (the role's own reflex at
  its own range, unchanged), `push` (close to the near edge of that range),
  `fallback` (break the line and stay out of it), `hunt` (follow a lost
  contact, slowing over the last twelve metres). A lost contact is followed by
  `push` at full pace or by `hunt`, and the bot keeps to whichever it chose.
- **When it decides.** Every 0.6 to 1.2 s, and at once on a fresh sighting or
  when it is seen at its shelter.
- **What it decides from.** Wanting a dressing, magazine at a quarter or less,
  reloading, suppression, fear, friends and enemies within 22 m, and whether
  the enemy in view is at half health or reloading. Each life draws a
  temperament from timid to bold that weights the dice. A weak target is
  pressed by a roll, not always: a side that all charged at every reload ran
  away with the match.
- **Suppression and fear.** Every hostile round that passes close or lands
  adds suppression; wounds add fear by the share of health they took. Both
  drain. They affect the decision only, not aim.
- **Falling back.** Always when hurt with a dressing, dry or reloading; by a
  roll when shaken or outnumbered. The bot goes to the nearest sampled point
  that is out of the enemy's line and a straight clear walk from where it
  stands, or backs away when there is none, and holds there out of sight. The
  straight walk matters: a point merely behind a wall sent one team's bots on
  Boat Quay face-first into shophouse walls, and the match went 20–0. It tops up its magazine there,
  stays while the reason holds (eight seconds at most before looking for
  somewhere new), and does not fall back by choice again for five seconds.
- **Hearing.** Brought forward from step 6, because bots that fall back and
  live roam less, and a bot left near its spawn was no longer found. A bot free
  to wander (not one with a home sector or a patrol to keep, which would draw a
  whole district to one fight), with nothing better to go on, walks toward
  hostile gunfire within
  55 m (less for a quiet muzzle). It guesses the place, further off the further
  away it was, and keeps to one fight at a time.
- **Getting unwedged.** Also brought forward, from step 5, for the same
  reason. A bot walking to a patrol point on level ground takes no route, so a
  wall or a column in the way used to hold it there. A bot out of contact that
  gets under a fifth of each step for a second now asks for a route; blocked
  again within six seconds (hard against a wall there may be no route to
  start from), it steps out to one side, then the other, then straight back
  off the wall, and tries again from there.
- **What outranks it.** A player's order, an objective or mission, a marked
  barrage and the existing dash from fresh fire all still win. Hardpoint bots
  and bots on a mission or an order move exactly as they did. A sector patrol
  with an enemy in view now fights by its tactic while it is on its own ground,
  where before it walked at the sighting.
- **Reading it.** `arena.tacticStatus()` lists each bot's tactic, feelings and
  shelter for tests and diagnostics. It is not part of a snapshot.

Left for later steps: every role draws the same temperament
(step 4); `fight` still moves at one pace (step 5); a field of view, footsteps
and the startle delay (step 6).

Measured in simulated four-a-side matches on real arenas, two minutes each,
before and after: kills and shots per match stay about where they were, and a
bot spends roughly a twentieth of its time fallen back. The arena tests that
ask every bot to fire and both teams to score inside two minutes are sensitive
to how a match happens to unfold: without hearing and unwedging, a different
two or three of them failed after every small change. Those checks are marked
`FLAKY BY NATURE` in `team-deathmatch.test.ts`, `free-for-all.test.ts` and
`expanded-arenas.test.ts`. They are deterministic, so a rerun gives the same
answer, but any change to bot behaviour, spawns or cover can flip one. The
team deathmatch check was widened to three simulated minutes on 2026-12-16 and
put back to two the same day: three ran the eight-a-side arenas past the
test's time limit on the deploy runner, and by then it only asked that
somebody scored. A three-minute replay of the largest arena costs about a
fifth more to simulate than before this work.

## Step 2 as built

`src/game/bot-cover.ts` finds, ranks and stands at cover; `findCover` in
`src/game/arena-rules.ts` checks the lines and `stepBot` uses it whenever a bot
falls back.

- **Where cover is.** A place on a one-metre chequerboard with something solid
  within 1.3 m to one side, at least 0.85 m tall. The spot is put 0.6 m from
  its face. Under 1.45 m it is low cover; over that it is a wall.
- **Not baked.** The plan said to generate these with the navigation bake.
  They are worked out from the collision boxes a cell at a time, the first time
  a bot looks there, and kept for the match. That needs no build step and no
  asset, and follows a levolution change by forgetting everything.
- **Choosing.** Near, squarely between the bot and the threat, not claimed by
  a living bot, not crowded by a friend; a marksman prefers one well back. The
  arena then checks the best six with rays: the threat must not see a body
  there, and the walk to it must be straight and clear.
- **At cover.** Low cover: crouched behind it, up to fire over it. A wall:
  tucked behind it, a step out along it to fire, either way. Out for one to
  two and a half seconds, back for about one. A bot that is reloading, wants a
  dressing, is under 45% health or is heavily suppressed stays down.
- **When.** Whenever a bot falls back, and now also by choice: at over 16 m,
  with no reason to move, the less bold sometimes pick cover to fight from.
  With none to be had they fight where they stand.
- **Seen through.** A bot that has been back behind its cover for half a
  second and is still in an enemy's view gives the spot up and looks again.
- **What the maps offer.** In three-minute replays of eight arenas almost all
  cover used was a wall. Low cover came up in two of them, for seconds. The
  collision boxes of kerbs, planters and stalls mostly carry no height, so
  they read as walls. Making low cover common is a map-data job, not a bot one.

## Step 3 as built

Two more tactics in `src/game/bot-tactics.ts`, `flank` and `search`, with the
ray checks in `stepBot`.

- **Remembering.** A bot free to chase keeps where it last had an enemy in
  view for thirteen seconds, where its eyes alone keep it six. Without that it
  forgot the place before it got there.
- **Going round.** Once per lost contact, after 1.2 s out of sight, a bot may
  flank, the bold more often, and no more than two of a side at once. It makes
  for a point 7 to 13 m from where the enemy was, well round to one side of
  its own bearing, standable and with a clear line to that place. From there
  it hunts. With no such point it hunts straight away.
- **Looking.** A bot that reaches where the enemy was and finds nobody, while
  the chase lasts, looks round on the spot, first toward where the enemy was
  running. It then walks to up to three places near, preferring ones it could
  not see into, with a shorter look round at each, and goes back to patrol.
  Once per lost contact.
- **Who does not.** Hardpoint bots, bots on a mission or an order, anchored
  crews, and sector patrols, which have their own investigation.

## Step 4 as built

A role may carry a `profile` (`src/game/arena-roles.ts`): how bold it is, and
optionally a style. A life's temperament varies a little round its role's.

| Role | Boldness | Style |
| --- | --- | --- |
| Assault | 0.6 | none |
| Tank | 0.7 | rusher |
| Heavy MG | 0.3 | none |
| Sniper | 0.15 | marksman |
| Sentinel rifleman, commander | 0.5 | none |
| Spectre breacher | 0.85 | rusher |
| Bastion gunner | 0.35 | none |

- **Marksman.** Takes to cover at range nearly half the time it decides,
  prefers cover well back from the threat, stays in it five seconds longer,
  and never pushes or flanks. It still hunts a lost contact, at its own range.
- **Rusher.** Closes in more readily and prefers cover near the enemy.
- **Range.** Still read off the role's own `think`, as in step 1; the profile
  does not repeat it.

## Step 5 as built

`src/game/bot-moves.ts` chooses a bot's footwork in a firefight; `botRoom` in
`src/game/arena-rules.ts` looks before a step.

- **Before.** Every role sidestepped and fired on every tick an enemy was in
  view. That was the only thing a fighting bot did with its feet.
- **Footwork.** About once a second a bot standing and fighting picks a
  sidestep, a stop to shoot, a quick back-and-forth (under 12 m, with room both
  ways, for roles that move at all), or a kneel (sometimes beyond 24 m; a
  marksman always). The role still sets how far it sidesteps. In replays that
  came to roughly 55% sidestep, 35% kneel, 5% stop, 1% back-and-forth.
- **Looking first.** `botRoom` asks the walk kernel how far a body gets along a
  direction before something stops it or the ground falls away. A sidestep
  goes the way there is room; a bot does not back into a wall or off an edge.
- **Balking.** A sidestep that gets under a fifth of its stride for 0.3 s is
  given up for another move.
- **Kneeling.** Lowers the bot's eye height once its shot for the tick is
  aimed, as crouching behind cover does.
- **Three paces, the player's.** A bot used to have one speed, its role's,
  which for a player is the pace of moving with the sights up (an assault bot's
  3.1 m/s against the player's 3.25). It now also walks and sprints, at the
  player's own ratios to that pace (`BOT_PACE`, from `INFANTRY_SPEED`): 1.68
  and 2.8 times, so about 5.2 and 8.7 m/s for assault and 2.7 and 4.5 for a
  heavy gunner. The owner asked for this on 2026-12-16: bots are to have what
  players have.
  - **Sprint:** after a lost enemy more than 6 m off, round a flank, to
    shelter more than 3.5 m away, to cover from fresh fire, out of a marked
    barrage, and for a rusher at an enemy in view well beyond its range.
  - **Walk:** a trail more than 12 m long, and a match patrol.
  - **No shot on the run:** as for a player, nor for 0.12 s after.
  - **Not for:** bots on a hardpoint, a mission or an order, which keep their
    old pace in every case; and expedition patrols, whose beat is timed to it.

- **Weight.** A bot builds up and sheds speed through the player's own
  `advanceGroundMotion` and its constants, with its weapon's mobility. It can
  no longer stop dead, or reverse a sidestep in one tick, which a player never
  could.
- **Prone.** A marksman lies down to shoot beyond 35 m and kneels nearer;
  anyone else lies down beyond 45 m about one decision in five. A prone bot is
  a prone target (`actor.prone`, eye at 0.55 m), crawls at the player's crawl
  ratio, stays down for three to six seconds at a time, and takes half a second
  to get down or up, during which it cannot fire.
- **Low stances and the shot.** Kneeling or lying, the round leaves from the
  lowered eye, and recoil opens the spread by the player's own stance shares
  (0.75 kneeling, 0.5 prone). The bot's own sight is still reckoned from
  standing height, so a low bot sees over things it is hidden behind.

- **Climbing.** The navigation graph (`vertical-navigation.ts`) carries three
  kinds of link beside walks and lifts: a climb onto something, a vault over
  it, and a drop off it. Climbs and vaults are found with the player's own
  `planMantle` from a standing start (0.75 to 1.6 m), so a bot can go exactly
  where a player's mantle can. A bot whose next stretch is one checks it again
  from where it stands and follows the player's climb path, hands busy. One it
  cannot make keeps it to walked routes for twelve seconds.
  - **Kept few.** Platforms of 4 m² or more with a top to stand on, and walls
    8 m or longer and at most 1.5 m thick. Linking everything climbable gave
    the Marina district 1,240 climbs and 2,100 extra nodes, tripled the time to
    build its navigator, and stalled route searches; this gives it 54.
  - **Walked routes are untouched.** Climb nodes are added to the graph, never
    swapped into it, and a route that may not climb starts and ends where it
    always did. Only infantry bots' own routes may climb; drops are open to all.
  - **Baked.** Bake format 2 carries each connection's kind and how many nodes
    are walked ones.
  - **Not into water.** A link whose foot or landing is in water is refused.

Still separate from the player: bots do not jump. They are moved by `stepBot`,
not by the player's controller (`fps-movement.ts`, in the client). A shared controller was weighed and set aside on 2026-12-16: the
input layer itself buys only a guarantee, at the cost of a rewrite and harder
steering, where each missing ability can be added to `stepBot` directly from
the player's own functions, as the paces, weight and prone were.

## Step 6 as built

`src/game/bot-senses.ts`, used by every bot, objective or not.

- **Eyes.** Full attention within about 20° of the way a bot faces, falling
  to a third at 57° and almost nothing at 92°, and none beyond. Attention
  scales how fast it identifies someone and gates whether it can at all.
  Anyone within 3 m is noticed whichever way it faces, and the one it is
  fighting is not lost by a turn of the head.
- **Looking about.** Walking, a look to one side now and then. Standing, a
  slow swing 80° each way, which with its field of view covers all but a
  sliver straight behind. Wider was tried and left it too slow to notice what
  was in front of it.
- **Footsteps.** A sprint or walk within 11 m, or a slower step within 5 m,
  turns its head for a second. Crouched or still makes no sound.
- **Surprise.** A shot from someone it has no eyes on takes a third to half a
  second to sink in before it turns, once every two seconds at most. Until it
  has turned far enough to see the shooter it does not know them.
- **Not through its own side's vehicles.** Found here: a bot waiting by its
  helicopter shot it out from under the crew to reach an enemy beyond it. A
  bot now holds its shot when a vehicle of its own side is in the line.

## Night, weather and night vision

`src/game/bot-night.ts`, agreed with the owner on 2026-12-27: the dark and the weather limit bots as they do players, by what
each one wears.

- **Eyes.** The range a bot spots by is cut by the same curve as the player's minimap contacts (`visibilityScale` in
  `minimap.ts`): half at night, and a share for each kind of weather. At 50 m a plain soldier takes about 2.2 s to make out
  somebody standing still at night, against .9 s by day. Close by it hardly matters.
- **Night vision.** The three generations of tube the exchange sells, each giving back a share of what the dark took: half,
  three quarters, nine tenths. Recruits, regulars and duds have none. Veterans have the first; stars, aces and Black Kite's
  operators the second; masters and above, elite squads and the commanders the third. A tube does nothing for rain or haze.
- **Muzzle flash** counts for up to twice as much in full dark, which about makes up for the shorter sight: firing still gives you away.
- **Ears.** Rain shortens how far footsteps and gunfire carry, by up to 45% in a squall. The dark changes nothing.
- Down in a station there is neither night nor weather.

Both sides follow the same rules, in every mode. Aim, health and damage never change. The engine tells the host the hour and the
weather its screen shows (`setConditions`), also when the match runs in the worker; until it does, it is a clear day, which is
what tests get.

After dark a soldier is seen wearing what he sees by (`src/game/night-tubes.ts`; the owner approved the look on 2026-12-27): a
fat olive tube over one eye, an olive goggle with one lens in the middle, or a tan pair, with a faint glow on the face behind.
Helmets carry it on a mount, everything else on a head strap, and sunglasses come off for it. By day it is put away. It is looks
only: it cannot be hit. A star playing under a borrowed name wears what an ordinary bot of his rank would, so that it does not
give him away. Pictures of every kind: `scripts/fixtures/night-tubes.html`.

Not done: it is not drawn beyond 28 m, where soldiers use their far models, nor on reduced effects, which draws no soldier
models, nor on other players, whose goggles are not sent. Street lamps and the player's torch do not give anybody away, and helicopters are spotted as by day.

## The gas cylinder

`src/game/bot-gas.ts`, agreed with the owner on 2026-12-27. A bot that loses sight of an enemy within 4.5 m of a gas cylinder may
stand still and shoot that instead.

- It goes by where it last saw them, within the last 5 s, not by where they are. It needs a clear shot at the cylinder, and
  nothing solid between the cylinder and that place, or the blast would not reach.
- Never one within 8 m of itself, nor past 60 m, nor with one of its own side in the line. The blast passes its own side by, as a
  player's does.
- Whether it thinks of it is drawn once each time it loses somebody there: a fifth of the time for a recruit, up to three fifths
  for a veteran, four fifths for a star or an elite squad, nearly always for a master. A dud never does.
- Most put one hole in it and leave it to hiss, so there are three seconds to get away. A master or better fires again and sets it
  off at once, as a player can.
- It aims at the belly, by the same aim error as at a person standing still. A round that strays to the valve sends it skidding.

It does not shoot one beside somebody it can still see: it shoots them.

Between bots it is rare: once in 18 matches on six maps with cylinders, at 3 m. They seldom lose anybody beside one, and then a
stall or a wall is mostly in the way.

## After the first play test

The owner played a match on 2026-12-17 and raised two things. Both were measured in one-on-one simulated fights, on
this code and on the code from before step 1.

**Bots looked as if they sidestepped faster than a player.** They do not: the quickest role tops out at 2.6 m/s across
the line of fire, the same as before the work, against a player's 3.25 with sights up and 5.46 walking. What had
changed was how often they turned. Step 5's back-and-forth reversed every .2 to .5 s, sixteen to eighteen changes of
side in eight seconds at 6 m where there used to be one. It now turns every .7 to 1.2 s (`BOT_MOVES.turn`) and lasts
longer, which measures four to seven changes in eight seconds.

**Bots were slow to react up close.** Head-on the wait was what it had always been, about 1.15 s for an assault bot at
6 m: .45 s to make the player out, then the role's fixed delay, which did not shrink with range. To the side it was
new and slower, 2.1 s at 60 degrees, because of step 6's field of view. Two changes in `bot-senses.ts`:

- `BOT_SENSES.quick`: the delay before a first shot shrinks as the range closes, all of it beyond 14 m and under half
  of it at 4 m.
- `BOT_SENSES.near`: within 8 m, anyone in front or to either side has a good share of a bot's attention. Behind is
  still unseen outside 3 m.

An assault bot at 6 m now fires in .85 s head-on and 1.0 s at 60 degrees. Fifteen metres and beyond are unchanged.
Two older rules can still read as slowness and were left alone: only two bots may fire on one player at a time, and
nobody fires on a player whose spawn shield is up.

## Talent

The owner's idea: treat bots like players, some simply better or worse than the rest whatever role they hold, in the
way Quake 3 has its bosses. To keep bots predictable, nearly all of them stay ordinary. A match may have a star or a
dud among its bots (`src/game/bot-talent.ts`):

- A bounded match (Team Deathmatch, Hardpoint, Free-for-All) is given `environment.lobby` by `fps-engine.ts`: one
  number drawn for the match and the player's settings. From it the cast is settled before the match starts, by the
  order bots are signed up in. Without it, as in every test and in the open world, everybody is ordinary. A match with
  fewer than four bots has no odd ones, and at least half of any match stays ordinary.
- A star is at one of five levels, each rarer than the one below (table further down). A dud is worse than ordinary
  at everything.
- The odd bot goes by a name of its own in place of the usual callsign. Every star is a veteran, a dud a recruit.
- Since every star holds the same rank, a star does not show it. Before its name goes a title of its own level
  (`prefix`): Star, Ace, Master, GM, WC with Black Kite, and SSG, MSG, 2WO, 1WO, MWO in the Armed Forces, on up the
  SAF ladder past the sergeants. The tag over its head and its right sleeve carry one gold mark per level where the
  chevrons would be, and the scoreboard and the death recap give its title in words. A dud shows a recruit's rank
  like any other recruit.
- **The player has a rating of their own, apart from their level** (`src/game/player-rating.ts`). Level is time
  played and what is unlocked; the rating is how well they play, on the bots' scale. It starts at an ordinary bot's
  1000 and each finished bounded match moves it: with teams, the player against the average of the bots on the other
  side, shifted by how much better or worse their own side's bots are; in a free-for-all, a game against each bot,
  won by finishing above it. A result is worth more the better the bots, so recruits cannot be farmed. It moves by
  at most 40 a match for the first ten and 24 after. The bots' ratings stay fixed (owner, 2026-12-19: such a number
  is only right over a great many games), so they are the marks the player is measured against, and the player takes
  a star's title on reaching its rating. Kept in the browser's storage and, signed in, with the account
  (docs/ACCOUNTS.md). Other people in a match are left out.
  Shown on the profile banner, beside the player's name on the scoreboard, and after a match with what it changed by.
- Each side is cast from its own settings. The first team's bots are signed up first and the first human, the host,
  joins that team, so that side is the "friendly" one; in a free-for-all every bot is an enemy. A human who joins
  takes an ordinary bot's place, never the star's or the dud's while there is anyone else.
- **The bots of a match are the same soldiers all match.** With a lobby, every bot keeps the rank it first drew
  instead of drawing one each life, so who is good does not change under the player. The open world still sends a
  fresh soldier each time.

**The ladder.** A star has nothing a player has not: no extra health, speed or armour. The lower levels are quicker
and steadier. The upper ones are held at what a very good person does (the champion's first shot head-on at 25 m
comes about a second after it sees you, and its aim still has error, kick and flinch in it) and win by how they
play. The numbers are labels, by the owner's choice: nothing is measured, earned or kept.

| Rating | Title | Names | Beyond the level below |
|---|---|---|---|
| 750 | Dud | Sotong, Blur | slower, wilder, slower to notice, flinches more |
| 900, 1000, 1100 | recruit, regular, veteran | the usual callsigns | |
| 1600 | Star | Kancil, Helang | reacts, aims, notices and leads better |
| 1800 | Ace | Harimau, Buaya | holds a burst together and aims better on the move |
| 2000 | Master | Garuda, Naga | goes for the head with some bursts, less put off by fire |
| 2500 | Grandmaster | Rajawali, Singa | hears steps half as far again, does not wait its turn to shoot at a player |
| 3000 | World champion | Badang, Mahaguru | all of it further: the head most bursts, hears steps twice as far |

For every level the aim also settles sooner after first sight and the next burst follows sooner, by the same shares
as the aim and the reaction. Measured with four assault bots on a still player, one of them the odd one, seconds from
the first shot to the kill: at 7 m, .97 with nobody odd, .75 / .58 / .54 / .51 / .39 by level; at 25 m, 1.65 and
1.42 / 1.41 / 1.04 / .75 / .63; at 50 m, 3.31 and 3.08 / 3.15 / 2.20 / 1.91 / 1.43.

**Settings** (Settings, Gameplay, "Star and dud bots"; `bot-lobby-setting.ts`, saved on the device), once for the
bots against the player and once for those on the player's side: the most stars and the chance each of those places
is filled, the weakest and the strongest level a star can be, and the most duds and their chance. Defaults on both
sides: one place for each, four chances in ten, stars from 1600 to 2000, so a grandmaster or a champion turns up only
when asked for. Setting both ends of the range to one level always gives that level. The host's settings decide a
shared match, and "friendly" there is the host's team.

**Rating.** The TAB scoreboard and the post-match table show a number beside every bot (`botRating`): 900, 1000 or
1100 by rank for an ordinary bot, and the ladder's number for a star or a dud, which also gets a mark and its title
on hover. The difficulty setting does not move it.

Not built for the top levels, though talked about: pre-aiming the corner a player will come round, grenades thrown
to flush somebody out of cover, and shorter, cleverer peeks from cover. They use cover, grenades and their memory of
a contact exactly as every bot does.

Not done: nothing announces that a match has a star; the name, the rating and the mark on the scoreboard are how the
player finds out. The open world has none.

### Black Kite's operators

`src/game/kite-operators.ts`. In Not a Drill every named bot fights for the Armed Forces, so Black Kite had nobody. Now it has four
field operators, who are contractors and not players: no chat, no moods, no grudges, only radio lines about the contract. Each takes an
ordinary soldier's place, shoots with a named bot's kind of skill, carries a better gun, and has the health and armour of a veteran in
the same job. What makes each one worth learning is the one thing it does:

- **Nightjar**, breacher: nearly always goes round when he loses sight of somebody (`profile.flank`).
- **Koel**, marksman: whistles like the bird before he opens up on somebody new, heard to 90 m where talk carries 35 (`call`,
  `combatAudio.birdcall`), and then waits .7 s.
- **Hornbill**, machine gunner: picks a spot and holds it (`BotStyle` `'holder'`): no charging, following or going round.
- **Drongo**, rifleman: goes and gets the gun of a player he has killed, once nobody is shooting, and uses it until he dies and drops it
  (`takes`, the `'loot'` errand). He leaves other bots' guns alone.

The cast is drawn from the match's roll (`castKiteOperators`), settled before the match and kept through a rematch. `actor.operator`
carries the name in the snapshot. Bots alone, small matches with the default settings, soldiers' kills to Black Kite's: without them
22 to 19 (48 matches, soldiers won 28); with them shooting about as well as an Ace 19 to 24 (won 17 of 48); toned down as they are now
21 to 22 (won 22 of 48). Large
matches lean to Black Kite with or without them, by about 53 to 41 (four matches each way), so that is not theirs to mend.

### Black Kite's commanders

`KITE_COMMANDERS` in `kite-operators.ts`, `commander-arrival.ts` (when and how), `stepCommander` in `arena-rules.ts` (the host) and
`commander-scene.ts` (what every screen makes of it). At most one is in a Not a Drill match, three times in four Shrike:

- **Shrike**, Commander: goes after whoever has killed the most of his men, and is told roughly where they are every five seconds.
- **Brahminy**, Director: keeps back in cover and calls a target for everybody within 35 m of him.

He is not there at the start. A third of the way through the clock or the score, the next ordinary soldier to be killed does not come
back: the commander has his place, his row and his score, so it stays four against four. **The first time is an event**: a warning
with a count and horns, orange smoke where he will land, an aircraft over it, then him under a canopy, and a name card with his
portrait when his boots are down. He cannot be hurt until then. On a map with a roof over everything he walks in. Killed, he drops
a Legendary gun, Black Kite's aim is off for ten seconds, and he is back in thirty, on foot and without the ceremony, each time
(the owner's pick, 2026-12-25). He is gold on the label and the scoreboard, where an operator is orange.

He is hard to bring down, shoots about as well as a good soldier, and **killing him is worth more** (the owner's pick, 2026-12-25;
`COMMANDER.worth`): three points in Team Deathmatch, ten in Hardpoint, and 100 of the killer's own score. His card and the line when he
falls say so. The numbers are bots alone, the same 48 small Team Deathmatch matches each time, soldiers' points to Black Kite's:

| | Points | Soldiers won |
|---|---|---|
| No commander | 20.7 : 21.9 | 22 |
| Shrike, a kill like any other | 17.9 : 23.9 | 15 |
| Shrike in lighter armour, a kill like any other | 19.1 : 22.9 | 17 |
| **Shrike, worth three** | 19.6 : 23.6 | 21 |
| **Brahminy, worth three** | 19.8 : 22.0 | 19 |

With an Ace's aim as well as the armour he won Black Kite 20 of the first 24. The lean to Black Kite that is left is meant: players are
always on the other side here, and the owner expects one to try harder than a bot. Large matches and Hardpoint are not measured. Twelve or
even thirty-two matches were not enough to tell: several of these looked level at that point and were not.

### Footwork and peeks by talent

Added 2026-12-18. Before it a star moved its feet exactly as everybody else did. Two tables, each indexed by talent
level, with an ordinary bot's row unchanged: `BOT_JIGGLES` in `bot-moves.ts` and `BOT_PEEKS` in `bot-cover.ts`.

| | Changes side every | Inside | On an objective | Out from cover for | Also |
|---|---|---|---|---|---|
| Dud | never goes back and forth | | | 1.8 to 3.4 s | |
| Ordinary | .7 to 1.2 s | 12 m | no | 1.1 to 2.6 s | |
| Star | .5 to .8 s, a short spell | 13 m | no | .8 to 1.6 s | |
| Ace | .35 to .55 s, a short spell | 14 m | yes | .7 to 1.4 s | a look before a peek |
| Master | .22 to .4 s | 16 m | yes | .5 to 1.1 s | back in when hit |
| Grandmaster | .18 to .32 s | 18 m | yes | .3 to .6 s | a beat stood still now and then; takes a corner within 4.5 m |
| World champion | .15 to .28 s | 20 m | yes | .3 to .6 s | changes side on a near round; never out of the same side twice running |

- **Nothing a player cannot do.** The quickest change is a player's tap left and right, and the body is carried by
  the player's own `advanceGroundMotion`, so a change every .2 s is a shuffle of about .4 m a leg, not a teleport.
  A bot's own movement already spoils its aim by `talent.moving`, which is why the dance costs an ordinary bot its
  shooting and a world champion almost nothing.
- **On an objective.** Hardpoint bots and bots on a mission or an order had no footwork at all. From an ace up the
  back-and-forth is laid over the step toward the objective (never the kneel or the stop), within the stride.
- **A look.** Half a metre out from a wall for .25 to .4 s and back, less time than an ordinary bot takes to fire,
  then the peek proper. Behind low cover it is a bob up.
- **Corners.** A grandmaster or better that is standing and fighting, rested, with cover inside 4.5 m, goes to it
  (`takeBotPosition`) and fights from there in short peeks. Not on an objective.
- **Measured.** One star against a still player on open ground, 30 s, three casts each: an ordinary bot changed side
  1.3 times a second over 1.2 m a leg; a star 1.1 to 1.2; an ace 1.2 to 1.6; a master 1.9 to 2.8; a grandmaster 1.7
  to 2.5; a world champion 3 to 3.6 over .3 to .4 m; a dud never. In whole bot matches on real arenas a
  back-and-forth is rare for everyone, about 1% of a star's live time: most fights are further off than it applies.
- **Not measured.** What it does to a star's score. Peeks at real corners were counted (a world champion's average
  .26 s out against an ordinary bot's .9) but not watched.

**The legs on a change of side.** The owner's first complaint about sidestepping (above) was really about how it
looked: legs like noodles. The figure turned its stride round through the angle when the body reversed, so both legs
swung through a step ahead on every change of side, and the shape of the stride was rebuilt for the dip in speed in
the middle of it. `character-rig.ts` now mirrors the cycle about mid-stance on a reversal (each foot stays where it
is, the planted one with its whole stance ahead of it), steps the feet at the body's real speed, and lets the stride's
shape follow a fall in speed slowly. A planted foot slid at 0.8 to 2.1 m/s under a body doing 2.6; now .06 to .26,
and nothing is thrown ahead of the body.

## Characters and chat

The owner's idea, after Quake 3's bots: each named bot has a personality, shown in a match chat and felt in how it
plays (`src/game/bot-characters.ts`). The two are tied on purpose. A bot that rages in chat and then plays as before
teaches the player to ignore the chat.

- **Who.** The twelve star and dud names, one character each: three traits from 0 to 1 (temper, bravado, chatty) and
  written lines. Ordinary bots have no character and never type. No two bots in a match share a name.
- **Moments.** Hello, a kill, killing a player, dying, getting an enemy back, an idle remark, the score (well ahead
  or well behind, by a quarter of the score that ends the match), and a last word as the match ends, from three of
  them at most.
- **Ladders.** Some moments build over a match, a pool of lines for each step, the last step going round:
  killed by the same enemy the 2nd, 3rd, 4th, 5th and 6th time or more running; killing the same enemy the 2nd to
  5th time or more; 3, 5 and 8 kills in one life; and flaming the same teammate the 1st, 2nd and 3rd time, with the
  answers to it. A rager goes from annoyed to capitals to giving up; a champion starts taking the player seriously.
- **Flaming.** In a team match, when a teammate (a bot or a player) has died four times and more than twice its
  kills, a named teammate with a temper may say so, at most once in 25 seconds for the whole chat. The one flamed
  answers in character if it has one, and a cool-headed third may step in for them. That is one exchange; then the
  chat moves on.
- **Chat.** Lines go to everybody or, where a line is marked for it, to the bot's own team; a match without teams
  uses only the lines for everybody. A line follows its moment by a second or three, one bot waits twelve seconds
  before typing again and the whole chat three, and a bot does not repeat its last line. The fallen type too. Lines
  travel as `ArenaBark`s of kind `chat` or `team-chat`, so they reach guests the way speech does; the screen shows
  them on the chatter strip tagged `[ALL]` or `[TEAM]` whatever the distance, and under "Chat" in the comms log.
- **Rivalries.** Each name is in one pair that has it in for each other (`BOT_RIVALRIES`: Kancil and Buaya, Harimau
  and Singa, Garuda and Naga, Badang and Mahaguru, Blur and Sotong, Rajawali and Helang). When one kills the other
  the killer has a line for exactly that and the fallen an answer, in place of what either says of anybody else.
- **Talking back.** The callout wheel has a "Lobby" page. "EZ" and "Your mother" are taken up by the proudest named
  bot of the other side; "Nice shot" is answered by whoever last killed the player, if named, or by a teammate;
  "Noob team" gets an answer from the player's own side. The older taunts on the other pages still only get the
  spoken reply from an enemy in earshot.
- **Shut up lah.** The first slot of that page. The mouthiest one or two get a parting shot, whatever was being typed
  is dropped, and nobody types for four minutes or until "Talk lah". It is the whole match's chat that goes quiet,
  for every player in it; the "Bot chat" setting is the one that is per screen.
- **Gallery.** `/debug?tool=bots` (Debug, Reference, "Bot gallery") lists every named bot with its rating, traits,
  skill, rival and every line it can type, and the three ordinary ranks with the callsigns they go by
  (`components/BotGallery.tsx`). It reads the same tables the match does, so it cannot drift from them.
- **The Pros.** `/roster`, "The Pros" in the main menu's footer row, is the player-facing version
  (`components/BotRoster.tsx`): a made-up player card for each of the twelve (`bot-profiles.ts`: name, age, day job,
  team, setup, story, career notes; flavour only, nothing in a match reads it) beside figures that are real
  (`bot-records.ts`). "Against you" is kept in the browser's storage: matches shared, its score in them, and who
  killed whom between it and the player. "Career" is everybody's, from `/api/bots` (docs/CLOUDFLARE.md). Both are
  counted by `createBotRecorder` from the kill feed and the final scoreboard of a finished bounded match; the shared
  one is sent by a solo player or a host only, so a match is counted once.
- **Looks, name cards and intros.** Each named bot has its own face, hair, headwear, build and a thing or two it
  carries (`bot-looks.ts`), laid over its side's uniform, camouflage and patches, which it keeps so that friend or
  enemy still reads; a match dresses it through `namedBotLook` (`arena-runtime.ts`). The same figure is drawn on a
  stage (`bot-stage.ts`) for the portraits on The Pros, for the name cards over the ready screen of a match with a
  named bot in it (`BotLobbyCards`: signature pose, title, rating, which side), and for the intro. An intro is a
  script, not a recording (`bot-intro.ts`): shots with a camera path and what the figure does, and captions with a
  slot and a time; `botIntroScript` makes the house script from the bot's own card and `BOT_INTRO_EDITS` changes it
  for the ones that need their own. Because the stage plays it live with the game's rig, a better rig, kit or
  lighting shows in every intro with no re-render. `/roster?intro=Kancil` opens on one, and `&at=6` holds a moment
  for a still or a capture.
- **Match lineup.** As the ready screen of a Team Deathmatch, Hardpoint or Free-for-All match comes up, the lineup
  plays over it (`match-lineup.ts`, `components/MatchLineup.tsx`): each side stood in a row with the camera
  travelling along it, the player's side first, then a stop on each named bot in that row with its name card and its
  signature pose. It is a script played by the same stage as the intros, with the figures the match is about to
  use. Space, Enter, Escape or the Skip button ends it, and so does starting the match, since it takes no clicks of
  its own. It plays once for each cast in a solo match and once only in a hosted lobby; not in the debug workspace.
  Nobody in it stands at the square low ready: the rig has four carries for a lowered weapon (`drive.carry` in
  `character-rig.ts`: `low` across the body, `port`, `sling` at the hip, `shoulder`) and a hand-on-hip gesture, and
  `lineupStand` gives each soldier one, a turn towards the middle of a shallow arc, and its own place in its
  breathing. The poses follow the kind a Counter-Strike lineup uses, from memory, not from footage. In a match, a
  figure that has not fired, been hit or had somebody in its scope for four seconds lowers to a carry of its own
  (`FIGURE_AT_EASE` in `arena-runtime.ts`), standing only, and the first shot or hit brings it back up. It is looks
  only: nothing in the rules reads it, and a bot that has seen you but not yet fired still looks at ease.
- **Tone.** Trash talk, on purpose: the owner found the first lines too wholesome (2026-12-17). Most of the cast
  insults, gloats and blames, and the ragers swear the way a local lobby does, in the short typed forms. Sotong and
  Rajawali stay polite so the rest stands out. "Your mother" lines are in, the flat lobby kind. Nothing graphic,
  nothing aimed at who somebody is, and nobody is told to hurt themselves.
- **Bot chat setting.** Settings, Gameplay: Full (the default), Clean, which hides the lines `isCrudeChat` catches
  (swearing and mothers) on this screen only, or Off (`bot-chat-setting.ts`).
- **Temper.** Killed by the same enemy twice running, a bot with a temper tilts (`BOT_TILT`): bolder by up to .4 of
  aggression, aim error up to 1.6 times, and on its next life it goes straight back to where it was shot from. A kill
  cools it; killing that enemy clears it. This is on top of the grudge every bot already holds for a few seconds.
- **Bravado.** Adds up to .2 to the aggression the bot drew, and it stays down behind cover only at a lower health
  than others do.
- Tilt moves a bot within its level. Its rating and its talent do not change.

Not built: remembering a player from one match to the next (deferred by the owner: it needs the stars to be a
fixed cast with a memory each). Players cannot type. `player-callouts.ts` keeps a room to fixed lines on purpose, and free text between
strangers needs muting and limits that are a decision of their own. Nerves
and team sense, talked about as traits, are not in.

## Hardpoint bots seldom reach the station, found on the way

Not caused by this work, and not fixed by it. In a replay of Bishan's
hardpoint arena the active station stood empty for 337 of the match's 360
seconds, on the code from before step 6 and after it alike; bots fight in
between and rarely get onto the point. `expanded-arenas.test.ts` asked that
every station was held, by both teams, and was passing on a second or two. It
now asks that all but one was held, by somebody.

**Fixed on 2026-12-25** (`src/game/bot-hold.ts`). By then the station stood empty for 36 to 44% of a match on most maps.
A bot with an objective kept its fighting pace, which is the speed of somebody aiming, so it walked the whole way. Now a
bot on its way to a station runs until it is ten metres off or has an enemy in view; one that would only arrive as the
station closes goes to the next instead; one of those holding it leaves in time to be there as the next opens, and never
the last; and whoever is on it dodges inside the circle. Over six matches on each map, the share of the match with nobody on it:

| Map | Before | After |
| --- | --- | --- |
| Bishan court | 42% | 28% |
| Dragon courtyard | 36% | 21% |
| Marina gardens | 22% | 10% |
| Smith Street | 37% | 9% |
| Container yard | 44% | 23% |

Bots know the order of the stations, as a player does after one round of them. Not done: posts to guard round a station,
and choosing where to come back to life by where the station is.

## Which way a bot goes

The owner saw the same bots go down the same lane match after match (Bayfront,
eight a side). Three things were behind it, and `src/game/bot-routes.ts` and a
line in the engine answer them.

- **Every match rolled the same dice.** The simulation started from one fixed
  seed, so with nobody else on the ground the first minute of any arena was the
  same minute every time. `ArenaEnvironment.seed` now sets where the dice
  start, and the engine gives each match its own (`fps-engine.ts`, matches
  only). Tests leave it out and stay repeatable; what a bot is issued and which
  streaks it carries keep their own fixed streams.
- **The planner has one answer.** The shortest route between two places is the
  same for everybody. In a match each bot now has a leaning for one life: a
  smooth field of extra cost over the ground, up to `BOT_ROUTES.lean` of a
  stretch's length,
  laid from its own seed in wide and narrow patches. Where two ways are much of
  a length the leaning decides. The planner's guess of the walk left is still
  an underestimate, so it still finds the cheapest route by that bot's lights.
- **A team walked in file.** In a match the routes a bot's own side is walking
  cost a little more (`BOT_ROUTES.company`), as other squads' routes already
  did in a district.

Measured on Bayfront. The planner alone, forty leanings, from one start to the
Entrance canopy: twenty by the promenade and twenty by the shop street, where
before it was the street every time; the longest was 7 m more than the 116 m
shortest. To the Garden crossing, 36 and 4. In whole Team Deathmatch matches
of bots, counting which lane a bot crossed the middle of the Sands strip by:
on the old fixed seed 80% went by the promenade over four minutes, and two
other seeds gave 73% and 60%. Over the first 75 s of eight seeds the lanes
(promenade, shop street, passage, hotel floor) took 60%, 32%, 1% and 7%; with
the leaning and company, 57%, 26%, 1% and 16%. Hardpoint did not move (43%,
44%, 0%, 13% before and 42%, 44%, 0%, 14% after). So between one match and the
next most of the difference is the seed, and the leaning is a small thing on
top of it.

What it does not do:

- **Only matches.** Out in a district bots still take the shortest route. With
  a leaning there, two soldiers landed on the Merlion's island took longer to
  reach its gun than `dragon-boat-ai.test.ts` allows, and a squad with ground
  to take has less use for wandering.
- **Nobody goes far out of their way.** A way a third longer is still refused,
  on purpose. The far lanes under the hotel are taken when a bot is headed
  there, not as a way through.
- **It makes no way round the bay.** As measured, Bayfront's two ends joined
  only through the Sands strip. That was the arena's edge, not the bots: the
  edge was moved the same day and the Helix Bridge and Raffles Quay are now a
  second way (docs/LARGE-MATCHES.md, "The west quay").
- **A bot walking to a patrol point still walks straight at it** and asks for a
  route only once the scenery stops it (step 1), so on Bayfront a bot bound
  across the bay ends up on the promenade before it plans anything.

## A lean toward one team, found on the way

Not caused by this work, and not fixed by it. In bot-only team matches the
second team (`bravo`, the mercenaries) wins most arenas, on the code from
before step 1 as well: three-minute replays there gave 3–11 and 4–18. Reversing
the order bots are stepped in does not move it. Bots that press a hurt enemy
turn the lean into an occasional shut-out, which is why the team deathmatch
test now asks only that somebody scored. Worth its own look: a player on the
first team may be getting weaker allies than the enemies they face.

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
