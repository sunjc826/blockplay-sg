# Matches menus

**Play** opens a choice between **Single Player** and **Multiplayer**. Single Player contains **War games**, **Not a Drill** and Training; Multiplayer contains Find a Room, War games and Not a Drill. Open World and the live-fire range use the district picker, while Training also contains the tutorial. Team Deathmatch uses the same arena picker in both branches. Hardpoint and Free for All each have one arena, so they open setup directly.

## War games and Not a Drill

What a match is about is its *story* (`src/game/match-stories.ts`), kept apart from its mode:

- **War games** is an exercise, the Armed Forces against themselves: Team Deathmatch, Hardpoint, Stock take, Weapon ladder and Free for All. Both teams wear the forces' uniform and carry the forces' own weapons: the plain SAR 21, Ultimax or FN MAG, an old M16, or one of the better versions, more often the higher the rank (`FORCES_ARMAMENT` in `arena-roles.ts`). They are told apart by a ribbon round the helmet and armbands, blue for Alpha and yellow for Bravo, the colours the scoreboard and the control rings already had. Named bots may be on either side. Players are shared between the teams.
- **Not a Drill** is the real thing, the Armed Forces against Black Kite: Open World, Team Deathmatch and Hardpoint. Every player is on Alpha, up to four in a room, with every named bot, and nobody holds a grudge against somebody beside them. As many named bots come as in a War games match, all to the one side. Black Kite has people of its own: one or two field operators in a match of four a side, two or three in one of eight, each in an ordinary soldier's place, so the sides stay level in number (docs/BOT-AI-PLAN.md, "Black Kite's operators"). They have an orange diamond on the label and the scoreboard where a star has gold stars. With the named bots turned off on both sides, there are none. Part-way through, one of Black Kite's two commanders drops in by parachute, in the place of a soldier who has just been killed, with a warning, smoke, an aircraft and a name card; killing him is worth three points in Team Deathmatch and ten in Hardpoint, and he comes back after half a minute. He has a gold diamond.

`match.story` is `'not-a-drill'` or absent; absent means War games, so old links, rooms and saved matches are War games. The addresses of War games are the ones the modes always had (`/play/team-deathmatch/…`), and Not a Drill's have its name in them (`/play/not-a-drill/team-deathmatch/…`, `/play/multiplayer/not-a-drill/hardpoint/…`). The host simulation takes the story as `environment.story`; without one, as in the old Solo arena and the range, everything is as it was before. An actor in a War games team match has `exercise`, which the uniform, the kill card and the HUD read. Whether two soldiers look out for each other is `alongside` in `arena-factions.ts`: the uniform alone no longer says so.

## Stock take

War games only, on every team arena (`src/game/stock-take.ts`). The audit is tomorrow, both stores are short, and Encik has already signed for everything. Take what is in the other side's stores and bring it to your own.

- One match without rounds: 8 minutes, or first to 10 points (16 in a large arena). A level score goes to overtime, won by the next item home.
- Each side's stores hold two things at a time (three in a large arena), both sides starting with the same list. One that is carried off for good is made up 8 seconds later by a different sort, so both sides can have something out at once.
- **Signal set** and **rice cooker**, 1 point: on the back. You run, climb and shoot as usual, and everyone can see it.
- **Generator** and **crate of durians**, 2 points: in both arms. You walk, a little slower than usual, and cannot sprint, climb or lie down. Firing, reloading, changing weapon, throwing, stabbing or dressing a wound puts it down first.
- Something dropped lies there for 30 seconds. The other side can pick it up again; its own side sends it back by touching it. It is brought home within 3 metres of the stores.
- A soldier is back 5 seconds after being hit, against 3 in the other modes, or a stolen item seldom gets anywhere.
- Bots share the work out: some fetch, one stays by the stores, and the nearest go after whoever is carrying something of theirs (`stockErrands`).

The numbers are in `STOCK_RULES`. Where each side's stores stand in each arena is in `stock-rooms.ts`: a short run apart, or nothing gets home. `expanded-arenas.test.ts` checks there is room round them and a way there for both sides. A new arena needs an entry.

## Weapon ladder

War games only, everybody for themselves, on every Free for All arena (`src/game/weapon-ladder.ts`). Every kill takes you nearer the next gun, and the last kill is with a knife.

