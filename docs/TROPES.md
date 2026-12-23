# Video game tropes this game could use

A wide pass over the video game pages of [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Main/VideoGameTropes),
made on 2026-12-23, to find ideas worth having here. **Nothing in this document is built or agreed.** It is a list to
pick from. What the game already does is listed first, so that nothing below is an old idea under a new name.

Twenty-nine pages were opened, most of them indexes that give each trope one line. The ideas come from those lines and
from knowing this game, not from reading every trope's own page. [What was read](#what-was-read) says where the gaps are.

## The ones to do first

1. **Interactive props** ([Props](#props-and-hazards)). Gas cylinder, water drum, fire extinguisher and sacks. This is
   the exploding barrel idea, widened. It changes every fight on every map.
2. **A stamp passport that is kept** ([Exploring](#exploring-and-collecting)). The districts already have over 400 stamps
   between them and forget them all when you leave. It is the most value for the least work here.
3. **Music that follows the danger** ([Mood](#mood-sound-and-jokes)). Play has no music at all today. The open world
   already measures how hot each sector is.
4. **Overtime instead of a draw** ([Modes](#modes-and-objectives)). Small, and it gives close matches an ending.
5. **One Black Kite rival who comes back** ([Enemies](#enemies-and-rivals)). It gives the open world somebody to hate.
6. **Last stand** ([Modes](#modes-and-objectives)). A hold-out mode. It suits bots better than most objectives do.
7. **A secret in every district, and Encik noticing silly things** ([Mood](#mood-sound-and-jokes)). Cheap, can be added a
   few at a time, and only this game could have them.

## What the game already has

| Trope | Here already |
| --- | --- |
| Kill Streak, Style Points, Post-match awards | Streak rewards, revenge, shutdown, comeback, longshot and the rest, then MVP and anchor on the end screens |
| Announcer Chatter, Enemy Chatter, Trash Talk | Encik, squad barks, bot chat, the AI commentary cast |
| The Rival, inside one match | Named bots with tempers, paired rivalries, a short grudge against whoever shot them, a death recap that names your nemesis |
| Wanted level | Faction heat in each sector |
| Boss squads | Elite sweep and Command hunt ([combat events](COMBAT-EVENTS.md#rare-black-kite-squads)) |
| Relationship Values | Favour with the two proxy factions, for one expedition |
| Take Over Areas | Posts, depots, garages and helipads that change hands |
| Set pieces, Destructible Environment | Map events in the arenas ([Levolution](LEVOLUTION.md)), with two dozen more agreed and not built |
| Every Car Is a Pinto | Burning hulls that explode and hurt people nearby |
| Holiday Mode, day and night, weather | All in, including Singapore's own holidays |
| Power-Up Food | Food that heals and then helps for a while |
| Joke Item | Durian and pineapple armour plates, joke weapon names |
| Bragging rights, Character Customization | Wraps, uniforms, badges, levels to 50 |
| Summon a Ride, Power-Up Mount | Replacement vehicles, a horse, boats |
| Practice range, Training Dummy | Range drills, passive bots, the tutorial |
| Scope glint, Crosshair Aware | The rooftop sniper's glint, marked rings for shells |

Checked in the code and not found: music during play, saved stamps, saved best times, achievements, a photo mode,
overtime, a melee attack, player emotes, a final-kill replay, civilians who react to fighting, and any mode besides Free
for All, Team Deathmatch and Hardpoint.

## How to read the ideas

**Size** is about how far the change reaches, not how long it takes.

- **Small**: one part of the client, nothing for the host to decide.
- **Medium**: the host's rules, bots or saved data change too.
- **Large**: a new mode, or work in every district.

**Pick** marks an idea that needs the owner to choose something before it starts. Those are gathered under
[What the owner has to decide](#what-the-owner-has-to-decide).

## Props and hazards

Today's [street props](STREET-PROPS.md) fall over and spill leaves, on each player's own screen only. Bullets pass through
them and grenades ignore them. Anything that hurts, hides or slows somebody has to belong to the host, so that everyone
sees the same thing, and bots have to know about it: keep clear of a hissing cylinder, and shoot one when you stand
beside it. I also found no blast that pushes a person today, so anything below that shoves somebody needs that added to
the host's movement first.

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Exploding Barrels | **Gas cylinders** behind kopitiams and hawker stalls. The first hit makes one hiss and shoot flame, which is the warning; then it goes. Hit the valve and it skids off. **Fuel drums** at Tuas and the workshops leave a patch of fire. | The shared blast code, which already lets one blast set off another | Medium, pick |
| Exploding Barrels, turned round | **Water drums** at building sites, gardens and back lanes. Water runs out from the height of the bullet hole. It wets the ground, puts out fires, and the drum is lighter and easier to knock over once empty. | Splashes and wet ground | Medium |
| Geo Effects, smoke | **Fire extinguishers, flour, cement and spice sacks** burst into a cloud that blocks sight for a few seconds. Turmeric in Little India, flour in a bakery, cement at Tuas. | Smoke clouds, which bots already respect | Medium |
| Steam Vent | A shot **hydrant** throws up a jet that pushes people and hides what is behind it. A **kopi urn** or a wok gives a short puff of steam. | Hydrants already stand on the kerbed streets | Medium |
| Shooting out the lights | **Lamps and signs** that go out, each one darkening its own corner. Night maps gain most. | The blackout events. Many separate lights may cost too much, so measure first. | Medium |
| Everything-Is-Smashable | **Fish tanks, ice boxes, crockery, fruit, glass panes.** Only for show. Fish flap on the wet market floor. | Today's falling props, as they are | Small |
| Attackable Pickup | A **drinks machine** that drops cans when shot. A can is a small heal. | The model is made but stands in no district | Medium |
| Alarm | **Car alarms.** Shoot a parked car and it wails, so bots come to look, and the noise covers footsteps. | Bots already investigate sounds | Medium |
| Tactical Door Use | **Roller shutters** you can drop to close a shopfront and shoot through once they are thin. | The shutters in the map events | Large |
| Conspicuous Electric Obstacle | A broken **junction box** beside flood water makes the puddle live for a while. | The substation event | Medium |
| Die Chair Die, Rewarding Vandalism | A **damage bill** after a match: "47 stools, 3 tables, 1 fish tank. Total $1,284." | Counting what already falls over | Small |
| Improvised Weapon | A **durian pile** that hurts whoever is under it. Later, one you can throw. | Falling props | Medium |
| Seasonal hazard | A **fireworks crate** at Lunar New Year that goes off in all directions. | Holiday mode, celebration fireworks | Medium |
| Falling hazards | An **air-con unit** or bamboo laundry poles that come down from a flat when shot. | The map events' way of dropping things | Medium |
| Wreaking Havok | A warning. Props that show off the physics but do not matter in play stop being noticed within a week. | | |

The first four rows are the first batch. They need the same groundwork, so the later ones get cheaper.

## Modes and objectives

One thing to settle before any new objective: **bots seldom get to the Hardpoint station**. One replay of Bishan had it
empty for 337 of 360 seconds ([notes](BOT-AI-PLAN.md#hardpoint-bots-seldom-reach-the-station-found-on-the-way)). A mode
that needs bots to walk somewhere and stay there will fail the same way until that is fixed. Hold-out modes ask less of
them, because the bots only have to come to you.

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Tiebreaker Round | **Overtime.** A level score at the whistle plays on until the next kill, or in Hardpoint until one team holds the station alone. Encik gets to shout. | Matches that end in a draw today | Medium, pick |
| Hold the Line, Multi-Mook Melee | **Last stand.** You and three others keep a real place against waves: the void deck, the Round Market, Fort Siloso. Harder squads each wave, a breather to rebuild between them, and a wave count to beat. | Enemy squads and ranks, paratroopers, supply drops | Large |
| Capture the Flag | **Take their mascot.** One arena at a time, with something heavy and local to carry, such as a lion dance head. | Team arenas. Needs the bot fix first. | Large |
| Weapon ladder (Gun Game) | Every kill moves you to the next gun, ending on something silly. Needs no objective and suits the large armoury. | Free for All | Medium |
| Escort Mission, done kindly | **Walk the cargo lorry** through a district. It moves only while you are near it, it is tough, and it never wanders off. | Event lorries, road routes | Large |
| Rescue | **Get somebody out** of a held building to a checkpoint or a helicopter. They can follow orders and are not made of glass. | Squad orders, passengers | Large |
| Straight for the Commander | **Hunt one officer.** Kill them and the posts nearby stop getting reinforcements for a while. | Command hunt, facilities | Medium |
| Stealth-Based Mission, Optional Stealth | **Quiet jobs.** Sabotage a post at night before the alarm goes. Loud still works, it is only harder. | Suppressors and how far bots hear footsteps. An alarm state would be new. | Large |
| Sniper Duel, Sniping Mission | **Two rooftops, one shot each.** Also a good drill. | Rooftop sniper, glint, bullet drop | Medium |
| Time Trial, Pass Through the Rings | **Set routes against the clock**: a run over Marina's roofs, a drive up Bukit Timah, a boat round the bay, a helicopter through gates. | Vehicles and mantling. Best times would have to be saved. | Medium |
| Product Delivery | **Deliver supper.** Hot food from one hawker centre to another before it goes cold, through a war. The food's own effect fades as you go. | Food, checkpoints, district travel | Medium |
| Escape Sequence | **The tide or the haze closes in** and you leave by the last boat. One big moment, not a regular mode. | Map events, the ferry | Large |
| Video Game Raids | A long job for four with parts for each. The co-op plan has to come first. | [Multiplayer plan](MULTIPLAYER.md), phase 1 | Large |
| Combat Resuscitation | **Downed and picked up** by a teammate. Already planned for co-op, and Last stand would want it. | Same plan | Medium |
| Challenge Run | **House rules** for private matches: pistols only, heads only, low gravity, everyone gets a durian. | Match settings | Medium |
| Quest Giver, Repeatable Quest | **Locals with small jobs**: find my cat, chase off the men on level 3, bring kopi. One or two in each district. | Food sellers and people you can already talk to | Medium |

## Enemies and rivals

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Arch-Enemy, Recurring Boss, "Get Back Here!" Boss | **One Black Kite officer who remembers you.** They turn up in different districts, get away when beaten the first times, and bring it up later: the scar, the bridge, the day you ran. After enough meetings there is a last fight. One person, written properly. | Command hunt, bot characters, barks | Large, pick |
| Boss Subtitles, Boss Warning Siren | A **name card and a sound** when a commander arrives. | The event banner | Small |
| Shield-Bearing Mook | A **riot shield** that has to be flanked, or blown aside. Also a job for the proxy faction's shield specialist, who has the art and no ability yet. | [Proxy factions](PROXY-FACTIONS.md) | Medium |
| Shoot the Medic First | An enemy **medic** who gets others back up, plainly marked, so there is a right person to shoot. | Bots already heal | Medium |
| Metal Slime, Money Spider | A **runner with a full bag** who flees when seen. Catch them for good loot. | Field loot | Medium |
| Anti-Entrenchment Mook | Somebody whose job is to **move you out of a corner**, by grenade or by going round. Bots do some of this already, so give it to one role. | Bot tactics, grenades | Medium |
| Morale Mechanic, Cowardly Mooks | A squad that has lost its leader **breaks and runs**, or gives up. | Bots already carry fear and suppression | Medium |
| Set a Mook to Kill a Mook | **Lead one faction into another.** It half works now. Reward it and let Encik notice. | Factions that already fight each other | Small |
| Artificial Brilliance | Bots **use the props**: shoot the cylinder you hide behind, set off a car alarm. | The props above | Medium |
| Mook Debut | A **short look** at each new kind of enemy the first time you meet it. | Barks and banners | Small |
| Weather and dark | **Rain hides footsteps, night and haze shorten sight**, for bots as for you. Weather already shortens what your minimap picks up, but I found nothing in how bots see or hear that reads it. | Bot senses | Medium, pick |

About the rival: remembering a player from one match to the next was
[put off](BOT-AI-PLAN.md) because it needs a fixed cast, each with a memory. One officer in the open world is a much
smaller thing than that, but it is the same door, so it needs a yes. Keep it to one written character. The well-known
system that builds a whole army of rivals, in the *Shadow of Mordor* games, is reported to be patented. I have not read
the patent, and nothing here should copy how it works.

## Exploring and collecting

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Collection Sidequest, Completion Meter | **A stamp passport.** Stamps are kept, one page to a district, with an ink stamp drawn for each place and a count for the island. Finishing a page gives something to wear from that district. | Over 400 stamps in 24 districts | Medium |
| First-Person Snapshooter | **A camera.** Hide the display, set the time and weather, choose a frame, save the picture. A postcard frame with the district's name would do well when shared. | World conditions, the finished-frame effects | Medium |
| Camera Sniper | **Photograph the animals**: otters, monitor lizard, myna, one of each in the passport. Photographs only, no hunting. | Animals already in the districts | Medium |
| Revisit Reward | **Things that are only there sometimes**: otters at dawn, the pasar malam at night, lanterns in season. | Time of day, holiday mode | Medium |
| Lore Codex | **A short true note** on a place when its stamp is taken. Two sentences, never needed to play. | Place cards and guides, already written | Small |
| Achievement System | **A short list of funny ones**, not a hundred dull ones. "Reserved": shoot a tissue packet off a table. | Match and expedition events | Medium |
| Cosmetic Award, And Your Reward Is Clothes | What all of the above pays out: **clothes, badges, wraps and stamps. Never power**, so nobody has to collect things to keep up. | The armoury's cosmetic items | Small |
| Battle Trophy | The rival's cap, a commander's patch, **on show in your inventory**. | Badges on uniforms | Medium |
| Style ranking, Speed Run Reward | **Best times and best scores** for drills and routes, saved. | Range drills | Small |
| Play Every Day, done kindly | **A district of the day** with a small bonus. Nothing is lost by missing it. | District list | Small |
| Model Museum | Open the **bot, faction and model galleries** to players, not only from the debug pages. | They exist | Small |
| Secret Level | **One hidden room** you would only find by looking: a bunker under Fort Siloso, a rooftop garden. | District scenes | Medium |
| Last Lousy Point | A warning. Mark the last few stamps on the map, so that nobody walks Tuas for an hour looking for one. | | |

## Mood, sound and jokes

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Variable Mix | **Music in layers.** Quiet and thin when a sector is calm, drums as it heats up, full when an elite squad lands, then down again. Off by a slider. | Faction heat. New music is needed, and it falls under the licence the menu music already uses. | Medium |
| Songs in the Key of Panic | **Matches stay silent until the last minute.** Footsteps matter too much before that. | Encik's one-minute call | Small |
| Easter Egg | **One local joke in each district.** A choped table, a lift that smells, a cat asleep on a car, a lost slipper that is in every district somewhere. | District scenes and props | Small each |
| Developers' Foresight | **Encik notices.** Shooting the tissue packet, driving into the reservoir, standing still for five minutes, dying to a durian. | Announcer lines, as captions until recorded | Small each |
| Musical Gameplay | The **last kill** of a match lands on a beat, or the music cuts out for it. | The win and lose stings | Small |
| Play of the game | **Replay the last kill** from the killer's eyes. | Snapshots, the death camera. The history it needs is not kept today. | Large |
| Taunt Button, Emote Command | **Four gestures**: wave, thumbs up, salute, sit down. Seen by everyone, and bots answer. | Shared figures, the callout wheel | Medium |
| Attract Mode | Leave the menu alone and a **bot match plays** behind it. | Bots and the commentary camera. Would warm up a laptop, so off by default on battery. | Medium |
| Loading Screen Message Gag | **Encik's advice** while a district loads. Half useful, half not. | His four ways of speaking | Small |
| Sound Test, Evolving Title Screen | The menu shows **where you last were**, at that hour. | The menu | Medium |
| Silliness Switch | One setting that turns on **big heads, rubber duck grenades and squeaky boots**. Private matches only. | Match settings | Medium |
| Mini-games | **Something to do at rest**: carrom at the void deck, five stones, a claw machine at the mall. One, done well, before a second. | Districts, interaction | Medium each |
| Fishing Minigame | At Punggol jetty and Pulau Ubin. Quiet, and you may be shot at. | Water, food items | Medium |

## Weapons and pickups

This area is the fullest already, so there is little to add. The [armoury roadmap](ARMORY-ROADMAP.md) still rules here.

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Quick Melee | **A rifle butt or a shove** at arm's length. There is no close attack today, so an empty magazine face to face has no answer. | Reload and arm animations | Medium, pick |
| Lethal Joke Item | **A slipper** you can throw. Hardly hurts, and the kill feed never lets them forget it. | Grenade throwing | Medium |
| Power-Up on the map | **One contested pickup** in the middle of large matches, on a timer everybody hears. Good for bringing people together. | Supply drops | Medium, pick |
| Sound-Coded | **A different click for the last five rounds**, so you hear it coming. | Weapon sounds | Small |
| Weapon records | **Kills and distance kept for each gun**, shown when you inspect it. | The inspect view | Small |
| Rocket Jump, Recoil Boost | **Extinguishers and blasts that push you** where you could not jump. Private matches first. | The host's movement rules | Medium |

## What to leave out

| Trope | Why not |
| --- | --- |
| Rubber-Band AI, Comeback Mechanic | It helps the losing side by hurting the winning one. The owner does not like made-up penalties. |
| Bots that cheat | Bots are held to what a player can do. |
| Breakable Weapons, trade-off gear, jamming | The armoury roadmap has already said no. |
| Fatigue | Another meter that only takes things away. |
| Hunting animals | Photograph them. |
| Harming residents | The game puts war in real neighbourhoods. If people are ever added to the streets, they run indoors and cannot be hit. |
| A fail for being seen | The part of stealth missions everybody hates. Being seen should make it loud, not over. |
| Weak escorts who wander | Same reason. |
| Daily streaks, passes, adverts for rewards | They punish people for not playing. |
| Notes and diaries to pick up everywhere | A few true lines at a stamp do this better. |
| More medals | There are plenty. Another would make each of them worth less. |
| A boss that is only a pile of health | Commanders should be beaten by flanking and timing. |
| Losing everything at death | Wrong mood for a game people open in a browser for ten minutes. |

## What the owner has to decide

1. **How deadly is a gas cylinder?** It could kill up close, hurt badly but never kill from full health, or mostly burn
   and push. I would let it kill up close, because the hiss gives fair warning.
2. **Overtime: until the next kill, or a fixed extra minute?** I would take the next kill, with a limit so it cannot go
   on for ever.
3. **May one enemy remember you?** This is the idea that was put off, cut down to a single officer. I would say yes, in
   the open world only.
4. **Should weather and dark blind the bots too?** It is fairer and makes night worth choosing, and it makes night
   easier against bots than it is now.
5. **A close attack: yes or no?** It would be new for everyone, on every device, and needs a key.
6. **One strong pickup in large matches?** It pulls people together, and it also rewards the team already winning.

## An order that would work

1. **Props, first batch**, after a mockup the owner has seen. The shared groundwork goes in here.
2. **Passport, saved best times and the notes at stamps.** One piece of saved data for all three.
3. **Overtime, the last-minute music, name cards and Encik's new lines.** Small things that improve every match.
4. **Open-world music in layers**, and the first few secrets.
5. **Fix Hardpoint's bots.** Every later objective stands on it.
6. **The rival.**
7. **Last stand**, with picking people up if the co-op plan has got that far.
8. **The camera**, then gestures, then one mini-game.

Secrets and Encik's lines can go in beside any of these, a couple at a time, whenever a district is being worked on.

## What was read

Opened on 2026-12-23. TV Tropes refuses automated readers, so the owner's own browser was used, at their request.

- **Whole page or whole index:** Video Game Objectives, Video Game Rewards, Video Game Tactical Index, Common Tactical
  Gameplay Elements, Video Game Items and Inventory, Video Game Interface Elements, Video Game A.I., Video Game
  Characters, Game Mechanics, Video Game Physics, Sniper Index, Exploding Barrels.
- **In part:** Video Game Tropes (the end was cut off), Video Game Difficulty Tropes (about three quarters), Boss Battle
  and Guns and Gunplay (about half), Standard FPS Enemies, Stealth-Based Game and First-Person Shooter.
- **The description but not the examples:** Every Car Is a Pinto, Die Chair Die, Wreaking Havok, Variable Mix, Comeback
  Mechanic, Anti-Frustration Features, Wide-Open Sandbox, Video Game Setpiece, Weather Gameplay Mechanic.
- **Headings only:** Video Game Settings. Its lists of level types stayed folded, and the districts are real places, so
  little was lost.

Some rows use a plain description where no trope page was opened for the idea, such as shooting out lights, alarms and
Gun Game. "Builds on" was checked against the code and docs of that day. The sizes are estimates.
