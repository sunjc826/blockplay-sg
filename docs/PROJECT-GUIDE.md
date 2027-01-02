# blockplaySG project guide

[Back to README](../README.md) · [Play the public demo](https://blockplaysg.fun/)

Physical structure architecture and expedition compatibility: [Structures](STRUCTURES.md).

## Game modes and controls

### Recruit tutorial

Choose **Tutorial** on the main menu for an eleven-lesson obstacle course using
the real movement and weapon controls, followed by a guided store orientation.
It uses issued practice gear, has no incoming fire and leaves your profile intact.
Pause to skip a lesson or restart. **Tour store** in the Store header replays the
six-stop equipment tour. See [tutorial details](TUTORIAL.md).

### Regional exploration

Select any of the twenty-three districts to open its walk/drive world. The Singapore locator highlights your selection; each region has a local minimap. [Districts](DISTRICTS.md) lists all of them with their stamp counts and provenance.

The original three give a sense of scale:

| Region | Approximate game extent | Collectible stamps |
| --- | --- | --- |
| Marina Bay | 435.6 × 369.6 units | 14 |
| Queenstown | 520 × 424 units | 8 |
| Raffles Place | 580 × 399 units | 11 |

Marina includes waterfront landmarks, gardens and road circuits. Queenstown includes HDB blocks, void decks, shops and an elevated station. Raffles Place includes office towers, plazas, shophouses and riverfront streets. The other twenty each have 11 stamps.

- **Walk:** click the scene, use WASD to move, drag to look and Shift to run.
- **Drive:** W/S accelerates or reverses, A/D steers and Space brakes.
- **Car camera:** drag to orbit without steering. While moving, releasing the drag gently returns the camera behind the car; parked views stay where you leave them.
- **Stamps:** approach orange rings to collect them. Switching Walk/Drive preserves stamps; resetting or leaving the region clears the session.

Water and buildings block movement. Layouts are deliberately compressed and handling is arcade-style. Distances are game coordinates, not surveyed distances. Playing these worlds makes no Google API requests.

### Touch controls

On a touchscreen — anything the browser reports as a coarse pointer, plus any
session you start with a tap — every 3D mode draws its controls over the scene
instead of below it:

- **Left stick** moves. It is analog, so a half-pushed stick walks at half pace,
  and pushing it out to the ring runs (or boosts a helicopter). The base is
  planted wherever your thumb lands inside the left zone.
- **The scene looks.** In the FPS modes there is no look stick: dragging
  anywhere the controls are not turns the camera, which is what a phone shooter
  does and what frees the right side of the screen. `dragLook` gives a dragged
  pixel the gain a thumb needs — unscaled it would take three swipes of a
  portrait phone to turn round — and aiming down the sights still halves it.
  The walk/drive districts keep their second stick, because ORBIT on a chase
  camera is not the same gesture.
- **FIRE** can be held and slid: the same thumb keeps the trigger down and goes
  on aiming, which one thumb otherwise cannot do. A press is buffered for
  `TRIGGER_BUFFER` (.18 s) in the engine, so a tap released before the next
  frame, or landing in the last round's cooldown, still fires one round.
- **The right thumb has a shooter's pad**, laid out as Call of Duty: Mobile and
  PUBG Mobile lay theirs so a player's hands already know it: FIRE raised off
  the corner where the thumb rests, aim above jump on the screen edge to its
  right, crouch and prone along the bottom corner, reload a short reach to its
  left, and a worn vision device above reload. `padSlot` maps each action to a
  named place and the stylesheet draws the places from button, gap and trigger
  sizes, so the same pad redraws smaller on a short screen; a mounted vehicle
  reuses the places for its own actions (seat, boost, climb or brake, descend)
  and drops the stance. Crouch is a latch, not a hold; pressed during a run
  it slides, and a slide that comes up into the run lets it go. On foot the run
  is a marked circle above the stick (`SPRINT_ZONE` in `touch-controls.ts`),
  shown while the thumb is down: dragging into it starts the run, stands a
  crouch or a prone body up, and the run holds while the stick stays forward.
  Vehicles and the region worlds still run at the stick's rim. The buttons are
  icon-only, so the names live on the elements for screen readers. Weapons
  switch on the slider in the top-right corner and supplies on the belt.
- **Every button answers touch-down from any finger** (`tapProps`), because a
  phone sends a click only for the first finger, and the left thumb is usually
  on the stick.
- **Contextual actions are a prompt**, in the middle of the screen, and only
  while they can be pressed: entering a vehicle, picking up a crate, crossing a
  checkpoint. They are not pad buttons because a button that came and went as
  you walked would move its neighbours under your thumb. The prompt says what
  it does rather than which key a keyboard would use.
- **The menu** has the top-left corner, out of both thumbs' way: it is not a
  combat control, and a mis-hit there costs the round rather than a magazine.

Entering a mode by touch skips pointer capture entirely, and the round pauses if
a real mouse shows up, so a convertible can switch either way mid-session. The
button bar below the scene still carries every command for keyboard and
assistive-technology users, and it is hidden only in immersive fullscreen, where
the overlay already covers the same ground.

Immersive fullscreen on a phone is all scene: every bar that sits below it on
the page — the loadout, the message line, the progression summary and the AI
pilot controls — is hidden, and the comms log stands aside while the start or
pause card is up rather than covering the button on it. The pilot controls stay
on that card, so fullscreen reaches them through the menu.

`index.html` asks for `viewport-fit=cover`, so an immersive screen would
otherwise run under a status bar, a notch or the home indicator. The immersive
shell pads itself by `env(safe-area-inset-*)`: the scene is a flow child and
moves in with the HUD inside it, while the toolbar and the comms log — which
are positioned against the shell, whose padding box padding does not move —
carry the inset themselves. The thumb layer insets itself already, so inside
the padded shell it drops back to plain margins rather than counting the same
notch twice.

A landscape phone has around 350px of height for badges, vitals, a minimap, the
ammo block, a callout and two control clusters, so some of it stands aside
there: the scrollable comms log (the callout already carries the line that just
arrived), the expedition's sector label (the badge row names the district), and
the mouse-capture chip, which answers a question a phone does not ask. Portrait
keeps the log and stacks the sector between the vitals and the map.

`pnpm test:touch` drives all of it through real touch events in an emulated
phone — including where each pad button sits round the trigger, and that dragging
the bare scene turns — and `pnpm test:fullscreen:mobile` checks the immersive
layout in both orientations against a stand-in notch; they need Vite plus Chrome
with remote debugging, as the other browser smokes do.

### Controller

A browser reads controllers through the Gamepad API, which Chrome, Edge, Firefox
and Safari all ship. A pad that reports the `standard` mapping has the Xbox
layout whatever is printed on it, so Xbox, DualShock/DualSense and Switch Pro
pads share one map. The browser only reveals a pad after a button is pressed on
it, so the first press is what connects it.

| Control | On foot | Mounted |
| --- | --- | --- |
| Left stick | Move; click to sprint (holds until the stick eases back) | Drive or fly; click to boost |
| Right stick | Look; click for the worn vision device | Look |
| RT / LT | Fire / aim while held | Fire / aim |
| A | Jump | Brake, or climb in a helicopter |
| B | Crouch; hold for prone | Camera; descend in a helicopter |
| X | Reload; hold for the contextual action (enter, pick up, talk, travel) | Hold to leave |
| Y | Next carried weapon; hold to jab and keep the knife out (RT then jabs) | — |
| LB / RB | Grenade / recovery: tap to use, hold to choose with the right stick | — |
| D-pad up / down | Callout wheel (hold) / map; through a variable scope, zoom in / out | — |
| D-pad left / right | Weapon light or laser / fire mode (offset dot where fitted) | — / switch seat |
| View | Scoreboard while held in a match, otherwise the map | |
| Menu | Pause; on the start and pause cards, enter or resume | |

`lib/gamepad-input` is the only poller, and it polls only while a pad is
connected. Each frame goes to the game on screen (`use-gamepad-fps`, or
`use-gamepad-world` in the walk/drive districts) and whatever that does not
claim goes to `lib/gamepad-menu`: the D-pad or left stick moves focus to the
nearest control in that direction, A presses it, B is Escape, LB/RB step a tab
list and the right stick scrolls. A screen that works by keyboard therefore works
by controller with nothing of its own; `html[data-input="gamepad"]` draws the
focus ring a key press would have.

In a round, the sticks and triggers are analog and go to the engine directly
(`setMoveAxis`, `padLook`, `setAimHeld`, the `fire` input). Every other button
stands in for the key that already does the job (`engine.pressKey`), so holds,
wheels, pickers and the map have one set of rules. A round started from the pad
runs in the `gamepad` input mode: no pointer capture, no thumb layer even on a
phone in a controller grip, and the aim assist a thumb gets (Settings → Gameplay
→ Aim assist). A mouse click on the scene pauses it, and resuming with the mouse
hands the round back to the mouse.

**Raw mouse input** (Settings → Advanced, off by default) asks the browser for
the mouse's own movement (`unadjustedMovement`) each time play captures it, and
falls back to the usual capture where that is unsupported. It is there for views
that turn suddenly by themselves in Chrome on Windows, which keeps a captured
cursor inside the window by moving it back to the middle; raw input skips that.
It also skips the system's pointer speed and acceleration, so aim can feel different.

**Vibration** (Settings → Gameplay → Controller and vibration, on by default)
follows the console-shooter habit: every round kicks, harder and longer for a
heavier weapon, and in the trigger itself on a pad with trigger motors; a hit
thumps in proportion to what it took; a blast and a death are stronger and
longer; a hard landing is a short knock. A stronger effect is never cut short by
a weaker one. `game/haptics` holds the patterns. Chrome, Edge and Safari drive
the motors (`vibrationActuator.playEffect`); Firefox has no rumble.

A phone has one coarse motor that cannot follow automatic fire and shakes the
screen being aimed with, so touch play only buzzes for hits taken, blasts,
deaths and heavy single shots. That needs `navigator.vibrate`, which Android
browsers have and iOS Safari does not; on an iPhone the setting does nothing.

`pnpm test:gamepad` plays the range through a stand-in pad (the page's
`navigator.getGamepads` is replaced; everything under it is real) and checks the
menus, stick movement and sprint, look, fire with its rumble, aim, reload and
pause. It needs Vite plus Chrome with remote debugging like the other smokes,
and counts its holds in frames so a software renderer needs no pacing.

### Console

The **`** key (under Esc, the physical key on any keyboard layout) drops a
command console over any screen; `` ` `` or Esc puts it away. Settings →
Advanced has an **Open console** button for devices without the key. While it
is open it keeps the keyboard: nothing typed reaches the game or the menus. A
round in play carries on under it with no pause menu: the controls are let go
and the mouse freed, and the mouse comes back when it closes. A command that
leaves the round pauses it first.

Type `help` for the list and `help <command>` for one. Tab completes commands,
districts and values; ↑ and ↓ recall earlier lines (the last 50 are saved in
this browser); `;` chains commands, as in `time night; weather squall`.

| Group | Commands |
| --- | --- |
| Console | `help`, `clear`, `echo`, `version` (the deploy stamp of the build) |
| Files | `ls [-l] [path]…`, `cd`, `pwd`, `cat`, `tree`, `touch`, `mkdir`, `rm [-r]`, `cp`, `mv`, `exec` |
| Travel | `play <mode> <district>[/<zone>]`, `host <mode> <district>[/<zone>]`, `map <district> [mode]`, `maps`, `goto <screen>`, `quit` |
| Game | `status`, `pos`, `restart` (range and solo matches), `sky <set piece>` |
| World | `weather`, `time`, `celebration`, `bot_skill` |
| Video | `showfps`, `r_preset`, `r_scale`, `r_maxfps`, `r_shadows`, `r_godrays`, `r_ao`, `r_bloom`, `r_dof`, `r_lens`, `r_smaa` |
| Sound | `s_music`, `s_effects`, `s_voice` (0 to 100) |
| Controls | `aimassist`, `vibration`, `m_rawinput`, `hud_hints` |
| Cheats | `cheats`, `god`, `hp`, `regen`, `heal`, `event <kind>`, `events`, `levolution [event]` |

A setting typed alone prints its value and what it accepts. The settings are
the same saved ones the Settings page edits, so a change in either shows in the
other.

`play` starts a game. The modes are `world`, `training`, `tdm`, `hardpoint`,
`stock-take`, `ladder`, `ffa`, `drill-tdm` and `drill-hardpoint`. Open World and Training load a whole district (`play world bishan`); a
match is played in a zone, a fought-over part of a district, and takes the
district's first unless one is named (`play tdm bishan`,
`play tdm bishan/shelter-court`). `host` opens the online room for a match the
same way. `map <district>` changes place and keeps the mode of the screen it is
run from (Open World from a menu or a hosted room). `goto` opens menus and
pickers; the old per-zone screen names still work but are no longer listed.
Leaving a run in progress still asks first. The mode and zone table is
`src/lib/console-modes.ts`: a mode lists a zone only when it has a layout for
it, so a district with a second zone, or a zone built for one mode only, needs
no change to the commands.

The cheats are the `/debug` panel's survival and event tools. They need
`cheats 1`, work only in solo play (an online match refuses them), and last for
the tab. A game in which cheats were on awards no credits or XP, even after
`cheats 0`; the next game does. The end-of-round summary still shows what the
round would have earned. `god` is 10× health with regeneration, not
invulnerability.

#### The game as files

The same things are also laid out as a file system, with the working directory
shown in the prompt. Reading a file reads the game, and writing one changes it
by the route the named command takes, cheat gate included.

| Path | Holds |
| --- | --- |
| `/bin` | Every command. `cat /bin/map` explains it; `/bin/map bishan` runs it |
| `/cfg/<group>/<setting>` | The saved settings: `cat /cfg/world/weather`, `echo 70 > /cfg/video/r_scale` |
| `/dev` | `null`, `random`, `console` |
| `/game` | The game on screen; empty at the menus. `mode`, `phase`, `district` (writing a district loads it), `player/`, `sky/`, and where the mode has them `actors/`, `events/`, `levolution/` |
| `/home` (`~`) | Your own files, kept in this browser (64 KB). Starts with `readme.txt` and `autoexec.cfg` |
| `/maps/<district>` | `cat` describes it; typing its path loads it in the current mode |
| `/modes/<mode>` | Where each mode is played. `world` and `training` hold a file per district; the matches hold `rules` (read-only: limits and timings) and a directory per district with a file per zone. Typing a path starts it: `/modes/tdm/bishan/shelter-court` |
| `/proc` | `fps`, `frametime`, `renderer` (these three need `showfps` on and a game being drawn), `meminfo`, `uptime` |
| `/var/log/killfeed` | The match's feed, gathered each time the file is read |

`command > file` writes what a command prints to a file and `>>` appends. A
file that runs is marked `*` by `ls`: typing its path runs it, and so does
`touch`. A `.cfg` file under `/home` is a script, one command a line with `#`
for comments, run by name (`storm.cfg`); `exec` runs any file as one; `~/autoexec.cfg` runs each
time the game starts. Tab completes paths.

With `cheats 1` in solo play, `/game` can be written to:
`echo 500 > /game/player/health` (up to the maximum; `0` takes you out, as
your own doing, and a negative number is that much overkill: see `overkill.ts`),
`echo 12 -40 > /game/player/position` (or `x` and `z` alone; it stands you on
the highest footing there and refuses where nobody on foot fits),
`rm /game/actors/<name>` (removes a living hostile bot, credited as your kill;
never another player, and an ally or yourself only with `sudo`), and `touch /game/events/artillery`.
`mv /game/player /maps/bishan` travels. Without cheats these answer
"Operation not permitted (needs cheats 1)".