- The steps are P30, MP5, SAR 21 or M16, Ultimax, FN MAG, .50 (the CIS 50MG), then the knife. Two kills with each gun and one with the knife: thirteen in all.
- Everybody climbs the same classes of gun, each with the version they own. That is deliberate: a better armoury is a better climb. The plain version of every gun is free to all, so nobody is without one. Bots have better versions the higher their rank, and keep the same ones all match.
- The rifle step is the M16 for a player who carries one, and the SAR 21 for everybody else.
- The next gun arrives full, in the hand, the moment it is earned. Its spare ammunition never runs out.
- Being killed costs nothing. Being killed with a knife costs a step, back to the start of the one before. A knife kill also counts as a kill for whoever made it, whatever step they are on.
- The plain .50 has to be fired lying down, as everywhere else. Bots always have one of the two that can be fired standing (Tuas Shift or Merlion Roar).
- There are no grenades, streak rewards, guns on the ground or crate in the middle, since a kill has to be made with the gun in hand.
- If nobody has won after 10 minutes, whoever is highest wins; a level pair goes to overtime. Bots by themselves finish in two to six minutes.
- A large arena is climbed by sixteen, an ordinary one by up to seven.

On the host, `environment.ladder` marks a Free for All as a ladder, `actor.ladder` is somebody's place on it, and a player's gun is handed over with the receipt a picked-up gun uses (`weaponPickup`, with `ladder: true`), so the client needs no message of its own. **Choose your guns** replaces the loadout picker, and shows every version owned for each step.

Solo setup shows the arena, rules, starting loadout and, for Free for All and Weapon ladder, bot settings. **Load arena** prepares the district and **Start match** begins play once it is ready. Solo matches use a local operator and skip room creation and player-name entry.

**Copy match link** in a solo match's start and pause menus copies a link that opens the same match for anyone, straight to its ready screen: the arena and mode in the path, and in the query the bots (count for Free for All and Weapon ladder, squad for Free for All), AI difficulty, star and dud bots (`foe`, and `ally` in team modes) and bot chat. Only the equipment is the player's own. A link's settings apply to that match and the ones voted after it, and are never saved over the player's own settings; a value missing from a hand-written link is the player's own. Code: `src/game/match-link.ts`.

Tutorial and arena entry use the same staged loader as Open World and the live-fire range. It shows the scene, model and graphics stages with a device-based time estimate. For an online match, the loader begins after the host’s arena configuration arrives. The Back control returns to setup or the room while the existing session is kept.

Choose a mode in Multiplayer to host. **Find a Room** is the menu’s entry for joining. It shows open rooms and a room-code field on one screen. Selecting a listed room fills that field. Invitation links still open `/multiplayer` with the code filled in. Returning from Team Deathmatch setup preserves the last confirmed arena.

Both host and guest see the host’s mode, map, rules and capacity before entering. Team matches have eight combatants, with at most four human room members; bots fill both teams. The human roster distinguishes In room, Loading, Ready, In match and Match complete. These are presence indicators, not a ready-up requirement. The host relays each member’s authenticated status. A room advertises its immutable match configuration before the host loads the game.

**Choose starting loadout** selects owned gear before the engine is created, including for a guest who has already joined a room. This session selection applies to the first spawn. Once entered, the existing next-respawn loadout picker remains available.

## Returning and leaving

**Return to room** preserves the session, engine, player identity and current match. **Return to match** reopens the existing game. The host continues authoritative simulation while viewing the room. The room explicitly explains that the match keeps running and the operator remains on the field, just as when opening the pause menu. This is not a spectator or invulnerability state.

**Leave room** disconnects a guest. **Close room for everyone** disconnects the host and closes the room. Navigation confirmation remains in place. Solo has **Return to setup** and **End solo match**. Ending a match retains the bot settings and loadout for another match. The room component owns the connection while its route is open and keeps the session mounted when switching between the room and game.

## After a match

A finished match opens a full-screen summary in place of the match menu. It shows **Victory**, **Defeat** or **Draw** with the final score and your place, your own figures (score, eliminations, deaths, assists, K/D, accuracy, and hold time in Hardpoint), the credits and XP earned, up to four honours (MVP from the winning side, Objective anchor in Hardpoint, Most eliminations, Team player, Hardest to kill; each goes only to whoever led that stat, and nobody is named twice) and the full scoreboard.

Below it is the vote for the next arena: three other arenas of the same mode, each from a different district and not one played in the last few matches, plus **Play again** on the current arena. Each card draws the district's map cropped to the arena, with team spawns and, in Hardpoint, the control stations. The vote runs for 30 seconds. Player votes decide it. Bots vote too, shown as small dots, but only to break a tie between players or to choose when no player voted. Once every player in the room has voted the clock drops to three seconds, and a vote can be changed until it closes. The winner is shown for two seconds, then it loads.

- **Solo**: the winning arena is its own route, so the address and the Arenas back link follow it. Bot count and squad carry over.
- **Online**: the host counts the votes (`map-vote` from a guest, `map-vote-state` back to everyone). The room, its code and its members stay as they are; the host loads the new arena and announces it with `arena-config`, and each guest rebuilds on it and enters from the ready screen as at the start. A guest sitting in the room view moves with the room. The public room list keeps showing the arena the room was created on.
- **Play again** winning restarts the match in place, as the old rematch button did.
- Streamer mode and the area-less LAN free-for-all have no vote: they keep the single **Start a rematch** button.

Code: `src/game/map-vote.ts` (draw, count, host and guest sides), `src/game/match-accolades.ts`, `src/components/PostMatch.tsx`.

## Scoreboards and small screens

Hold **Tab** during play to see the live scoreboard and release it to close. When the callout wheel is open, **Tab** and **Shift+Tab** still page through callouts. The match menu also shows **Players & scores**. On a touchscreen the third chip in the top-left corner (`ScoreboardChip`, after the menu and the callouts) opens the same board and a tap on the board shuts it; it stays up while the player is down. A phone plays full screen, where the comms log is not drawn, so the touch board carries the match's last six chat lines under the table (`ScoreboardChat`).

Team scoreboards group Alpha and Bravo under explicit headings and mark **YOUR TEAM**. Mobile no longer hides team membership. Hardpoint ranks by uncontested hold time, then eliminations and deaths; hold time is informational and does not change team scoring. Its pause screen also shows the active station, control state and rotation countdown. FFA retains individual standings.

The activity cards stack on phones and the arena picker defaults to its list view on narrow screens. The primary room or match action receives focus when switching views, and fullscreen exits when returning to the room.

Ready and pause panels use the Open World layout across Training, Tutorial and matches. Resume is the first action in each pause panel. Settings, sound and fullscreen use the same quick controls. The mode-specific briefing and scoreboard open on demand. In an online room, **Load arena** prepares the map, then the ready panel offers **Start match** for hosts or **Enter match** for guests.

## Validation

- `scripts/matches-menu-smoke.mjs`: real desktop host and 390×844 touch-emulated guest through Cloudflare’s local WebSocket room relay. Covers mode selection, guest match details, first-spawn loadout, guest entry before host, return from ready/pause, host/guest continuity, same player IDs, retained loadout and scores, advancing authority clock, visible mobile team headings, resuming, explicit leave, bot fill and host closure, plus solo FFA and TDM start/return/end flows. Evidence is in `.cache/matches-menu/`. Uses Vite on 5313, Wrangler on 8787 and Chrome CDP on 9499, configurable with `MATCHES_APP_ORIGIN` / `MATCHES_CHROME_ORIGIN`.
- `room-presence.test.ts`: host relay, sender validation, departure cleanup and non-disconnecting presence updates.
- `ArenaScoreboard.test.tsx`: team grouping, own-team indicator, objective-first ordering and legacy FFA standings.
- `map-vote.test.ts`, `match-accolades.test.ts`, `PostMatch.test.tsx`, `arena-match-session.test.ts`: the draw, the count and its tie-breaks, a solo vote and a host with two guests over a fake relay (forged and invalid packets ignored), honours, the summary markup, and a guest following the room to a new arena.
- `match-stories.test.ts`: who is on which side in each story, uniforms and colours, named bots, and that a snapshot of one story is refused in the other.
- `hardpoint.test.ts`: hold contribution for multiple teammates, contest and departure without multiplying team score.
- Existing TDM/Hardpoint multiplayer smokes retain gameplay and rematch coverage; full unit suite and typecheck cover expedition and other modes.

Browser mobile emulation validates responsive layout and touch flows; it is not a physical iOS/Android device test.