Each actor under `/game/actors` is a directory of one-value files, as in sysfs:
`name`, `kind`, `faction`, `role`, `kills`, `deaths`, `state`, `health`,
`armor` and `position`, all read-only. `stat` is the whole actor in one read,
for a view from a single moment: `cat /game/actors/*/stat`. `rm` takes an
actor's directory without `-r`.

#### Unix tools

`a | b` gives what `a` prints to `b`; warnings and errors still go to the
screen. An unquoted `*` or `?` in any word after the command is matched against
file names, and left as typed when nothing matches. Down a pipe `ls` prints
bare names, one a line.

| Tools | Notes |
| --- | --- |
| `grep [-ivcnr]`, `head`, `tail`, `wc`, `sort [-rnu]`, `uniq [-c]`, `tee`, `xargs`, `cat` | Filters: they read the files named, or what is piped in. `grep -r` and `find [-name] [-type]` walk a directory |
| `watch [-n seconds] <command>`, `unwatch` | Runs a line every second (0.5 s at the least) and pins what it prints to a panel that stays up with the console away. One watch at a time. A line with a pipe is quoted: `watch "ls /game/actors \| wc -l"`. `tail -f <file>` is a watch on that file |
| `ps`, `top`, `kill <pid>` | The match as a process table: `R` up, `Z` down, numbered in the match's own order; `top` ranks by kills. `kill` is `rm` on the actor's directory, with the same cheat gate and refusals |
| `df`, `du`, `uptime`, `free`, `date`, `whoami`, `uname`, `history`, `which`, `man` | `df` shows how full `/home` is |

In an online match an opponent's `state`, `health`, `armor` and `position`
files are closed: `ls -l` shows `----` and reading one answers "Permission
denied". Their `stat`, and their row in `ps` and `top`, leave the same four
out, so the console shows no more of them than the scoreboard does.

`sudo <command>` runs a command as root. It needs cheats on (so the game pays
nothing), and then it reads the closed files, online included, and lets `rm`
and `kill` take a bot on your own side, or you, in solo play: `sudo rm
/game/actors/*` leaves nobody standing. It never changes an online match, and
another player stays refused. As in a real shell,
`sudo` covers the command and not a `>` after it.

`rm /game/actors/*` removes every hostile bot standing and names each actor it
left. Unlisted: `fortune`, `cowsay`, and `vim` and its rivals.

`lib/console-fs.ts` is the file system itself (paths, nodes, errors, the stored
home directory) and `lib/console-files.ts` the tree and the shell commands. A
new file is one more entry in the directory it belongs to there. The engine
hooks behind the writes are `debugSetHealth`, `debugTeleport` and
`debugEliminate` (`eliminateActor` in the match simulation).
`lib/console-tools.ts` holds the unix tools and `lib/console-watch.ts` the
watch, whose panel `components/GameConsole.tsx` draws.

`lib/game-console.ts` is the registry, parser, completion and history;
`lib/console-commands.ts` holds the commands and the link to the game on screen
(`useConsoleGame` in each game view); `components/GameConsole.tsx` draws it.
A new command is one more entry in `buildCommands`. `pnpm test:console` drives
it over a live range round: opening pauses and releases the mouse, typed
letters do not move the player, cheats are refused until enabled, and closing
resumes. It needs Vite plus Chrome with remote debugging like the other smokes
(`CONSOLE_SMOKE_PACE=4` on a software renderer).

### Regional FPS and armory

Jump while moving to mount range crates, sandbag walls and the resupply box, or
open-world camp stores and barricades. A standing jump rises about 0.9–1.05 m,
depending on carried equipment; anything taller is a mantle (below). Release movement to stay on the cover; walking
off drops you back down. Solid overhead cover still limits headroom.

[Map setup and validation](FPS-DISTRICTS.md).

Use the game's **Fullscreen** button for Ctrl+W crouch movement: supported
browsers request keyboard-lock permission so this combination does not close the
tab. Escape still opens the menu and releases the mouse. Windowed play and
browsers without keyboard lock can use **C** to toggle crouch, then **W** to move.

Select a district → its FPS range → choose Classic, Continuous or the 90-second challenge → Enter range. Classic clears the eight lane targets at the firing point once; dynamic drills keep up to three targets appearing near you. More targets stand throughout the district, and the Humvee and helicopter are brought to marked parking places around the map as you move (see RANGE-DRILLS.md, "The field"). Practice and Counter-fire work with every drill. A marked equipment box near the start supplies free practice ammunition, grenades and utilities with E or touch; practice supplies never spend purchased inventory. Cars and helicopters remain available. Marina also has two four-seat dragon boats at the north and south bay jetties, with a small central Merlion islet and three landings. Swimming is a slow fallback: no sprint, and only sidearm fire while stationary, which a still swimmer can steady by aiming one-handed. Use the gold ladders to climb out at the islet or shore jetties. Steer with A/D, paddle with W/S, brake with Space and board/disembark at landings with E. Switching regions starts a fresh range; the armory returns to that map. See [range drills and resupply](RANGE-DRILLS.md).

WASD moves, mouse looks, left mouse fires, Q toggles aim, right mouse holds aim, R reloads, 1–3 switch weapons (mains first, sidearm last) and the mouse wheel cycles them when not aiming (aimed, it turns a variable scope's zoom ring), F uses the selected recovery item (food, bandages, medkits or plates), G readies the selected combat throwable; hold either key to choose from its image wheel, and M opens the district map. N switches a worn night-vision or thermal device on, and J cycles a thermal core's palettes ([details](ARMORY.md#night-vision-and-thermal)). B switches a fitted laser; L independently switches a fitted weapon light, and X cants a rifle onto its offset red dot ([accessories](ARMORY.md#accessories)). Shift sprints, hold Ctrl crouches, C toggles crouch, Z toggles prone and Space jumps. Crouching in a full sprint slides. While mounted, C changes camera and Ctrl descends a helicopter. Humvee occupants can press E while moving: exits up to 3 m/s (about 11 km/h) are safe, and faster exits cause increasing injury that bypasses armor. Surviving fast exits play a short landing roll, with reduced camera motion under the reduced-motion preference. A moving driver bails out alone; the remaining crew brakes and unloads after stopping. Helicopters still need to land and slow down, and all exits need clear ground. K inspects; fullscreen is available from the menu. E picks up focused loot, talks to a nearby NPC, or boards/exits a vehicle, in that priority order. Escape pauses and releases the pointer. Desktop play requires pointer capture; touch devices get a move stick, drag-to-look and on-screen actions over the scene (see [touch controls](#touch-controls)).

MG variants now choose a fixed support package: bipodless, quick-deploy, standard or heavy. They fold down, spread and extend as the player settles into grounded prone, and fold away when crawling, getting up or losing ground support. Heavy supports use thicker, wider legs and a slower deployment. Supported reloads keep the gun low while its hands, magazine and feed cover animate. Weapon swaps and pause/reset clear deployment. The issued .50 retains its existing prone mount movement lock and unsupported-fire damage rules.

| Support | Leg deployment / folding | Additional supported recoil reduction | Variants |
| --- | --- | --- | --- |
| No bipod | None | None | Ultimax Route March (lighter, faster patrol kit) |
| Quick-deploy | 0.30s / 0.20s | 10% | Ultimax Encik’s Favourite, MAG Jaga Corner, .50 Tuas Shift |
| Standard | 0.55s / 0.32s | 20% | Ultimax Sai Kang, MAG Carry On, .50 Merlion Roar |
| Heavy | 0.95s / 0.45s | 35% | Ultimax Fort Siloso, MAG Chope, .50 Big Encik |

Leg setup follows lowering into prone. The hardware bonus builds through the final quarter of deployment and multiplies the body's prone bonus: fully supported recoil is 0.45× / 0.40× / 0.325× for quick / standard / heavy, compared with 0.50× without a bipod. Moving, rising or losing ground support immediately removes the extra bonus even while the legs are folding. These packages use existing variant unlocks and whole-weapon weights; they are not separate purchases. Shop previews and support descriptions follow the resolved variant.

**Mantle, vault and dive.** The jump is a 1.05 m hop (`INFANTRY_JUMP_SPEED`), enough for a kerb, a hurdle or a low crate. Jump pressed while moving forward into cover between 0.75 m and 1.6 m climbs onto it when it has a top to stand on, or goes over it when it is a wall under about 1.2 m deep with ground beyond (`fps-mantle.ts`). A jump that falls short of a ledge catches it, measured from where the jump left the ground so a hop never climbs higher than a standing mantle. The plan is checked against the world first (headroom, a clear path, room to stand), then the body follows a fixed path up the face and across; the gun cannot fire until it ends. The plan also finds the edge to hold (`lip`), and `fps-mantle-hands.ts` puts free hands on it: both for a ledge 1.1 m or more above the feet, with the gun dropped out of frame, and the left alone for a lower one or a vault, the gun kept canted in the right. The hands are placed in the world and so stay on the ledge as the eye rises, stopping at the bottom of the frame to press down; `mantleMotion` also gives the small look-down and lean added to the view. Z out of a real sprint is a dive (`fps-dive.ts`): a long flat leap (about 4.5 m, 0.6 m up) at a fifth over the run's speed, prone and with no steering, then a chest landing that knocks the view and a slide on the belly of about 3 m before the crawl takes over; on a slope it goes further down and less far up (see the combat slide); the view dips nose-down and widens in the flight. A remote prone figure moving faster than a crawl keeps the flat pose instead of crawling (`looksLikeDive`). `canvas.dataset.traversal` reads `mantle`, `vault`, `dive` or `dive-slide` in dev builds. Strafe reversals brake at the stop rate, air control is 3/s, and the gun in hand sets aimed walk speed and sprint-out time (`equipmentMovement().aimMove` / `.sprintOut`).

**Swimming hands.** In the water the long guns are put away and `fps-swim-hands.ts` shows the free hands: a breaststroke going forward or sideways (glide, pull out and back, in under the chin, shoot forward; `SWIM_STROKE_SECONDS` a cycle), a backward stroke that pushes the water away from the chest with raised palms (`BACK`, blended by `state.back`), and a scull while treading. `advanceSwim` steps the stroke and returns true as each pull begins, which is when `combat-swim-stroke` plays; `swimMotion` lifts the head on a forward pull, leans it back and dips it going backward, and rolls it onto the working arm when one arm swims. The sidearm (`swimmingSidearm`) stays in the right hand the whole time: the gun's own support hand is hidden, the left swim hand strokes alone (`state.armed`), and the rig rides high with the muzzle up going forward and levelled ahead going backward. It still fires only when still (`swimmingCanFire`), and a still swimmer may now aim it one-handed, which narrows the scatter from `SWIMMING.spread` to `SWIMMING.aimSpread`; the arena authority applies the same from `ArenaInput.aiming`. Poses are keyframes in view space; see them with `scripts/fixtures/hand-models.html?swim=0..1` (`&back=1`, `&armed=1`) or `?tread=seconds`.

**Combat slide.** Crouch during a sprint (C or Ctrl; on touch, Crouch with the thumb in the sprint zone) and the body drops to a 0.95 m eye height and carries on along the line of the run, 18% faster for a moment, about 8.8 m over 1.35 s from a full sprint, a little more than a dive covers. Friction bleeds it down to a crouch walk (`fps-slide.ts`). The ground's slope pulls on it and on a dive's belly (`ground-grade.ts`): a slide covers about 14 m down a 30% slope and 6 m up one, a dive about 13 m and 5 m. Kerbs, steps and drops count as level. A dive up a slope leaps a little steeper and lands on the ground that rises to it (`meetRise`). The view looks anywhere, and the stick leans the line by up to 0.7 rad/s. Jump leaves it standing and keeps the speed; a second press of crouch stands up; Z drops to prone. A wall taken at an angle is slid along, one taken square stops it. Still asking to run at the end, it comes up into the run; otherwise a toggled crouch stays down. Holding Ctrl stays down either way. A run has to reach 60% of sprint speed, and another slide waits 0.7 s from the last one's end. Guns fire and aim during a slide, with 1.35x the spread and none of a crouch's accuracy or recoil bonus. Other players see the pose from eye height and speed, with nothing added to the network state.

Grounded stance reduces each shot's recoil: standing **1.00×**, crouched **0.75×** (25% less), prone **0.50×** (50% less). The bonus builds as the body lowers, and disappears when standing up or airborne. It scales camera kick, weapon buck and actual aim climb/drift together; existing recoil, recovery timing, accuracy spread and the base .50's unsupported-fire damage rules keep their separate behavior. This applies to every infantry weapon and variant, including player-pilot fire.

Press **K**, or tap the first of the three icons under the ammunition counter, to inspect the equipped infantry weapon. The 3.6-second animation lifts and turns it to show both sides, then returns to ready. On every gun **Shift + K** takes the magazine out to show how full it is, and **Alt + K** draws the bolt back to show the chamber; on a touchscreen these are the second and third icons (`docs/ARMORY.md`, "Looking a gun over"). Press again to stop; firing, aiming, reloading, sprinting, switching weapons, using supplies or grenades, entering a vehicle, and pausing cancel it. Inspection is cosmetic and preserves ammunition and reload progress. Reduced motion uses a smaller lift and turn.

Tap **Q** once to aim and again to lower the scope; left-click fires while aim stays toggled on. This works with a trackpad without holding two buttons. Holding Q does not repeatedly toggle. You can also hold right mouse to aim or use the on-screen Aim button. Reloading, switching weapons, pausing and handing control to/from the AI clear toggled aim. The human toggle is ignored while the AI pilot is running; its direct aim commands are unchanged. The issued SAR 21 uses its integrated 1.5× picture-in-picture sight with an etched reticle and unzoomed peripheral vision. Weapon optics are fixed by variant: SAR 21 · Own Time, Own Target includes a 1.75× PiP scope, other SAR variants use the integrated sight, and Ultimax variants use a red dot. Buy and equip a complete variant to change weapon performance. Shop previews and gameplay use the same optic model. The Ultimax red dot is seated on a receiver rail with clamps and bolts, with knurled adjustment controls, detailed retaining bezels, a recessed coated lens and a solid inner housing. The dot has a crisp warm centre, a soft additive red bloom and a restrained horizontal flare. Its powered dot follows eye alignment rather than aim progress: it is visible before full ADS when the eye ray passes through the aperture, keeps its angular size with eye distance, and clips naturally outside the lens. PiP uses one reusable 384×384 render target and renders only while aiming. Both SAR 21 scope variants add a subtle blue-green tint and a curved reflective coating over the magnified image, with low opacity at the centre and along the etched crosshair. Scope and reflex glass reflect the actual surrounding scenery using a separate reusable 192×192 target capped at eight captures per second, with reflection directions updated every frame. The curved coating is clearer at the centre and more reflective around the rim; the shop uses a studio environment. Reflections stop when the optic is hidden or offscreen. Reloads animate a magazine swap and gloved hands. An empty reload runs the same magazine change on the same clock, then works the charging handle as a step of its own (`EMPTY_RELOAD`, 1.5× a tactical reload): the gun rolls over to show its handle side, the support hand racks the handle back and holds it (BOLT BACK), and the release slams it home and kicks the gun forward (CHAMBER). Ammunition counts the chamber (`fps-rules.ts`). Closed-bolt guns (SAR 21, XM8, G36 family, P30) keep a round in the chamber, shown beside the magazine count as `+1`: a full gun is a full magazine plus one, a tactical reload keeps the chambered round, and an empty reload has to chamber one from the fresh magazine, so it ends a round short (29 + 1). Open-bolt guns (`bolt: 'open'`: Ultimax, FN MAG, MG4, CIS 50MG) hold no chambered round; run dry, the bolt must be cocked again. A reload takes the magazine out at the end of RELOADING (its remaining rounds go back to the reserve), seats the fresh one at the end of MAG IN (`RELOAD_POINTS`) and, from empty, chambers as the handle is released (`EMPTY_RELOAD.chamber`). A reload can be interrupted, STALKER 2 style: a fresh trigger pull with rounds still in the gun, a fresh sprint, a weapon switch or getting into a vehicle stops it. Stopped before the gun is ready again (the end of MAG IN, or after CHAMBER from empty), the gun is left as far as the reload got: with its old magazine before MAG OUT; with the magazine out and only the chambered round to fire after it (`NO MAGAZINE` on the HUD); or with a fresh magazine still to be chambered; the reload's progress is kept, the HUD reads `R RESUME RELOAD · n%`, and the next R picks up where it stopped (`reloadSaved`, `interruptReload` in `fps-rules.ts`). Stopped after that point the rounds are already in and only the settle is skipped. A trigger or sprint already held when the reload began does not stop it (`fps-reload.ts`): a held sprint drops to a run for the reload instead. In the LAN arena the host runs the same ammunition functions per weapon with an unlimited reserve, so its chamber, commit point, interruption and resume match the player's, with a small grace for a guest's reload ending a network trip before the host's. Sustained fire builds real shot spread and widens the hip-fire crosshair. Releasing the trigger lets accuracy recover; aiming and crouching tighten the cone. White hit markers confirm hits; amber marks confirm eliminations.

**Weapon hardware.** A tier looks like what it is made of. The parts a variant's
figures are built from decide the geometry on its model: a part that adds damage
is a thicker barrel (ported and fluted where it carries its own muzzle velocity,
slotted and vented where it took weight out instead), one that adds rounds is a
longer magazine or a deeper drum, one that shortens the cycle is a gas block and
tube, and fitted handling hardware is a bipod, a free-float nut or a buffer pad.
`weapon-hardware.ts` derives that from the catalog and `weapon-fittings.ts`
builds it, so a variant added later wears its build with no code to write. The
preview labels each fitting over the model and the dossier says what to look for
beside the stat that bought it. See [armory details](ARMORY.md).

**Shot effects.** Firing lights a flare at the muzzle that is re-rolled every
round — roll, core and star length — over a 75 ms envelope with a fast attack
and a fall steeper than linear, lit by a point light in the viewmodel scene and
one in the map, so a shot brightens your hands and the wall beside you. A case
leaves the ejection port on the weapon's own axes, carrying the shooter's own
ground speed, and tumbles, bounces and settles on the deck you are standing on.
Where a round stops it opens a bright ring on the surface, sprays sparks that
cool from white to ember as they fall, lifts a dust puff and leaves a scorch
that outlives all three. A round that stops on a range target reads differently:
brighter, shorter sparks, no dust and no mark on the map behind it. What it struck
picks the mark, the fragments and the dust (`fps-finish.ts`; ARMORY.md, "What was
struck"). A round that
has already punched through a wall lands visibly weaker on the far side, because
the spray is scaled by the damage the round has left. A worked barrel gives off
smoke; a single aimed shot does not.

Recoil runs in two stages. A shot adds an impulse to a target offset; what the
camera and the viewmodel use chases that target fast while the target itself
settles back slowly, so the muzzle snaps up as the round leaves rather than
sliding down from an instant jump. Horizontal travel follows a fixed per-weapon
pattern with only a small random jitter, so a burst walks the same way every
time and can be learned and held against; the pattern restarts after a third of
a second off the trigger. The camera takes the vertical and horizontal climb;
the weapon additionally bucks back towards the shoulder and rolls away from the
side it is being pushed towards. Shot spread is still owned separately by the
accuracy model — recoil never widens a cone. Successful handheld shots also add
a short, 200 ms firing rattle, capped below half a degree per axis.
Automatic fire refreshes a bounded pulse with a noticeable roll and faster
vertical/sideways vibration. Supported stance, aiming and optic magnification
reduce it; reduced motion disables it. It is applied only while drawing the world and weapon, then restored;
actual aim, recoil/recovery ratings, shot direction and spread stay unchanged.
Dry-fire clicks and other soldiers' shots do not trigger it.

**Flinch** (`fps-flinch.ts`). Being shot snaps the view up and away from the
side the round came from, peaking at 45 ms and settling by 0.4 s, and moves the
player's real aim with it, which is not handed back. A rifle round of about 20
damage moves the aim roughly half a degree; half a health bar or any blast
moves it about 1.2 degrees, most of it upward. Gas, falls and hits under 3
damage do not flinch. The view part is smaller through a magnified sight and
off under reduced motion; the aim part is not. Nothing flinches in a vehicle.
Bots flinch too (`BOT_FLINCH` in `arena-bot-combat.ts`): a hit widens their
next rounds' spread by up to 3.4x, easing back over 0.45 s, and holds their
next shot at least 0.12 s, so whoever lands first has the better of a duel.
A teammate's round takes no health but makes you flinch as well, bots included
(`FRIENDLY_FLINCH`): half as hard as an enemy's, and then not again for 1.5 s,
however long the trigger is held. It shows no damage arc and starts no grudge.

A separate visual shoulder spring gives the gun and attached hands a sharp
backward punch, a small forward return overshoot and a faster receiver shudder.
Weapon weight changes the recovery feel. Stance support scales the impulse;
aiming and deployed bipods further restrain the visible travel, and magnified
sights reduce angular movement. The extra motion is suppressed by reduced
motion and during reload/inspection. It only transforms the foreground rig
while drawing, then restores it; actual aim, recoil, shot origins and accuracy
are unchanged.

**Tuned in degrees, against the genre.** Recoil was tuned by feel twice and came
out at roughly half of what a shooter does, which is how "barely anything"
survived a change that tripled it. Kick units and ratings are internal, so the
only comparable unit is degrees of aim displacement, and `fps-recoil.test.ts`
holds the issued rifle inside a band drawn from approximate, widely-cited
figures for uncompensated climb in games that move the camera — a CS:GO AK-47
spray is about 1.5-2 degrees on the first round, 11-14 over ten and 25-27 over a
magazine; Apex and Call of Duty rifles sit a little under that and recover
harder. The SAR 21 lands at 1.7, 12.6 and 28.6; the Ultimax, being a support
weapon, is heavier still. The bands are wide on purpose: they catch a weapon
that is off by a factor, not a tuning decision off by a decimal.

**The shop draws the spray pattern.** Beside the falloff curve, a second chart
lays every round of a twenty-round held burst over the target it was aimed at,
the way a shooter draws one. Both run through the engine's own code rather than
a formula — the falloff curve through `hitDamage`, this one by stepping
`fps-recoil` and `fps-accuracy` at the weapon's own cadence — so a dossier figure
cannot drift from what the range produces.

It is plotted in *angles*, which is what lets one drawing serve three ranges: the
pattern stays where it is while the target shrinks as it moves away, so the three
rings are the same target at 12, 20 and 30 m. True aspect is therefore
non-negotiable — stretch the drawing and the rings stop being circles and
"inside the target" stops meaning anything. The rings come off the body collider
the engine builds (a 0.265-unit circle), not off the radius the AI pilot happens
to perceive targets with.

Two things are drawn, because two things decide where a round goes. The path is
the pattern proper: the deterministic climb and walk, with the random terms
stilled, which is the shape a player could learn. The cloud behind it is the same
burst fired fourteen times with its real jitter and its real shot cone, from a
seeded generator so the drawing is stable between renders. Drawing only the path
would advertise a precision the weapon does not have — and the cloud is wider
than the path's own horizontal travel, which says plainly that the sideways walk
is noise rather than a pattern worth learning.

**The opening burst is the one you can place.** The view kick and the aim climb
have opposite shapes, and they are separate profiles for that reason. The view
kick snaps hardest on the first round and settles lower, so a single aimed shot
feels like something. The climb does the reverse: the first five rounds take 45%
of the full rate before it ramps up over the next four, so a short burst can be
held on a target and a magazine held down cannot. On the SAR 21 that is 2.9
degrees across five rounds against 7.6 across the next five. The burst count
restarts after a third of a second off the trigger, so tapping in fives is a
real and learnable way to stay in the easy part of the curve — paid for in rate
of fire, which is the trade the weapon is meant to offer.

**Recoil takes your aim, which is what makes it a mechanic.** A shot moves the
shooter's own `pitch` and `yaw`, not only the rendered offset, so a burst has to
be held down rather than watched. Without that, recoil is decoration at any
amplitude: it returns to precisely where you were aiming and never asks anything
of you. The weapon hands the aim back once the trigger is released — minus
whatever you already pulled down yourself, which `compensateRecoil` takes off
the debt as you pull, so compensating a burst and then releasing does not drag
the sights below the target by exactly what you paid. The climb tops out rather
than walking the muzzle into the sky, the way spray patterns do everywhere.

The engine still owns `pitch` and `yaw`; `takeAimPush` only tells it how far to
move them, once per frame. Anything outside the engine that models where the
shooter is pointing therefore has to read the real angles rather than dead-
reckon from its own inputs — `.fps-game` publishes them as `data-player-yaw` and
`data-player-pitch`, and the AI pilot is already safe because it re-observes
from the camera every tick.

**Two ratings, the way STALKER splits them.** `recoil` is how hard one round
throws the muzzle and is felt on the first shot of a burst. `recoilRecovery` is
how fast the weapon comes back down, as a multiple of the baseline settle rate;
it does nothing to a single shot and decides everything about a held trigger,
because the decay between rounds is what says whether a burst converges low or
stacks towards the ceiling, and it is how fast the aim comes back. Both weapons
fire inside the recovery delay, so neither recovers mid-burst: how far a burst
walks is `recoil`, how long it stays walked is recovery. A heavy weapon can therefore kick hard and still be
controllable, and a light one can kick softly and still wander — which one
number cannot express. The issued rifle sits at 1.00 recovery and the support
weapon at 0.85, and both ratings improve up every rung of a platform's ladder.

How hard the game kicks overall is four per-axis gains in `fps-recoil`, from the
rating to the kick units the camera and viewmodel read. The ratings stay the
armoury's currency, so moving a gain moves every weapon and every catalog delta
together instead of needing the catalog rewritten underneath it. Ceilings on the
accumulated climb sit above where the issued weapons converge, bounding the
worst case rather than flattening the climb each weapon is meant to have.

**Recoil is what the handling slot sells.** Three foregrips form a strict
ladder — stabilizer grip, angled foregrip, match foregrip and buffer — each at
least as good as the one below on both ratings and on movement, and the hardware
premium weapons arrive with sits above all three. That is the invariant that
makes a fixed slot safe to give up, and `armory-state.test.ts` holds it.

**Swapping the look.** None of those colours live in the renderer. A weapon's
shots are described by an *effect style* — the flare's core, petals, cone and
light, the tracer, the spark ramp, the impact ring, the dust, the smoke, the
brass and how hard a scorch bites — and `fps-effects` draws whatever style it is
handed. There are three ways to change one, each weaker and more specific than
the last, and none of them needs the others:

1. **By tier.** A weapon's catalog tier picks the base style, so a new Elite
   variant fires like premium kit the day it is added, with no code at all:
   a hotter, shorter, brighter flash that throws its light further.
2. **By accent.** The colour the armoury already paints a variant's receiver is
   mixed through the flare, the tracer and the cooling end of the sparks, so a
   gold Vanguard flares gold and a steel Marksman flares pale. The heart of the
   flash stays near-white whatever the accent — a flash that is entirely its
   accent colour stops reading as ignition and starts reading as a bulb.
3. **By registration.** `registerEffectStyle(id, patch)` lays a patch over
   whatever the first two resolved, keyed on a catalog id for a weapon variant
   or a skin. A patch names only what it changes, and a skin outranks a weapon,
   since a skin is bought for how it looks.

Because the pools are shared and you can switch weapons while your last burst is
still in the air, every spawn is tagged with the style that made it and is drawn
in that style for the rest of its life: switching weapons never retints the
brass already on the floor or the marks already on the wall, and a round still
flying when you swap lands in the colours of the weapon that fired it.

Every pool is allocated once at a fixed ceiling and drawn as a single object:
one instanced draw each for the brass, the rings, the dust and the scorches,
one batched line list for every spark in the air, and one instanced draw for what
rounds leave along their path. Nothing is allocated or
disposed while the trigger is down. The whole world-space tree is flagged so
gameplay raycasts skip it — brass on the floor can never stop a bullet.
`pnpm test:fps:effects` drives a real browser through it, issued kit and a
premium weapon both; on a software renderer pass `EFFECTS_SMOKE_PACE=6`, as the
other browser smokes need.

**What a round leaves in the air.** `bullet-streaks.ts` draws a short pale flash, a thread of vapour, and churned air that
bends what is seen through it. The owner chose this over coloured tracers, which looked cartoonish.

- The size of the round sets how big it is (`streakBuild`), and the shooter's skin or tier how much colour it carries
  (`streakPaint`). Issued and camouflage guns stay colourless. Everyone sees each shooter's own.
- It starts at the muzzle and eases onto the round's real, falling path. The round itself still leaves from the eye.
- The bending is a pass over the finished picture, before the gun is drawn, and runs only while air is moving. It needs the
  depth of the world, so there is none where the world is drawn straight to the canvas (the lightest graphics), nor with
  reduced effects, through thermal or inside a scope's picture. The flash and the vapour show in all of those.
- The shooter's own air is bent only for the first few metres, so that nobody being aimed at is warped.

`scripts/fixtures/bullet-streaks.html` shows any gun and skin in a real district.

**Water.** A shot into water is resolved differently from one into concrete.
Anything tagged water — the Marina bay and museum pond, and every district's
water, which all wear the one surface shader in `water.ts` (districts get it from
scene-kit's `water(kind)`; pass `{ falls: true }` for a waterfall or water stair) —
ends a shot's list of
struck surfaces, so nothing behind or beneath it is reached. `fps-splashes`
decides what happens there. Below a critical grazing angle of 6° the round skips:
it sprays forward, for show only: the match host ends every round at the water.
Any steeper and the water takes it. Either
way the surface throws spray instead of sparks, dust or a scorch: a crown of
droplets, a central jet for a plunging round (a skim sprays forward instead),
and two foam rings. Droplets are integrated in fixed 1/60 s substeps so a slow
renderer doesn't lose them in one long step. Every body of water uses one shader surface
(`createWaterMaterial`): travelling-wave normals, Schlick Fresnel against a
two-colour sky, a sun glint, and up to twelve shot ripples written straight into
its uniforms. Every body of water is one of the kinds in `WATER_KINDS` (`water.ts`): `pool`, `beach`, `strait` (harbours
and river mouths, Marina Bay too), `lake` (reservoirs, quarries, slow rivers), `pond` (streams, marshes), `creek` (mangrove
mud) and `garden` (the koi pond). A kind sets the colour, how fast it hides what is under it (`absorb` on Ultra, `clarity`
below it), how rough it is and how much of its own colour is in the sky it mirrors where no reflection is drawn. The colours
were matched to photographs, the pool's excepted; the owner approved them on 2026-12-26. They are uniforms of the one
shader, so a new kind costs no pipeline. `mixWater` turns a water into another kind inside up to two ovals and fades between
them: Pulau Ubin's creek and mangrove bay are muddy and run out into a green sea. A colour in place of a kind is for falls
and floods. A `pool` gets a pale tiled bed, other water silt. The bay has quay walls and a bed 1.56 m below its mean surface.
Ultra water adds two moving scales of procedural wind normals, depth-dependent
absorption and refraction on every water with a bed under it. `water-surface-pass.ts` (whose split also serves the smoke in
[VOLUMETRICS.md](VOLUMETRICS.md)) draws opaque
materials, copies their resolved HDR colour/depth, then draws transparent
materials into the original target, so geometry is not rendered twice for
refraction. Depth rejection keeps foreground quays and hulls out of the
distortion. The snapshot is active only during that camera's water draw; scopes
use the ordinary surface rather than sampling the main view's buffers.
There is one mirror, one wave simulation and one set of caustics. `water-focus.ts` gives them each frame
to the water in view that fills most of the picture, so they follow the player from a strait to a pond;
water of 12 m² or more qualifies, and a pool under 400 m² drops out six times its own width away.
The mirror is a scene capture at half
resolution, capped at 1024 pixels on Ultra (768 otherwise). Ultra filters its
mip levels and stretches highlights slightly, with more softening in rain.
The capture is as wide as the screen, so ripples bend it less over the last 6% of each side and never look past its end.
Refraction requires hardware WebGL2, water in view from above and
unreduced Ultra detail; lowering detail releases the snapshot.

`water-scenery.ts` makes what stands in and beside water: rocks cut from a ball, dark at the waterline and green below, and
lotus. A district gathers a pond's or a shore's worth into one mesh in the beds' own kind of material, so it costs one draw and
no shader. It is scenery that rounds go through; anything meant to stop people needs an obstacle as well. `kit.water(kind,
{ relief: .3 })` asks for an uneven bed with mounds up to that high, and `laidDepth` says how deep that bed is at a point.
`koi.ts` swims koi round a pond: one mesh posed on the processor (about .5 ms a frame for thirty on the owner's Mac VM), and
only while someone within 45 m has the pond in view. Jurong Lake's koi pond has all of these.
`bank()` tumbles stones down the bank most districts model (`bankProfile`), in stretches, and cuts them into pieces of about eighty
metres so that a shore behind you is not drawn. `createBoulders` makes the big solid kind: each is a mesh a round stops at, and the
district adds its obstacle.

District water is authored as solid slabs with nothing beneath. `water-beds.ts`
(`withWaterBeds`, the last ground step of every district build in `regions.ts`)
lays a bed under it and switches its material to the bay's translucent surface,
so the same refraction, depth colour, soft contact edge and caustics apply. The
bed shelves from every bank over 6 m to a silt floor 1.6 m below the lowest
ground-level surface (so a strait and the boundary sea beyond it share a floor),
with a kerb behind the slab's rim; a raised pool gets a 35 cm tiled basin. It is
one vertex-coloured mesh, fine on the slopes and coarse on the flat (about
1,000–34,000 triangles), drawn but never struck by a ray. Bedded today: Raffles
Place, Jurong Lake, Changi, Upper Thomson, Punggol, HarbourFront, Geylang,
Woodlands, Tampines, Toa Payoh, Bukit Timah, Bishan, Yishun and Pulau Ubin.
Water whose scene models its own bed sets `userData.modelledBed` on the material (HarbourFront's harbour,
Sentosa's strait and lagoon). A pond needs a hole in the street land as well as in the lawn
(`withoutWater`), or the streets' plate hides its bed. Pulau Ubin's terrain runs on under its bay, creek,
ponds and quarries as their bed, and a floor laid level with it carries the open sea beyond the map, so
nothing is generated there. The Botanic Gardens'
lakes lie over terrain, so the terrain itself is cut (`LAKE_BASIN` in
`botanic-gardens-ground.ts`: level for 3.2 m in from a shore or islet, then down
to 1.5 m); water-beds finds that floor within 4 m, adds no bed and only makes
the water translucent. `botanicGroundHeight` reports a lake bed as level ground.
Left solid: falls and water stairs, flood sheets, and water drawn straight onto
modelled ground with under 30 cm beneath it (the Botanic Gardens' plunge pool).
Those keep reflections, Ultra wave detail and the wave
simulation, falls excepted. Below Ultra, bedded water is
alpha-blended over its bed. Ultra softens the last 12 cm of water contact and
reduces refraction over thin water and stair-height discontinuities, keeping
foreground geometry out of the distorted sample.

The net of sunlight on the bed (`bed-light.ts`, High and Ultra) is a stored loop, not worked out live:
`scripts/bake-water-pattern.mjs` traces light through a tile of small waves into `water-pattern.bin` (32 pictures,
4.2 m, 5 s, 440 KB, fetched when first wanted). The bed's own material looks it up and brightens the sun's part of its
light, so shade, rain and night take it away. A bed is a mesh with `userData.waterBed`, the height of the water over
it; the generated beds have it, and a district that models its own bed must set it (`userData.terrain` as well where
the mesh goes on as dry ground). `bed-light.test.ts` fails for a district that forgets, and for a shore whose water or
bank faces down: use `faceUp` for a bank. Left out: the Rain Vortex's stepped basin, a hand deep under a waterfall.

Ultra caustics (`water-caustics.ts`) are generated from the same ambient slopes,
swell and simulated interaction heights used by the water (`water-surface-field.ts`).
They are added to the stored loop and are what answers shots and boats. A 256² grid projects refracted sunlight
below the water and reflected sunlight above it. The ratio of source area to
projected area gives light concentration; folded triangles accumulate additively.
Six horizontal slices (-0.25, -1, -2.5, +0.35, +1.25, +3 m) occupy a 1024×1536
RGBA16F atlas (12 MiB). A receiver pass reconstructs opaque world position and
orientation from depth, interpolates the slices, and lights sand, submerged
steps/walls, and appropriately facing above-water walls/overhangs. Water then
refracts this already-lit opaque snapshot. Dry upward-facing surfaces cannot
receive the upward reflected light. Source masks reject dry sand; shoreline,
patch-border, sunlight, weather, depth and distance fades constrain the effect.
It turns off at night and fades by 2.5 m below / 3 m above water and 40 m from
the camera. High/reduced-effects modes release the atlas.

This is a bounded rasterized light-transport approximation, not a claim to
reproduce Crytek's exact implementation: horizontal slice interpolation limits
focus accuracy on tall/sloping receivers, near-horizontal rays are excluded,
and screen-depth visibility cannot account for offscreen occluders. Source
sunlight is not traced through the sun's shadow map. The pass adds seven draws
and 786,432 grid triangles per active frame. The normal-driven capture structure
follows [Crytek's documented volume-caustic behavior](https://www.cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/1048636);
[Evan Wallace's renderer](https://github.com/evanw/webgl-water/blob/master/renderer.js)
provides an independent reference for projected-area light concentration.

`scripts/surface-caustics-smoke.mjs` checks uniform flat-water lighting,
conserved mean flux, propagating focus, separate floor/wall receivers, fallbacks,
retina rendering and measured cost. `scripts/dynamic-caustics-smoke.mjs` also
checks Sentosa shore damping, boat wakes, sun/weather, dry treads and lifetime.
`scripts/surface-caustics-capture.mjs` records actual CIS .50 gunfire in Sentosa;
`--wall` uses an explicitly labeled plain test wall and calm ambient water in
the FPS fixture, with normal weapon, ripple, foam and spray code. It logs the
actual weapon's ripple callbacks. The test wall is not shipped map geometry.
Sentosa's southern beach has a pale sand bed, a wet shore band and a walkable
20–60 cm shelf. Its exact terrain triangles also supply movement height; the
opaque inland lawn ends before the shelf. Shade umbrellas and loungers sit on
the dry strip, and two deeper channels preserve the existing naval landing
lanes and ramp endpoints. Since the December 2026 rebuild the shore is three
curved bays and the sand follows it (`sentosa-ground.ts`). Offshore water continues into the fog. A static 512×256 byte depth map (128 KiB)
sampled from the same sand triangles lets the wave solver absorb energy in the
shallows and cap wave height to available depth. Surface displacement, normals
and foam fade smoothly over the last 55 cm of depth; dry sand carries no waves.
Solid Marina quay boundaries retain their reflected-wave behavior. This is an
authored gameplay beach, not surveyed bathymetry. Deep water stays blocked;
Sentosa does not gain Marina's swimming system. Visit any of the three
beaches; Ultra, sunny noon and a downward
view make the sand caustics clearest. `scripts/sentosa-beach-smoke.mjs` checks
sun/rain/night, waves, quality fallbacks, resize and the real FPS engine.

`scripts/shallow-water-smoke.mjs` checks submerged/dry treads, foreground exclusion,
weather/night, contact transitions, quality fallbacks and costs. Ultra also runs a 512² GPU height/velocity field
across a 32 m square around the player (`water-waves.ts`). It weighs all eight neighbours of a cell, so rings stay round. The square is drawn only inside the water's real outline (`ownWaterOutline` in `water-shore.ts` for a water with a mesh of its own); a rectangle round a curved shore takes in land. Bullet impacts launch
short wave trains, with a dedicated bore-and-power strength scale (~1× for the
issued rifle, 1.4× FN MAG, 2.7× CIS .50). Heavy rounds displace a wider cavity;
the 24 cm impulse ceiling preserves their amplitude below the 25 cm field limit.
Skipped and cover-weakened rounds retain their energy attenuation. The same
strength reaches fallback surface ripples. `scripts/water-calibre-smoke.mjs`
checks GPU amplitude/energy ordering, sustained .50 stability and real shots from
all three weapons. The local player's swimming position produces distance-spaced
paired wakes and restrained treading ripples. A 256²-cell rendered patch samples
the same field for displacement and normals, so reflections/refraction follow
the crests. The original bay remains the gameplay raycast plane. Raised impact
rings are suppressed where the simulation fully covers them; High keeps its
existing rings. Fixed 60 Hz steps are capped at four per draw, with reset after
large time gaps; texel-aligned scrolling preserves world positions, solid quay
bounds reflect waves and the outer simulation band absorbs them. Floating decks
do not obstruct propagation. Detail changes/disposal release both state targets
and patch geometry. Moving dragon boats feed bow shoulders, stern drawdown and
alternating turbulence into the same field (`boat-wake.ts`). Emissions follow
rendered local/shared poses, are spaced by distance with subframe timestamps,
scale with speed and reverse with the hull. A spare state channel stores diffuse,
short-lived stern froth; no new targets, geometry or draw calls are added. The
local field accepts at most two nearby boats, reserves impulse capacity for shots
and swimmers, and fades forcing before the absorbing border. The lightweight
hull-attached wake crossfades outside coverage and remains on High/reduced effects.
Stopped, destroyed, despawned and teleported boats leave no new trail. Remote
swimmer wakes remain future work. `scripts/boat-wakes-smoke.mjs`
checks the GPU field, foam decay, exact 30/60/144 fps results, fallback switching,
culling and combined boat/swimmer/shot rendering costs, and records a Marina clip. `scripts/water-waves-smoke.mjs` reads the actual GPU field
to verify propagation, overlap, damping, 30/60/144 fps equivalence, scrolling and
quay bounds, and captures a moving Marina preview. `scripts/ultra-water-smoke.mjs` checks foreground
preservation, preset restoration, texture lifetime, resize/2× density and real
Marina day/night/rain views using `scripts/fixtures/ultra-water.html`.

**District map.** M opens the whole district over the scene: sector names, every marker the mode shows (targets and vehicles on the range; loot, people and exits on an expedition, with labels), your position and facing, and a 100 m scale bar. M again folds it back into the corner minimap. On a touchscreen, tap the minimap.

**Visible contacts.** Expedition and arena maps show blue circles for allies and red diamonds for enemies while they are in the camera view with a clear line of sight. Range follows the rendered time and weather: 60 m in clear daylight, 30 m on a clear night, blending between them at dawn and dusk. Daytime overcast/showers/thunderstorm/monsoon/squall/haze ranges are 54/45/33/36/30/27 m; night halves those ranges, rounded to the nearest metre. Both map sizes display the current range. Cover and smoke hide contacts; turning away, leaving range or dying removes them. Expanding the map keeps the same visibility limit. Scent-revealing inserts retain their existing reveal, and map jamming hides all contacts. LAN uses the scene's shared automatic conditions rather than local overrides; cosmetic reduced-effects settings do not change contact range.

**Where fire came from.** Every hit that costs health or armour draws a red arc around the crosshair pointing at its source: the target that fired in a counter-fire drill, or, in the arena and expeditions, the shooter the host recorded (`hurtFrom` on the snapshot). Blasts draw orange. The arc is recomputed from where you stand and face every frame, so turning towards the shooter swings it to the top; repeated fire from one direction refreshes one arc rather than stacking, heavier hits draw thicker, and each fades out over about two seconds (`fps-hit-direction.ts`).

**Using supplies takes time.** F raises the selected recovery supply and E on a medical crate on an expedition uses it where it lies. The weapon goes down and the hands do the job: eating a meal in three bites (longer for bigger meals), winding a field dressing round the forearm, a medic pack opened and an injector pressed to the arm, an armour insert slid down into the carrier, magazines pulled from a pouch. The effect lands at a commit point near the end (`fps-healing.ts`), and until then nothing is spent. A fresh trigger pull, a fresh sprint, R, a weapon switch or a vehicle puts it away, as they would a reload; inputs already held when it started do not. You walk at about half pace meanwhile, and the HUD shows what you are doing and how far along. Enemy bots patch up too ([armory](ARMORY.md#enemy-issue-weapons)).

**Time of day and sun shadows.** World conditions has a **Time of day**: the Singapore clock (the default, and what LAN rooms use), or dawn, morning, midday, afternoon, dusk or night. The sun follows Singapore's real path — rising almost due east after 7 am, nearly overhead after 1 pm, setting in the west after 7 pm — and its colour, the sky fill, the sky and fog colour and exposure follow it (`world-lighting.ts`, applied by `world-atmosphere.ts` to each district's own sun and sky). By day the fill sits well below the sun so faces turned away read darker; dawn and dusk run warm and low; at night a dim blue moon is the key light. Clear night uses 0.24 ambient fill, 0.24 moonlight and 1.05 exposure. Direct moonlight supports navigation; geometry-based sky/moon visibility keeps sheltered areas dark, with NVG and local lights retaining a strong advantage ([night visibility](NIGHT-VISIBILITY.md)). The first-person modes cast sun shadows from a 2048² map about 130 m across that follows the camera, snapped to its texels so edges do not crawl (`fps-sun-shadows.ts`); **Sun shadows** turns them off, and they are skipped on software renderers. The weapon's own lights follow the same hour and direction.

**Rain.** `src/game/rain-effects.ts` draws the fall (streaks, impact rings, blown spray, and lit streaks under the
nearest street lamps) in four fixed draw calls; `world-atmosphere.ts` drives it. The fall is one pool, densest round the eye
and thinning steadily to the radius; distant streaks are drawn longer, fainter and faster than true so they read as rain. Rain follows the gust fronts in
`src/game/wind-gusts.ts`, the same fronts the trees and grass lean to in their shaders (keep the constants in step), on
the trees' clock: thin and near-vertical in a lull, slanted, denser and banded into sheets as a front passes, with wind
audio and lens drops following `air.gust`. At night the streaks dim to the sky's light and take the street lamps' baked
pools (`scene.userData.lampLight`, published by `world-night-lights.ts`), and lamp halos widen with the rain. With lens
effects on, `fps-lens.ts` adds a refraction pass: falling streaks that show the frame behind them shifted sideways. It
has no depth to go by, so it also crosses the carried gun. Reduced effects keep a steady fall with none of this; low
rain detail has no spray and no lamp streaks.

**Water on the lens.** `fps-lens.ts` draws it differently by how it got there: clinging beads in rain; bigger
splatting drops, more runners and a few soft smudges in heavy rain; a sheet that drains from the top after going under
or surfacing, with more slopped on each stroke; and a burst of fine spray from the side a round struck water.

**Rain on the gun.** The carried gun's surface patch (`weapon-surface.ts`) beads it with water while it is wet
(`setWeaponRain`): drops on the faces turned to the sky, runs down the upright ones, each a glossy dome. Wet metal
(`wet-surfaces.ts`) goes close to a mirror finish and reflects much more of the sky.

**Lightning.** `src/game/lightning.ts`, thunderstorm only: every 23 s a strike is drawn 420–680 m off, within about
45° of where the camera faces: a forked ribbon bolt from the cloud base to the ground (hidden by anything in front of
it), with up to three restrikes and a glow in the cloud; one strike in four is a sheet flash with no bolt. The flicker
stays in the bolt; the scene's own light gets one smooth pulse. Thunder (`fps-engine.ts`) follows by the strike's
distance at the speed of sound and is quieter from further off. Reduced effects draw none of it.

**District look.** Every district has a deliberate look (`src/game/district-look.ts`), chosen from six named presets that each derive from shared defaults (`LOOK_DEFAULTS`, the values first tuned on Marina) with only the fields that differ: `city` (Marina Bay, Raffles Place, Orchard), `heartland` (Queenstown, Toa Payoh, Tampines, Bishan, Yishun, Woodlands, Punggol), `heritage` (Chinatown, Kampong Glam, Little India, Katong/Joo Chiat, Geylang), `nature` (Bukit Timah, Upper Thomson, Jurong Lake, Pulau Ubin), `coast` (Sentosa, HarbourFront, Changi) and `industrial` (Tuas). Kit districts pass `look: '<preset>'` to `createSceneKit`; Raffles and Queenstown set `scene.userData.districtLook = districtLook(preset, sky)`; Marina keeps `MARINA_LOOK` (the city preset, pinned by test). `districtLook` also records the district's authored sky colour as a hue (`skyTint`, unit luminance) that the dome, haze and clouds take on top of the weather's sky, so each district keeps its own daylight. Wall feet are measured from the ground under them (the exposure field's alpha channel carries `groundHeight`), so graded districts keep their contact shade on hills; draped terrain sheets and sparse merged furniture are not treated as solid boxes by the sky-visibility bake. The world atmosphere then draws a gradient sky dome (zenith, paler horizon, sun glow, warm sun-side horizon at dusk, dark city-lit night) with soft clouds (`clouds.soft`; 0 draws the earlier flat-shaded blocky cells) that drift with the wind and follow weather (more and darker cloud in rain), and replaces three's fog in lit materials with height-aware haze that fades scenery into the sky colour behind it, so far towers recede while their tops stand clearer. Sky colours are authored as they should appear on screen and inverted through ACES at the hour's exposure. Daytime indirect light: after load, sky visibility within 70 m is baked in bounded 4 ms steps (about 1 s in all on this Mac) into the same world-space field the night visibility uses (`night-exposure.ts`, blue channel), then fades in; it scales only ambient light, adds ground-coloured bounce where the sky is hidden and on the lower walls, and darkens wall feet less while GTAO runs. The post chain's output pass applies a small grade (split tone, saturation, contrast) per hour and weather; the plain one-render path (low presets, software renderers) has no grade. On a software renderer the clouds skip their edge filtering. Surfaces vary without textures (`surface` in the look): repeated towers and blocks get a per-building value and warm/cool tint (instances grouped by an 8 m footprint cell, so a tower's stacked boxes match; plain meshes, which game code may move, get none), up-facing paving, roads, lawns and roofs get two scales of blocky world cells (9 m and 2.25 m) in value, lawn hue and roughness, so wet ground and reflections break up cell by cell, and walls get 4.5 × 3.3 m panels in value and roughness, a grimy foot that eases where the contact shade is already strong, and a lift towards the top of tall towers. Cells fade to their mean once pixel-sized. Paved ground also gets slab joints: a 4 cm line on a 1 m grid with a slight tone per slab, on grey up-facing ground caps and scaled boxes at least 2.5 m across (`paving` in the look; `PAVING_MIN_SPAN`), so lawns, coloured ground, road paint, vehicles and furniture stay plain, and Marina's promenade, already laid as separate 1 m slabs, is left as it is. Ground caps carry their world position in a `lookGround` attribute (`ground-surface-ownership.ts`), so neighbouring slabs share one grid. Asphalt gets occasional lighter and darker repair patches instead. Kit districts' `streetGrid` paints a darker gutter strip and a solid edge line along each carriageway, and a zebra crossing with a stop line on the approaching half of every arm where two grid roads cross; the three original districts' hand-built roads do not have these. Buildings get two rule-driven additions in every district. The window pass (`world-night-lights.ts`) also draws a ground storey on building-sized walls that stand on the ground: a darker plinth, a fascia, and in the window bays a glazed shopfront, a door or blank wall (`STOREFRONT`); a share of the shopfronts stay dimly lit at night, and towers on podiums and blocks on stilts get none. Behind that glass the shader draws a room by interior mapping (`nightRoom`, `INTERIOR`): the view ray first crosses the wall's thickness, where it can meet a frame, then is carried to furniture traced as real boxes (a counter across the back, shelving with goods down one side, a table near the glass) or to the room's shell (a back wall with a door and sign band, a tiled floor, a ceiling with a lamp panel), and the hit is lit from that lamp with falloff and corner shade, so things at different depths slide against each other as you walk past with no geometry or textures behind the glass; at a glancing angle the glass goes dark instead. Upper-floor windows are drawn by day and night in the same cells: dark glass with the room dimly behind it by day, lit rooms at night that settle to a plain glow far off. A building's upper floors are homes (`HOME_LAYOUTS`: living room, bedroom, kitchen, study, mirrored for half the rooms and varied in wall colour, timber, curtains and ceiling lamp) or offices (`OFFICE_LAYOUTS`), by the district's share in `district-interiors.ts`; Marina Bay, Raffles Place and Orchard get open-plan floors and meeting rooms under panel ceilings, every other district filing rooms and stockrooms under tubes. A district's `rooms` shares there turn some buildings into hotels, factories or schools instead (`SPECIAL_LAYOUTS`, two layouts apiece: twin and king hotel rooms with the beds' heads to a side wall; a machine hall and a conveyor line under racking; a classroom facing its board, and a laboratory): hotels in Changi, Sentosa and Marina Bay, factories in Tuas, schools in Jurong Lake and Bukit Timah. A wall material marked `userData.nightRooms` (`'hotel'`, `'factory'` or `'classroom'`) is all one kind, which is how Changi's airport hotel, Sentosa's hotel pair and the Tuas workshops are set. An authored pane (`userData.nightWindow`) carrying the same mark is one room's window (`PANE_ROOM`): the Sands towers' panes each show a hotel room, scaled so the compressed tower's pane is a 3.2 m window. All glass, authored panes included, reflects a worked-out cube map (`nightSkyBox`: the look's sky, a blocky skyline, the ground and a sun glint) by `nightFresnel` (`REFLECTION`). On the shopping belt the shops are designed shop windows (`SHOP_LAYOUTS`: fashion, jeweller, electronics, bookshop, cafe, sports, beauty, toys, florist, bags), each three traced boxes plus flat cut-outs standing in a plane (mannequins, pendant lamps, bouquets, a bag) and its own walls, floor, ceiling lights and back wall; they stay lit after dark and show some of their own light by day (`SHOP_WINDOWS`). Eleven more shops belong to the heritage streets (medicine hall, tea merchant, dried goods, textiles, garlands, spices, carpets, perfumery, kopitiam, kueh, tailor), and a district's `shops` list in `district-interiors.ts` names which ones its generated shopfronts show: Chinatown, Kampong Glam, Little India and Katong/Joo Chiat each have their own four. The rebuilt heritage districts' own terrace rows hide generated shopfronts behind their own dark openings, so their shopfront paint is marked as a shop wall instead (Little India's, Kampong Glam's, Geylang's and Katong's shophouse rows). Five more belong to the housing towns (provision shop, clinic, hair salon, tuition centre, bakery; with the kopitiam they are `HEARTLAND_SHOPS`), which Toa Payoh, Bishan, Tampines, Yishun, Woodlands, Punggol and Queenstown show on generated shopfronts; Queenstown's two shop rows and Yishun's retail wings are marked shop walls as well. Six more cover the rest (fruit stall, lighting shop, plant nursery, souvenir shop, surf shop, bicycle hire): Geylang, Upper Thomson, Sentosa and HarbourFront name their own lists for generated shopfronts, and Pulau Ubin, whose kampong houses are too low for generated shopfronts, has shop walls in the front bays of the two houses by the jetty (`kampong(..., shops)`). Each shop has two made-up brands (`SHOP_BRANDS`, none a real company's name or mark) spelt in a three-by-five block font with a mark apiece (`SHOP_FONT`, `nightSign`): the name stands high on the back wall and in white vinyl low on the glass, and the mark is on the bag on its stand, the toy boxes and the sports mannequins' shirts. They appear two ways: a district's `boutiques` share in `district-interiors.ts` turns generated shopfronts into them (Orchard only), stepping through the shops bay by bay so neighbours differ, and a material marked `userData.nightShopWindow` (true, or a list of shop names) is drawn as a glazed wall of shop units in 3 m bays, which is how Orchard's mall display walls show fashion shops under DESIGN / FASHION and the rest under BOOKS / LIFESTYLE. `scripts/fixtures/night-district.html?block=x,z` stands a plain building in any district for judging them, and `&offices=share,cbd` overrides its interiors, `&rooms=hotel:1` (or `factory`, `classroom`) its share of special buildings, and `&shops=share` its share of designed shop windows and `&shopset=name,name` which shops they are. `roof-detail.ts` runs last in a district's build and stands a parapet on bare box roofs and plant (a lift overrun, a tank, a row of condensers) on bare and capped ones, boundary scenery included; it skips roofs that are built on, walkable or pitched, adds one instanced draw, has no colliders and is ignored by shots. The same window pass runs rain streaks down from the roof edge of building-sized walls (`STREAKS`), and `streetGrid` sets a drain grate in each gutter every 24 m and a manhole cover in one lane about every 40 m. All of it multiplies the material's own colour and roughness in the same lit-material patch, from coordinates that move with the mesh, so instancing, tree wind and moving parts never slide the pattern; it is off on reduced effects and absent on software renderers. Box faces also wear (`surface.wear`, every preset since December 2026): on axis-aligned faces mapped 0–1 the way a box's are, the distance to each edge comes from screen derivatives, so edges within 4.5 cm tilt their shading normal outward like a chamfer the geometry does not have (fading once narrower than a pixel or two), walls get rain streaks hanging under each face's top and, on faces over 4.5 m tall, under each 3 m storey line (none on glossy materials), and soft blotches of ±7%. It adds no geometry and measured within frame noise on this Mac.

**Baked bounce light (prototype, Marina Bay only).** A district that sets `scene.userData.bounceLight` gets sunlight followed off its walls and ground for four bounces and stored in a grid of probes, in place of the look's one flat ground-coloured bounce (`bounce-bake.ts`, `bounce-volume.ts`). The probes sit on the night exposure field's cells (4 m apart, nine heights); each looks along 24 fixed directions at the same boxes the sky-visibility bake uses, with each box's own colour, so a shaded soffit or wall is lit from whichever side the sunlit ground and walls are, in their colour. The result is two 3D textures (a colour and a direction per probe) that every lit material reads twice a pixel, moving figures and vehicles included. The bake runs in a worker (`bounce-bake.worker.ts`, about 2.5 s for Marina Bay on this Mac, off the main thread) and the light fades in when it lands; it is for one sun direction, so it is baked again whenever the sun has moved 4°, about every quarter of an hour on the Singapore clock and at once when the time of day is changed. The sun's colour and strength, and so the weather, are applied in the shader. It is off at night, on reduced effects and on software renderers. Known limits: probes 4 m apart leak a little light through thin walls and cannot show anything finer; glass and foliage do not bounce light; only sunlight is followed, not the sky's own light; the sky light's sunlit ground still adds its share to walls, so open walls count some ground bounce twice. `r_gi 0` in the console shows the flat bounce again for comparison (not saved). `scripts/fixtures/bounce-light.html` shows any district that has it, with `gi.set(true|false)`; it needs a real GPU.

**Sun flare, haze dust and rain on the lens.** Over the finished frame (world and weapon) and under any vision device, `fps-lens.ts` adds what the eye's lens would. The sun flares (glare, diffraction spikes, a streak, ghosts through the middle of the view, a thin rainbow ring) when it is up and the weather lets it through (`sunFlareStrength`: full in sun, faint in haze, none under cloud); whether it is in sight is read off the frame, since the sky is the background colour cleared on the canvas, so a tower, tree, cloud or the gun in front of it hides the flare, eased so it fades rather than blinks. In haze, sparse dust specks hang in the air in three depths, slide with your movement and drift on the wind, and glint brightest towards the sun (`dustStrength`). In rain, drops land on the lens (more looking up, none under a roof or in a vehicle), merge, and once heavy run down leaving beads, then dry within a couple of seconds of shelter (`createLensRain`); each refracts the frame behind it, shrunk and upside down, dark at the rim. Thermal gets only the rain. Reduced effects or reduced motion thin the dust and drops. The canvas records `data-lens` as flare:dust:drops. Smoke: `pnpm test:fps:lens`.

**City lights after dark.** From late afternoon into night every district receives shared lighting (`world-night-lights.ts`): streetlamps on alternate kerbs every 30 m along the district's map roads, shorter path lamps spaced about 52 m apart over plazas and parks, with 8.5 m pools that leave substantial dark gaps, all standing clear of footprints, carriageways, water and raised decks. Their pools are baked into one top-down light map, clipping lamp-to-ground rays against authored solid footprints and traversal decks so walls and roofs block spill. Every lit material in the scene samples that map (no real lights, so hundreds of lamps cost one texture read and nothing recompiles at dusk); building-sized boxes, prisms and towers get a window grid, about half lit, fitted to each façade’s own edges and height, so rotated buildings and extruded sides keep complete panes. Authored apartment panes can opt in with `material.userData.nightWindow = true`; those surfaces light as whole panes, preserving the geometry of frames, grilles and recessed galleries. Queenstown’s six HDB slabs use this path, including upper floors and end windows. The opt-in survives static batching and material separation; it does not add procedural windows to the walkable structure. Stars and the moon come out on clear nights. Lamps, pools and windows fade in as the sun nears the horizon, are invisible by day, and go out in a blackout. The lamps are cosmetic: no colliders, and shots pass through them. Marina Bay water now follows the sky/fog colours and light direction, with its body, foam and glint dimmed after sunset; it no longer keeps daylight reflection colours overnight. This is an approximation of static ground lighting, rather than full dynamic point-light shadows.

In the ready/pause menu, open **Debug survival** for 1×, 5× or 10× maximum health, a health refill, and optional regeneration (10% of maximum HP per second after three seconds without damage). These tab-local settings persist through zone changes and apply to practice, solo bots and expeditions. Network rooms keep their normal health rules.

**Encik radio** adds Singaporean callouts for combat, reloads, low health/ammo, supplies and AI movement. The pilot can request contact and stuck callouts through its action interface. Voice uses the bundled [48-line Encik recording pack](ENCIK-VOICE.md); **Encik on/off** mutes only speech, with subtitles retained. The existing sound mute silences speech too. No API key is needed.

**Sound effects**: gunshots, footsteps and reload handling play bundled recorded takes, rotating so none repeats, with synthesis as the fallback. See [SOUND-EFFECTS.md](SOUND-EFFECTS.md).

**Looking at an alert.** While the banner at the top is about somewhere (a commander coming in, an air strike, a crate, a helicopter, a landing), hold **T** and the view swings round to it, follows it and closes in a little; let go and it goes back to where it was. Shooting lets go too. On a pad it is X held with nothing to use, and on a touchscreen a "Hold to look" button. It is off in a vehicle, on the horse and at the Merlion. The place comes from the same `offer` that wins the banner (`updateCombatEvents` in `fps-engine.ts`), so a new alert gets it by passing one; the turning is `look-at.ts`. It never follows an enemy through walls: once a commander has landed it stays on where he came down.

**Callouts, orders and chatter.** Hold **Y** for the callout wheel (on a touchscreen, the speech chip beside the menu chip). Steer with the mouse and release, or press a number. Its first page, **Orders**, is the only one bots act on, and it is drawn apart in teal: Gather on me, Move there, Hold position, Focus fire, Scatter, and Reinforce, which calls in a transport with a fireteam on expeditions (one per 150 s). Orders go to friendly bots within 60 m. The Tactical, Singlish and Banter pages are talk only: "Contact!" points at what is under the crosshair, and a "Knn" gets a retort from the enemy who heard it. Bots also bark on their own, in words set by their faction, rank and role. Barks show as speech bubbles, on a chatter strip under the minimap, and in the comms log's **Chatter** channel. Enemies are only overheard within 35 m. Subtitles only for now. See [callouts and barks](CALLOUTS.md).

The **Comms log** retains the latest 100 speech, kill and supply/travel entries. Filter All / Speech / Kills / System, expand to browse history, or scroll up without incoming messages pulling you back down. Expedition travel carries the log into the next district; restarting a round clears it. It is a local session log, not player text chat.

Optional AI commentary adds live captions and a Cast channel in FPS modes. Open the cast panel on the start or pause card to choose a voice, toggle screenshots and check usage. Streamer mode adds persona-led solo menu choices and pilot goals, a private sandbox wallet, and captions throughout. See [AI commentary and streamer mode](AI-CAST.md).

Use the **Fullscreen** button (or the browser's own shortcut) for immersive play; F is the recovery key. A denied fullscreen request falls back to an expanded viewport.

**Watch AI play** lets a local controller operate your character in practice, solo arena or expeditions. **Take control** returns to mouse capture; **Stop AI** or Escape pauses it. Choose Local planner for offline play, or LLM strategist for optional server-backed goals. Select an expedition destination on the island map to give it a checkpoint route. See [AI pilot and strategy plugins](AI-PILOT.md) for setup and limitations.

Approach Utility 01 or Falcon 01 and press E to enter or exit. Drive with WASD and Space brake; fly with WASD, Space climb, C/Ctrl descend and Shift boost. Land before leaving the helicopter.

The armory is accessed from each region’s FPS briefing or pause screen. It includes fixed weapon variants, cosmetic skins, armor and cosmetic vehicle wraps. Purchases, equipped loadouts, credits and XP persist in this browser. There are no real payments. See [armory details](ARMORY.md).

### Open world and solo arena

**Choose your starting location.** Before entering a new expedition, keep
**Random entry point** or choose one of the named entries using the dropdown or
numbered map. Facilities retain their fixed locations and owners. Starting
locations are locked during play; checkpoint travel and death respawns keep
their existing rules.

**Scene of death.** Falling holds the view where it happened: the camera drops with you, then lifts behind your body with whoever did it tagged beyond, over a recap of the killing blow and this life's numbers. An expedition moves on to the respawn map after 4 seconds (Space skips); an arena match counts down to the respawn. Players respawn after 6 seconds.

**Respawn descent and shader warm-up.** Choosing a beam on an expedition's respawn map flies down from the map camera into the eye, as the first entry does, with the mouse recaptured and the spawn shield held until landing (snapshots report at most 3 seconds of it). Arena matches have no aerial map and no descent. `warmShaders` builds everything before the map appears, drawing one real frame with a stand-in for each kind of figure, because real figures only arrive later. New figures are patched on arrival through `onFiguresAdded`, in one fixed order, since each partial state or order of those patches is a separate program. `keepShadersLinked` stops three deleting programs when a weapon's dress is disposed. What only some frames draw is drawn once there too: the lens flare and sun rays, the blur round a raised sight, the ripples of a shot into water. The landing ray is also cast once, because the ground's triangles are sorted where a ray first comes down. To measure hitches, use Chrome on the real GPU with the shader disk cache off: software renderers turn shadows and occlusion off and hide the cost.

**Facility warfare.** Each expedition district has independent command camps, forward posts, a supply depot, a garage and a helipad where space permits. Command camps have a central radio/map table, shelters, supplies and perimeter cover. Small sentry teams guard the camps while sector patrols cover the larger named areas, favoring routes that have gone unattended; at least half the living regular force stays on offensive assignments while targets remain. Patrol areas can exist without camps, and owning infrastructure does not guarantee secure streets. Capture intact enemy control equipment, destroy it with weapons, or rebuild a ruined site using shared faction supplies. Local infantry advantage advances timed work even if some defenders remain; sustained enemy pressure can suppress deployment. Posts reinforce squads, supply depots increase income, garages replace cars, and helipads replace helicopters. Ownership and equipment/fleet condition persist between district visits during the expedition. See [facility controls, sector patrols and rules](FACILITIES.md).

Inland districts have [paratrooper reinforcements](PARATROOPERS.md): finite squads descend under visible parachutes after a cargo flyover, sharing reserve limits and travel-persistent cooldowns.

Sentosa has [naval landing parties](NAVAL-LANDINGS.md): finite squads arrive by damageable landing craft through two southern beach lanes, independently of command-post ownership and within the existing population limits.

**Open world** connects every district through checkpoints. Look at loot within reach to see its card, and E takes it: weapons and inserts are equipped, medical supplies and food go on the belt for later, and loose rounds go into the reserve of a carried gun of that calibre. A weapon carries only its magazine; its rounds lie beside it. T crosses a nearby checkpoint. Fallen enemies drop the XM8, G36 or MG4 variant they carried, which E takes for the rest of the expedition; these are never sold ([enemy-issue weapons](ARMORY.md#enemy-issue-weapons)). Fallen friendlies drop their issued rifle or Ultimax; every dropped weapon leaves its rounds beside it, and soldiers on either side may leave dressings and, from regulars up, armor plates, better with rank. Temporary gear, health and ammo carry between districts; permanent armory purchases remain separate. The island locator previews routes and threat/loot tiers without resetting the expedition. See [zones and loot](WORLD-ZONES.md).

**Baked maps.** A few calculations take most of the time it takes to build a district, and a production build does them once for every player: cutting its roads, kerbs and paving out of its land (`street-ground.ts`), how much open sky each place in it sees by day and by night (`night-exposure.ts`), and which of two surfaces lying in one plane is cut away under the other (`surface-ownership.ts`). The results are stored as `map-<district>.bin`, about a megabyte a district and nearly all of it street ground (made in the same pass as the navigation graph by `scripts/navigation-bake-plugin.mjs`, put together by `scripts/lib/pack-district.ts`, format in `map-pack.ts`). Whatever builds a district for a player fetches its file first (`loadDistrictFiles`, or `farShore: 'wait'` for one built in steps, or the simulation's worker). The code stays the only source: everything else of a district is still built by it, the files are never committed, and `pnpm dev` works everything out from code. `BAKED_MAPS=1 pnpm dev` loads baked maps as the deployed game does, made afresh whenever one is asked for.

The shade and the cuts carry marks of the scene they were worked out for (`baked-answers.ts`), and a scene with other marks works out its own: an arena with cover of its own, or the whole-district free-for-all, which leaves the boundary barricades out. Nothing that depends on the hour is stored: where the moon shines, the sun's shadows and bounced sunlight are worked out as they were. Where a deployed district does any of this from code after all, the console says so once, with the reason, on a line that begins `[baked map]`. `pnpm check:maps` builds every district both ways and fails unless their colliders, climbs, shapes, cuts and shade agree. The build has no canvas, so anything that looks different without one can make the marks differ in a browser and not here: a green sign was once taken for leaves (`userData.sign`).

**Rays and triangles.** Three tries every triangle of a mesh a ray may touch. `shape-raycast.ts` divides any shape of 64 triangles or more into a tree, a branch at a time as rays reach it, and hands three only the triangles in the way, so every ray in the game gets the same hits for less. It is installed by `instanced-raycast.ts`, for the page and the match worker both. `withEveryTriangle` gives the plain search, for comparing.

**Walking into the next district.** While a border that can be walked through is within 320 m, from the start screen on, `expedition-standby.ts` builds the district beyond it: its whole engine, made by the same code as an ordinary load but taken in small steps (`district-standby.ts`) for about a fifth of each frame, on the page's own thread: there is no worker, and the service worker only keeps downloaded files. It rests three seconds after a crossing, and works harder when the player is about to arrive or nothing is moving. Even behind a still screen it waits for the driver: work sent faster than it can be done is still queued when the player sets off, and their first frames wait behind it. What the two districts share, soldiers above all, is made ready on the first loading screen (`buildsAhead`), so that few shaders are left to make in play. A first draw is waited for only where it used a shader not yet drawn with on that kind of target (`drawFirst`, which the loading screen's own draws go through too). Nothing is built while the view comes down to the player. It draws everything once into a one-pixel picture so that its programs and uploads are done, then waits. At the border `ExpeditionGame.tsx`, or `FpsGame.tsx` in training, hands it the player (`arrive`) and puts the old district away over the next seconds. If the player is there first, what is left is done at once behind the loading screen (`finish`). On a phone or a device with less than 8 GB of memory, or when the build failed, the crossing loads as it always did. A builder that should be built this way without holding up a frame has to be a generator that yields between its parts (`buildSentosaSteps` is one); any other works, but is one long step. Whatever calls such a generator has to `yield*` it, or nothing of it happens. Each program's first draw, for each kind of target, is followed by a wait until the driver is done with it (`'settle'`). Nothing it does may ask the driver a question with a program unfinished or frames queued, since the answer holds the player's frame: the shadow pass's programs are compiled with the rest (`shadowCompileSet`; three's `compile` leaves them out), and three's first-use checks are made in batches once all have linked (`readProgram`). Test it with a mouse: touch emulation makes the pointer coarse, which turns the whole builder off. The `blockplay-standby:start` and `:ready` marks and `standby.longest()` show how long it took and which steps were the longest. Which links can be walked, and how a road is carried over a border without a visible join, is in [PASSAGES.md](PASSAGES.md).

**Ground and grass.** Every district uses `ground-cover.ts` in first-person and exploration modes. It aligns low decorative lawn, road, plaza and paint caps with the existing terrain datum, preserving supported raised shores, elevated routes and water. A low piece that an obstacle is there for (a bench, a planter, a kerb) is left standing; `ground-cover.test.ts` fails on any map with a knee-high obstacle and nothing drawn in it. Soil gets continuous procedural colour/grain without downloaded textures. Nearby soil carries one bounded instanced draw of short, tapered grass tufts, with shader wind and distance thinning; placement refreshes only on crossing a 4 m cell. Mobile/coarse-pointer and reduced-effects modes lower density and reach; reduced effects also stop wind. Grass has no colliders or ray hits and is explicitly excluded from sun shadow casting, while receiving existing shadows. The rain surface uses the same corrected low caps and authored walk surfaces, so impact rings stay above visible ground. Paved areas and water remain free of grass. Tuas retains hardstanding with soil detail and grass only on its tree verges.

**Plants that move.** Trees and planting sway on the GPU (`tree-wind.ts`): every tree part carries its root and height, bends from the root with the weather's wind, and its leaves flutter; gusts cross the district as fronts in the direction the rain drifts. Each tree also stands a little out of plumb (up to 3.5% of its height, fixed per tree, in the shader only). Grass takes the same wind (`ground-cover.ts`): it leans downwind by `grassWindLean(wind)`, long swells lay it over and metre-scale waves run through them, and each tuft trembles in still air. `foliage-disturbance.ts` is what has just shaken the plants, one small set of uniforms per scene that both shaders read: every bullet strike (`fps-effects.ts` `impact`) shakes the foliage within 1.5 to 2.6 m, every shell, grenade and wreck blast (`combat-event-visuals.ts` `blast`) throws trees back within 16 to 20 m and lays the grass flat away from it, and both ring back to rest in about two seconds. The player on foot, the car and the helicopter part the grass they stand in (`setFoliageBodies`, from the engine each frame). At most six hits and four bodies are live at once; a burst into one crown is one hit. All of it is drawn only: bullets, sight lines and movement use the authored, undeformed geometry. Reduced effects and reduced motion empty the field, hold the grass still and damp the trees. Plants also vary without any extra geometry: every tree part takes an instance colour from `treeTint` (a green of its own per tree, from where it stands, with each crown part a touch different; trunks vary only in value), grass blades in a tuft are three lengths, the lawn's green drifts between drier and lusher patches, and about one near tuft in six inside scattered drifts carries a small white, yellow or pink flower (two triangles, near tufts only). `scripts/fixtures/vegetation.html` shows any district's plants under a chosen weather and hour, with `veg.hit(...)` and `veg.bodies(...)` to try the reactions.

**Moving air.** Anything that shoves the air feeds one small field per scene (`airflow.ts`), and trees, grass, water, mist and loose leaves all read it. Five kinds: **downwash** under every turning rotor (the Falcon, raid gunships, transports, attack and streak drones), which falls as a column, runs outward along the ground or water and fades with height and speed; **slipstreams** round the Humvee, event lorries and the districts' trains; **blasts**; a **gun's jet** at the muzzle; and the **wake** a round leaves beside its path. Gunfire goes by distance and by the round: the jet reaches a metre or three, so a standing rifle leaves the grass alone, a crouched one stirs it and a prone one lays it over, a pistol does little and a .50 flattens it even from standing height. Suppressors take most of the jet away and compensators turn it sideways. Water also ruffles with the weather's wind, in the same gust fronts the trees meet, with whitecaps in a squall. To add a source, pass a rotor or body to `setAirSources`, or call `registerSlipstream`, `airBlast`, `gunBlast` or `shotPassed`. It is presentation only (no vehicle, bullet or person is pushed), costs nothing in still air, and is off under reduced effects. `scripts/fixtures/airflow.html` shows any of it in any district.

The open world also has **combat events**, more often and more dangerous in higher-threat districts, each announced by a banner, the comms log and usually a ring on the ground and the map. Most land where the district is busy (wherever patrols have been fighting), not on you; anything more than 130 m away is news in the comms log rather than an alarm. Artillery mixes stationary strikes with three salvos advancing along a marked path; leave a moving barrage sideways. Stationary artillery and mortar fire land in a marked ring (get out, or go prone behind something solid; a mortar stops when you kill its two-man crew). An air raid's bombs come from straight above, so get under a roof. A raid helicopter has a shootable pilot controlling its mounted gun and zero to two optional rifle passengers. Kill a rifleman to remove that gun; pilot loss forces an emergency landing and survivors evacuate. Troop helicopters use the same crew rules but deliver their rappelling soldiers and leave. Break line of sight or shoot the hull down. A loitering drone circles, locks on (rapid beeps) and dives; shoot it or get out of its sight. A rooftop sniper's scope glints before each shot; it is always within rifle range of whoever it is watching, so you can shoot back. Tear gas hurts through armour, smoke blinds everyone, and a blackout jams the map and, at night, the lights. A supply drop is a race for the crate against the patrols. Fallen patrols return through operational command posts; factions without one receive slower reserve transports through authored outer entry points. **Debug survival** can switch random events off and call any of them in on demand. See [combat events](COMBAT-EVENTS.md).

Match menus follow the Open World sequence: choose a map, load it, then choose
settings and a starting loadout over an aerial view of the playable area.
Free for All, Team Deathmatch and Hardpoint offer island arena pickers with all
23 regions in solo and hosted matches. See [arena layouts](TEAM-ARENAS.md). Online players connect to a room before loading its arena.
Free for All's host can adjust bots on the loaded ready screen. Starting gear
choices apply to the first life and stay separate from the saved Store loadout.
Match spawns are assigned automatically, with no landing-zone picker. Starting
a match or range uses the aerial zoom-in and scrolling insertion briefing;
reduced motion and Skip intro use the same behavior as Open World.

The legacy debug **Solo arena** runs locally against up to six bots (Black Kite contractors, who fight only the player) with mixed, assault, tank or sniper compositions. The full local build labels this entry **LAN arena**; choose **Solo vs bots** inside it. Multiplayer host/join requires the separate LAN server.

Bots, other players and expedition locals share one articulated character: soldiers walk, strafe, crouch, go prone, ride in vehicles, keep both hands on their weapon, flinch when hit and fall when killed (a falling body never blocks shots). Locals look toward you, turn to face you nearby, wave as you arrive and gesture when you talk to or buy from them.

FPS modes share a lightweight local minimap using regional road data: practice shows targets and parked vehicles, expeditions add vehicles, loot and checkpoints, and expeditions and arenas show visible allies and enemies within a time- and weather-dependent range of up to 60 m. Regional collectible maps and companions remain separate. Cars and helicopters are available in FPS practice, legacy debug arenas and expeditions. The bounded Free for All, Team Deathmatch and Hardpoint arenas are infantry-only. Expeditions add AI car crews and delayed fleet replacements; [open-world vehicle rules](OPEN-WORLD-VEHICLES.md) describe boarding, crew exits and respawns. See [mode comparison](FEATURE-PARITY.md).

## Install it

blockplaySG is an installable app. Use **Install** on the main menu's install
card on Chromium browsers, or Share → Add to Home Screen on iOS (the card's
Install shows those steps there). An installed copy keeps the
build on the device: districts you have already opened play with no network,
since each district's geometry is built in the browser. The optional companion,
live Street View and LAN rooms still need one. See [installable app and offline
play](PWA.md) for what is cached, how updates are offered and how it is tested.

## Local setup

For HTTPS hosting with the companion backend, see [Cloudflare deployment](CLOUDFLARE.md). It includes the GitHub Actions deploy that runs on every push to `main`, CLI deployment, private runtime secrets and local Worker preview.

Use Node 22.12+ and pnpm 11.22.0, pinned in `package.json`.

```sh
pnpm install
pnpm dev
```

If pnpm is unavailable, use `npx --yes pnpm@11.22.0 install` and `npx --yes pnpm@11.22.0 dev`.

`pnpm-workspace.yaml` enforces a two-week dependency cooldown (`minimumReleaseAge: 20160`), with strict checking and no exemptions. Preserve this configuration and the lockfile.

### Below the street

Changi's station is the first place under the ground (2026-12-26). What a district sets, with `changi-station-layout.ts` as
the example:

- `bounds.cellars` (`region-collision.ts`): the hole's outline, its one lowest floor, the height feet must be under to
  count as in it, and the openings where the street has no ground. Every other floor, the street's own slab over the hole
  included, is a walk surface. `groundHeight` still answers for the street, so nothing above notices. Code that knows
  where somebody stands asks `groundUnder(bounds, x, z, feet)`.
- `scene.userData.storeys[arena]`: which floor a place in an arena means when nobody has said, for spawns, patrols and
  rings. A spawn may give its own `y`.
- `scene.userData.cellarLight` (`cellar-light.ts`): the light of its lamps, how far daylight comes in under an opening, and
  the hall over it. Without it, everything down there is lit as if the street were not on top.
- `openings` on the street ground (`street-ground.ts`), or its hidden underlay covers the hole.
- Merged meshes that every look meets take `lazyRaycast(mesh, 12)`. Without it a bots' match in the station ran about
  thirty times slower than in other places.
- Glass to be shot through has `userData.bulletGlass` on every one of its materials.

### Optional AI companions

Read [companion abuse protections](COMPANION-SECURITY.md) before exposing an AI endpoint publicly. Validation and process-local rate limits do not replace authentication or durable spending controls.

These are **not enabled in the public game-only demo**.

Set private `OPENAI_API_KEY` in `.env` or `.env.local`, then run `pnpm server` alongside `pnpm dev`. The server reads those files; Vite proxies `/api/adventure/*` to `127.0.0.1:3001`. Restart the server after changing credentials and restart Vite if its proxy configuration is stale.

The key needs access to **gpt-5.6-luna** for request interpretation and **gpt-live-1** for voice. Never put an OpenAI secret in a `VITE_*` variable or browser code.

- **Marina 3D:** “give me something closer”, “take me to the museum” and “skip this stop” change an existing objective and its HUD/minimap/in-world highlight. Stamps are preserved.
- **Marina Bay, Queenstown and Raffles Place:** educational questions select from 18 curated, source-linked learning cards. Queenstown and Raffles Place guides are education-only. The four later districts have no reviewed cards yet and show no guide; see [districts](DISTRICTS.md).
- **Voice:** requires microphone permission and HTTPS or localhost. Plain HTTP at another computer’s LAN address is insufficient. Audio failure leaves text usable.

“Closer” uses deterministic straight-line distance, not navigable route finding. Local game logic validates destination IDs, checks arrival and rejects stale responses after resets or region changes. See [companion architecture and tests](ADVENTURE.md).

### Multiplayer weapon pickups

Hardpoint, Team Deathmatch and Free for All let you pick up weapons dropped by
fallen players and bots, including allies. Look at a nearby weapon and press E,
or tap its pickup button. It replaces the appropriate carried weapon and comes
with a full magazine plus compatible spare ammo, up to your rig’s capacity.
Pickups last for the current life; respawning restores your chosen loadout.
The host resolves competing claims. Drops expire after 45 seconds, with at most
24 on the map. Open-world weapon and ammunition drops remain separate pickups.

### Match score

TDM, FFA and Hardpoint score more than eliminations (`src/game/match-score.ts`,
host-owned, sent as `snapshot.score`). Team totals, the FFA kill limit and the
winner are unchanged; score ranks players on the scoreboard (within a team, and
as the FFA tie-break) and, outside Hardpoint, charges streak rewards.

| Award | Points | When |
| --- | --- | --- |
| Elimination | 100 | Any enemy kill with a weapon or grenade |
| Streak elimination | 50 | A streak reward made the kill; nothing else stacks on it |
| Headshot, Longshot, Point blank | 25 each | Gun kills: through the head, from 40 m or more, within 3 m |
| First blood | 50 | First enemy kill of the match |
| Double, Triple, Fury kill | 25 / 50 / 75 | Kills within 4 s of the last |
| Bloodthirsty, Merciless | 50 / 100 | Fifth and tenth kill in one life |
| Revenge | 25 | Killing whoever last killed you |
| Avenger, Savior | 25 each | Team modes: the victim killed a teammate in the last 4 s, or was hurting a living one in the last 2 s |
| Buzzkill, Shutdown | 25 / 50 | The victim was within 100 of a reward, or had five kills that life |
| Comeback, Survivor | 25 each | After three deaths without a kill; with 25 health or less |
| Zone defence, Zone assault | 25 | Hardpoint: the killer, else the victim, stood in the active zone |
| Zone held | 50 | Hardpoint: each 5 s of uncontested hold |
| Assist | 20–75 | Damage dealt in the 10 s before someone else's kill, at 0.75 per point |
| Recon assist | 20 | Team modes: a teammate kills an enemy your recon has marked |
| Equipment destroyed, Interception | 50 / 15 | Breaking an enemy reward; your interceptor stopping a grenade |

A kill arrives as one award listing its parts, shown beside the crosshair for
four seconds (`MatchScoreFeed`). The scoreboard gains SCORE and A columns.
Everything except the base elimination, the zone bonus and hold time (which the
streaks already counted) also charges streak rewards through `streaks.bonus`
in TDM and FFA, so a reward can arrive in fewer kills than its cost divided by
100. Hardpoint rewards stay on kills and hold time: with the extra charge, bots
left stations unheld on the tight courts.
`scripts/fixtures/score-feed.html` shows the awards and the scoreboard alone.

### Match streak rewards

Streak rewards are part of the loadout. Before starting TDM, FFA or Hardpoint,
press **Loadout & scorestreaks** on the deployment view (or **Choose loadout &
scorestreaks** in the match menu) to open the Deployment Locker: beneath the
weapon columns, every reward the mode allows is a card in the same style as the
weapon variants. Pick three and save them with the weapons. The choice is
remembered per mode on the device and restored at the next match; once the match
clock runs the row is read-only. The locker can also list what each bot carries. Each bot
draws its own three at random when it joins (`randomStreaks`, on a seed stream
of its own in `arena-rules.ts`). Press **4–6** or tap a HUD reward
to activate it. Ground equipment and Precision Strike first show a placement
preview: aim at clear ground and fire / tap **Deploy here**, or cancel with
Escape. Equipment places within 8 m; the strike designator reaches 250 m and can mark the ground beneath an enemy you aim at.
Protected spawn locations and obstructed placements are refused without
spending the charge. The host confirms guest activations.

| Reward | Points | Duration and effect |
| --- | --- | --- |
| Kestrel Recon | 300 | Shootable drone, last-known positions every 3 s; 15 s, or 10 s in FFA. |
| Signal Jammer | 400 | Shootable 20 m recon jammer for 15 s; objective and ordinary visible contacts remain. |
| Guardian Interceptor | 400 | Three enemy thrown grenades within 6 m and clear sight; expires after 20 s. Team modes only. |
| Hunter Drone | 500 | Launches along aim, then reuses autonomous search, lock, reacquisition and dive; up to 30 s. Two-second target lock warning. |
| Precision Strike | 600 | 250 m designator; 14 m blast radius, full 400 damage within 7 m, falling to 120 at the edge, after a visible 3 s warning. Solid overhead cover protects. |
| Sentry Turret | 700 | Shootable 25 m turret with a fixed 90° arc; 0.75 s acquisition, three-round bursts, 18 s lifetime. Smoke breaks targeting. Team modes only. |
| Supply Drop | 450 | Mark ground within 8 m; a crate lands after 3 s and waits 30 s in all. The first operator within 2 m, friend or enemy, gets one of their other rewards ready (drawn at random from those they do not hold). Cannot be shot. |
| Blackout | 750 | Removes every enemy recon drone, jammer, interceptor, sentry, hunter and gunship. For 12 s the enemy has no recon picture anywhere and cannot deploy rewards. Ordnance already falling and crates are untouched. |
| Rolling Barrage | 800 | 250 m designator, 3 s warning, then five shells 7 m apart walk away from the caller along their aim, one every 0.6 s. Each: 9 m radius, 300 damage within 5 m falling to 90 at the edge. Solid overhead cover protects. |
| Warden Gunship | 900 | Armed drone hovering 16 m above where it was called (needs 8 m of open sky). Fires three-round bursts of 14 at any enemy within 40 m it has a clear line to; 150 HP, 25 s. Team modes only. |

Hardpoint grants 100 charge per ordinary kill, a single +25 bonus when either
combatant is in the active hill, and 10 charge per uncontested second personally
held, capped at 200 holding charge per life. These are separate from team score.
Death resets progress; earned rewards survive, one charge per slot. Each slot
can be earned once per life; thresholds never loop. Streak kills count toward
normal kill scores but do not earn more streaks. Spawn protection and team
allegiance apply to all streak damage. One reward of each type may be active
per team (per owner in FFA). Leaving removes the owner's devices and drone;
reset/end clears rewards. Bots earn, deploy, evade warnings and shoot devices
under the same rules. These rewards are separate from rapid double/triple-kill
callouts and do not appear in Training or Open World.

Rules and wire validation live in `src/game/match-streaks.ts`; host integration
uses `arena-rules.ts` / `arena-runtime.ts`, presentation uses
`match-streak-visuals.ts` and `components/MatchStreaks.tsx`.
`scripts/fixtures/streak-menu.html` shows the locker with its streak row on its own
(`?mode=`, `&locked`, `&width=390`, `&selftest`).
`node scripts/match-streaks-smoke.mjs` checks the real renderer, guest path,
keyboard, touch layout and placement (Vite 5231 / Chrome CDP 9391 by default).

### Optional LAN multiplayer

```sh
pnpm lan
```

This builds the app and serves it on port 4173. Players open the same server URL, then host or join a room. Matches support up to four humans and six bots, using WebRTC with host-authoritative combat.

This is intended for a trusted local network, without Internet matchmaking, external STUN/TURN or host migration. Firewall rules and Wi-Fi isolation can block peers. See [LAN setup and role plugins](LAN-ARENA.md).

The LAN and companion servers are separate. Neither automatically proxies the other.

### Optional Street View

The live viewer is separate from the authored worlds. The public deployment ships no Google browser key unless a `GOOGLE_MAPS_DEMO_API_KEY` build variable is set, so the viewer reports itself unavailable there; the authored districts never need one.

1. Enable Maps JavaScript API in a Google Cloud project with billing.
2. Restrict a browser key to the required APIs and your localhost/deployment referrers.
3. Set `GOOGLE_MAPS_DEMO_API_KEY` in `.env` or `.env.local`. The viewer falls back to `VITE_GOOGLE_MAPS_API_KEY` if it is absent.
4. Restart Vite and select Street View.

These Google browser keys are exposed to the client by design; referrer/API restrictions matter. Static capture scripts use only the Static-enabled `VITE_GOOGLE_MAPS_API_KEY`. Never reuse this browser configuration for private server secrets.

The viewer retains Google controls, dates and attribution. Panorama availability and exact positions are not guaranteed. See [Google Street View documentation](https://developers.google.com/maps/documentation/javascript/streetview).

## Reference images and model work

The worlds use authored solid geometry informed by cached street-level images. They are not automatic photo reconstructions. The earlier four-photo depth experiment is retained but inactive under `public/reconstruction/marina-bay/`.

Each region’s references are under `reconstruction/<region>/references/`. Transfer these caches between computers to avoid repeating requests. Keep attribution, camera settings, checksums and review notes alongside images.

```sh
pnpm references:inventory
pnpm marina:usage
pnpm marina:browser-capture --batch --dry-run
pnpm references:static --plan reconstruction/marina-static-quality-plan.json --dry-run
```

Browser capture requires Vite and Chrome remote debugging on loopback, default port 9223. Regional batches accept `--plan reconstruction/raffles-browser-plan.json` or `--plan reconstruction/queenstown-expansion-browser-plan.json`. Static quality plans also exist for Raffles Place and Queenstown.

Remove `--dry-run` only when intentionally fetching missing references. Complete caches are reused. Browser captures block Static endpoints, but browser Street View may have separate billing.

Run captures serially and keep the capture tab foregrounded. Do not run browser smoke checks during capture: metadata can change before pixels repaint. Successful capture still needs visual review.

See [capture history](../reconstruction/README.md) and the [Marina workflow](../reconstruction/marina-bay/references/WORKFLOW.md). Static authorization and usage limits belong in [PLAN.md](../.agents/PLAN.md) and the usage ledger.

## Testing

`node scripts/fps-dark-night-smoke.mjs` compares the old and new night presets in the same grey calibration yard (Vite before on 5187, candidate on 5188, Chrome on 9228, both using the current `vision-render.html` fixture). It checks unlit ground, retained streetlight pools, basic/advanced NVG, unchanged daytime floor lighting and dark water, then captures three districts, portrait, dusk and storm night. Evidence is saved in `.cache/fps-dark-night/`.

FPS handling checks use an isolated Chrome with remote debugging on port 9228 and Vite on 5175: `pnpm test:fps:handling` and `pnpm test:fps:survival`. Set `FPS_APP_ORIGIN` to the VM’s HTTP LAN address to verify startup outside localhost. The survival check creates a zero-bot fixture through the engine’s public API, then verifies authoritative boosted health, regeneration, refill and reset. `pnpm test:fps:field-kit` (same ports) opens the M district map, waits for counter-fire to draw a hit-direction arc, uses and then interrupts a field dressing, captures dawn, midday, dusk and night, and checks an expedition's district map; screenshots land in `.cache/fps-field-kit/`. It needs pointer capture, so on macOS run Chrome headless (`--headless=new`) or keep its window in front.

```sh
pnpm test
pnpm build
pnpm build:sites
```

The production build has a nonblocking large-chunk warning for the game/Three.js bundles.

Browser checks require a running app and a separate Chrome profile with remote debugging. Run them serially; some reset the demo armory save on the test origin. Do not use a personal browser profile.

| Checks | App / Chrome defaults | Notes |
| --- | --- | --- |
| `pnpm test:browser` | 5173 / 9223 | Regional rendering, movement, camera, resets and mobile layout |
| `pnpm test:adventure` | 5173 / 9223 | Mocked companion, voice, failure and race checks |
| `pnpm test:fps`, `test:armory`, `test:vehicles`, `test:fullscreen` | 5175 / 9224 | Override with `FPS_APP_ORIGIN` and `FPS_CHROME_ORIGIN` |
| `pnpm test:arena:solo`, `test:expedition` | 5175 / 9228 | See script headers for origin overrides |
| `pnpm test:combat-events` | 5175 / 9228 | Debug truck, helicopter and barrage in a real expedition, then an unattended soak (`COMBAT_SMOKE_SOAK` seconds, default 150) that needs a strike from the director |
| `pnpm test:touch` | 5175 / 9224 | Thumb sticks, analog pace, trigger-drag aim and the district sticks, in an emulated phone. `TOUCH_SMOKE_PACE=4` on a software renderer |
| `pnpm test:console` | 5175 / 9224 | The drop-down console over a range round: play carrying on under it and the mouse coming back after, typing kept from the game, cheats behind `cheats 1`, health and position written through `/game/player`, a pipe, and a `watch` panel that outlives the console. `CONSOLE_SMOKE_PACE=4` on a software renderer |
| `pnpm test:fullscreen:mobile` | 5175 / 9224 | Immersive phone play in both orientations: the scene owns the screen and the HUD stays inside a stand-in safe area |

Use the normal development build for full-feature browser checks; the Sites build intentionally disables online features. `pnpm test:adventure --live` spends real model credits for text checks; other failure/voice checks remain mocked. Actual microphone and listening quality need human verification.

LAN transport/multiplayer and checkpoint-travel checks have separate prerequisites in [LAN documentation](LAN-ARENA.md) and [Open world documentation](WORLD-ZONES.md). Browser diagnostics are saved under ignored `.cache/` folders. If a VPN proxies localhost, set `NO_PROXY=127.0.0.1,localhost`.

## Deployment

### Public deployment: Cloudflare Workers

The [public demo](https://blockplaysg.fun/) is the Cloudflare Worker, reached
through the custom domain `blockplaysg.fun` and also at
`blockplay-sg.sunjc826.workers.dev`. Every push to `main` builds and publishes
it through [GitHub Actions](CLOUDFLARE.md#github-actions-this-repositorys-default),
then verifies the live site; `pnpm deploy:cloudflare` does the same by hand.

The Worker serves the game and the companion API from one origin. Multiplayer
host/join is unavailable there — the LAN rendezvous server is not deployed — and
live Street View needs a `GOOGLE_MAPS_DEMO_API_KEY` build variable. The
companions answer only while the Worker carries its private `OPENAI_API_KEY`
secret, and return a clear unavailable response without one; `/api/health`
reports which. See [Cloudflare deployment](CLOUDFLARE.md) for secrets, the
custom domain and preview.

### GPT Sites static build

`pnpm build:sites` emits a `dist` for a static, game-only host, and
`.openai/hosting.json` identifies the Site it was published to. That build
disables AI companions, host/join and Street View, and deliberately excludes the
local Google browser key. Do not include `.env` files or server secrets in an
archive.

This path is **not** what `blockplaysg.fun` serves, and nothing publishes it
automatically: reuse the existing Site, and deploy output built from the exact
source revision. GitHub pushes alone do not update it. New Sites start private;
this project's audience was explicitly changed to public. Preserve that audience
unless asked to change it.

Adding a key alone does not enable AI there: the companion backend must first be
adapted to the Sites runtime, configured with server-only secrets and re-enabled
in the client.

### Other hosts

For the same game-only experience, install with `pnpm install --frozen-lockfile`, build with `pnpm build:sites` and publish `dist`. Use the normal `pnpm build` when intentionally configuring the optional integrations.

For a full companion deployment, `pnpm build` then `pnpm server` serves assets and the two companion endpoints on `127.0.0.1:3001`. Put it behind an HTTPS reverse proxy with authentication/access controls and an explicit `ADVENTURE_ALLOWED_ORIGINS` value. The origin and rate checks are not authentication.

To serve companions and LAN from one origin, route `/api/adventure/*` to the companion server and `/api/lan/*` to the LAN server. Add any Street View deployment origin to the Google key’s allowed referrers and rebuild after changing browser variables.

## Code map and persistence

- `src/App.tsx`: path router (`src/lib/routes.ts`). `/` is the player menu
  (`components/GameMenu.tsx`) with `/training`, `/world` and `/store`; `/debug`
  is `src/DebugApp.tsx`, the original all-modes shell (region/mode selection,
  Street View, LAN lobby). Old `/?room=` invites redirect to `/debug?room=`.
- `src/components/PlayLoading.tsx` and `game/play-load-stages.ts`: the loading
  screen over a district load. It stays until the engine reports ready, shader
  compiling included (`warmShaders` in `fps-engine.ts` reports the share of
  programs linked), and gives way to the game's own start card only after 120 s
  of silence.
- `src/game/shader-warm.ts` and `components/ShaderWarmBar.tsx`: the menu
  compiles the range's shaders before a district is picked, one program at a
  time in a throwaway WebGL context, and shows a progress bar along the top
  edge. A range load makes a new renderer, but the browser's own shader cache
  is keyed by source text and shared across contexts, so the game's later link
  of the same text is a hit. The list of texts is `/shader-warm.json`
  (`shader-manifest.ts` packs it), recorded by `pnpm shaders:capture` from a
  real load of the built site; the deploy workflow writes it into `dist`, it is
  not committed, and a dev server has none. `createFpsSurface` holds the
  warm-up for as long as a game renderer lives. One pass per list
  (`localStorage` `blockplay-shader-warm`). Recorded at default graphics
  settings in Marina Bay, Bishan and Chinatown ranges: other presets, modes and
  districts hit only what they share with those.
- `src/components/StartingPointPicker.tsx`: Training and Open World open on a
  schematic Singapore map divided into 23 selectable game regions. Preview a
  district, then confirm to build the game. Each mode remembers its last
  confirmed start; the pause card's district button returns to this picker.
  The map fits the viewport with a fixed deployment dock on phones; compact
  maps use numbered regions with previous/next district buttons. Hover,
  selection and deployment reuse the published ElevenLabs glass menu cues.
  The arena modes choose in two steps on the same screen: a district on the
  island, then that district on its own map with each of its arenas drawn where
  it lies (most have one; Marina Bay has two). The named sectors behind come
  from `src/data/region-sectors.ts`, fetched when the picker opens. The arena
  buttons in the side panel do the same job where the map is not shown.
- `src/components/*Game.tsx`: game views and HUDs; `SingaporeMap.tsx`: island locator.
- `src/game/life-size.ts`: market halls, food stalls, street stalls, produce counters, tables, benches, planters, bicycles, crates and racks at the size they are in life, on every scene kit as `kit.life`. When the district is finished, everything hard in a 256 m square becomes one mesh, and squares with little in them join their neighbour; each corner carries the number of the material it is made of (`surface`, read by `patchSurface` in `fps-surfaces.ts`), so a round still sounds of wood on wood. Adds no colliders, so the district gives each its own (`kit.fill` for tables). Rules: `docs/LEVEL-DESIGN.md`, "Sizing the world and its props together".
- `src/game/street-props.ts`: twenty-five reusable street decorations (thirty-five with the plants from `vegetation-props.ts`), with fixed fixtures and cosmetic break/tip reactions. Catalogue sizes are the measured geometry and a unit test holds them there. `/prop-designs` previews them; `street-prop-sites.ts` records named furnishing areas and `district-street-props.ts` validates complete arrangements. Counts follow use, with a 240-object ceiling. [Singapore research](SINGAPORE-PROP-RESEARCH.md) records sources and design inferences. See [street props](STREET-PROPS.md).
- `src/game/*-scene.ts` and `*-collision.ts`: authored worlds and deterministic collisions.
- `src/game/fps-engine.ts`: shared FPS rendering/input; `arena-*.ts`: bots and match rules.
- `src/game/character-rig.ts`: articulated, procedurally animated humanoid (IK limbs, gait, stances, gestures) shared by arena bots, remote players and expedition NPCs. The head is a faceted skull with a modelled face (jaw, chin, brow, nose, eyes, ears, hairline) and faceted hats, lofted from rings by `character-shapes.ts`; review them with `scripts/fixtures/character-lineup.html?set=faces`. Also: `character-looks.ts` dresses them by role, in their faction's uniform from `arena-factions.ts`, including shader-printed camouflage and sewn badges. Pose review: `scripts/fixtures/character-render.html`, uniforms: `faction-uniforms.html`, in-district: `character-world.html`.
- `src/game/character-models.ts`: MakeHuman soldier models (`public/models/people`, built by `scripts/characters`) that the skinned rig draws on its own joints for arena soldiers of the armed forces and Black Kite, keeping its built body unseen for shots. See [Character models](CHARACTER-MODELS.md).
- `src/game/hand-model.ts`: the modelled first-person glove and sleeve (`public/models/hands/glove.glb`, built by `scripts/characters/hands.py`), which copies the joints of the plain hands the animation poses. See `docs/FIRST-PERSON-BODY.md`.
- `src/game/arena-factions.ts`: who fights for whom. Players and friendly squads are the Armed Forces; enemy squads are Black Kite mercenaries; an event's crew fights for whichever side owns the event. `hostile` decides who bots target and whose rounds hurt whom. `faction-heat.ts` holds each side's per-sector heat. See [factions](FACTIONS.md).
- `src/game/sector-patrols.ts`: independent sector assignments, waypoint leases, physical visit history, stale coverage, bounded investigations and patrol diagnostics. Camp footprints and faction heat are separate inputs. `pnpm analyse:battlefield` reports duties and sampled sector coverage alongside movement and timing.
- `src/game/range-armory.ts`, `src/game/range-armory-visuals.ts`: Training's gallery wall (issued and captured weapons) and table (bought or rented ones). Taking a gun changes that session's equipment only, never the saved profile. `scripts/range-armory-smoke.mjs` takes and fires every one.
- `src/game/proxy-weapon-models.ts`: six art-only weapon studies for the proxy factions. `/faction-designs?study=weapons` reviews their external geometry, references and finishes without changing live loadouts. See [proxy weapons](PROXY-WEAPONS.md).
- `src/game/proxy-factions.ts`: art-only Freedom Force and Collective Corps designs and four specialist models. `/faction-designs` is the interactive review gallery, with grayscale, rear views and comparison against current factions. These designs are not registered for combat. See [proxy faction design](PROXY-FACTIONS.md).
- `src/game/npc-barks.ts`: what bots say, by faction, rank and role, and the director that rations it; `player-callouts.ts`: the callout wheel catalog; `squad-orders.ts`: what an order makes allies do. The host says both into `ArenaSnapshot.barks`. See [callouts and barks](CALLOUTS.md).
- `src/game/helicopter-autopilot.ts`: weighted drivable AI mission choices, passenger reservation deadlines and collision-checked pilot controls; scripted air events remain separate.
- `src/game/marina-landmarks.ts`: walkable SkyPark, Flyer overlooks and Gardens canopy routes, with three elevated supply objectives. See [Marina combat](MARINA-COMBAT.md).
- `src/game/marina-routes.ts`: Marina's ground-level changes of height: the Helix Bridge over the bay, the Esplanade steps and concourse, and the promenade lawn. The Flyer terminal sits with the other landmarks. See [Marina combat](MARINA-COMBAT.md#ground-routes-and-levels-2026-11-15).
- `src/game/world-zones.ts`: district/checkpoint graph.
- `src/components/AdventureCompanion.tsx`, `RegionGuide.tsx`: companion panels.
- `src/game/adventure.ts`, `learning-guide.ts`: objective and read-only guide adapters.
- `src/data/*-guide.ts`: curated facts and source links.
- `src/lib/deployment.ts`: game-only build switch.
- `server/`: private companion API; `scripts/lan-server.mjs`: LAN signaling/static server.
- `public/models/field-kit/`: original GLB assets; `asset-pack/`: editable art sources.

Stamps, conversations, expedition loot and arena scores are session-only. Armory credits, XP, ownership and equipped loadouts persist in browser local storage. An optional account ([ACCOUNTS.md](ACCOUNTS.md)) copies that save and the player's settings online so another device can continue; signed out, nothing leaves the browser. There are no persistent online leaderboards.

See [PLAN.md](../.agents/PLAN.md) for experiments and future work, and [HANDOFF.md](../.agents/HANDOFF.md) for continuing on another computer.
