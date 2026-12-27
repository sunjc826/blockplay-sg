# Video game tropes this game could use

A wide pass over the video game pages of [TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Main/VideoGameTropes),
made on 2026-12-23, to find ideas worth having here. The owner has answered some of it, below, and what they agreed to is built
([An order that would work](#an-order-that-would-work)); the rest is a list to pick from. What the game already does is listed first, so that nothing below is an old idea under a new name.

Twenty-nine pages were opened, most of them indexes that give each trope one line. The ideas come from those lines and
from knowing this game, not from reading every trope's own page. [What was read](#what-was-read) says where the gaps are.

## What the owner said (2026-12-23)

| Idea | Answer |
| --- | --- |
| Gas cylinder | **Yes.** Kills up close. Further out it does some damage and burns. |
| Overtime | **Yes.** |
| One officer who remembers you | **Yes, but as the named bots**: [Bots that remember you](#bots-that-remember-you). |
| Bad manners borrowed from real players | **Yes**, always on, with no setting to turn them off. Quitting and blocking a teammate are in. So is Naga in disguise. |
| People blocking each other's way | **Yes.** |
| Flinching when a teammate shoots you | **Yes.** No damage, only the flinch, so that bots can annoy each other with it. |
| A knife | **Yes**, for players as well as bots, on **V**. |
| Weapons worth crossing the map for | **Later**, once the design of the open world itself has been gone over. |
| Stamp passport | **Not yet.** The open world is about taking and holding ground today, not wandering, so a reason to collect does not fit it. |
| Last stand, and other scripted or mass events | **Not yet.** Fights here grow out of what the bots decide, and each of these bots costs a lot more to run than the simple ones such modes are built on. |
| A secret in every district | **Not yet.** First, more weapons to fight over, so that more of the map matters: [Weapons worth crossing the map for](#weapons-worth-crossing-the-map-for). |
| Night and weather for bots (2026-12-27) | **Yes**, by what each one wears: the better bots have night vision. [Built](BOT-AI-PLAN.md#night-weather-and-night-vision). |
| More props (2026-12-28) | **Yes**: car alarms, hydrants, drinks machines, durian piles and roller shutters. All but the shutters are [built](STREET-PROPS.md#live-props). |
| Shooting out the lights (2026-12-28) | **Later**, with the redesign of the open world. |
| The open world as it is | The map is too big for a simple mode of capturing zones, and much of it goes unused. |

"Not yet" means the game has not grown to fit the idea, not that the idea is bad. What each one is waiting for is under
[Not yet](#not-yet).

## Bots that remember you

The owner's idea: a named bot you keep killing remembers it, comes for you next time, and plays differently because of
it. Different characters are bothered by different things. One that thinks too well of itself starts playing badly. The
player can see all of this on the bots' own page.

**What is there to build on.** The twelve named bots already have a temper and bravado. Killed by the same enemy twice
running, a hot-tempered one gets bolder, aims worse and goes back to where it was shot from. That is forgotten when the
match ends. The browser already keeps how often you and each of them have killed each other, and The Pros (`/roster`, in
the main menu) already shows it to players.

**Two feelings, kept apart.**

- **Sore.** About you. It grows when you kill the bot again and again, and faster if you rub it in: a taunt from the
  callout wheel, or crouching up and down over the body, within a few seconds of the kill. Today a taunt is taken up by
  the proudest enemy, whoever you had just killed; it should go to the one on the floor.
- **Full of itself.** About nobody in particular. It comes from things going well, and it looks different on each of
  them. Some show off, some get greedy, some get lazy, one gets kinder. See the second table below.

**How it cools down.** Nobody stays angry for good, because there are four ways out and the last two need nothing from
the player.

1. **It gets even.** Killing you takes most of the soreness off, as it does today.
2. **It meets you again and it is settled.** If it comes out ahead of you in the next match, it is square, says so, and
   starts again from nothing.
3. **Matches pass.** Only half of what it feels at the end of a match is carried out of it, and every finished match
   after that halves it again, whether the bot was in it or not. The angriest bot is calm again in about three matches.
4. **Time passes.** After a week away it has forgotten.

Being full of itself ends inside the match, but not the same way for everybody. Dying does it for a few. The rest need
something of their own: a miss, being seen, being ignored, the score closing up.

**Coming to find you.** By default the other side has a star only four times in ten, one of six names, so left alone a
sore bot would hardly ever meet you while it still cared. A sore one is therefore likelier to be given its usual place
on the other side in your next matches, a star's or a dud's. It never adds an extra one, and never brings one the
player's own settings rule out. The four strongest are ruled out until the player allows them.

**When they are sore.** A mood changes how well a bot plays, and which way it goes depends on who it is (decided
2026-12-25). Blur and Singa get bolder and shoot worse. Harimau and Badang come forward too, but shoot *better*: one is about
as good as he says he is, the other trains for exactly this. Helang, Kancil and Garuda go the other way, more careful and
steadier. Sotong is only frightened. Nobody gets as good as the next star up, and nobody gets extra health, speed or damage.
The numbers and the reasons are in `src/game/bot-moods.ts`. They change a duel, not a match: over fourteen simulated team
matches each, no single part of a mood moved a bot's kills by more than chance does.

| Name | What gets to them | What they do | What settles it |
| --- | --- | --- | --- |
| Sotong | Dying to you repeatedly | Is scared of you. Goes the other way, hides, apologises | "Nice shot" |
| Blur | Everything | Runs straight at you, firing too early | Killing you once. Then he is unbearable. |
| Kancil | Being caught from behind, her own trick | Goes the long way round to do it back | Getting you from behind |
| Helang | Being beaten at long range | Finds a long lane and waits for you in it | One clean shot |
| Harimau | Killed and then taunted | Hunts you across the map and blames his team | Getting you, and telling everybody |
| Buaya | Being ignored | Enjoys taunts. They make him cocky, not angry, so taunting him is a way to bait him | Losing interest by himself |
| Garuda | Being shot off his high ground | Takes a different roof and stops showing himself | The next match |
| Naga | Very little, but it lasts longest | Follows you, and says nothing about it | It takes one match longer than the others |
| Rajawali | Never sore | Learns the spot you shot her from and keeps her team out of it | Nothing to settle |
| Singa | Being made to look small in front of people | Shows off harder, in the open. The easiest to push into playing badly | An audience and one good kill |
| Badang | Losing a fight up close | Comes through the front door at you, again | Winning one |
| Mahaguru | Being killed at all, which is rare | Stops marking your shots and takes you seriously | The end of the match |

**When they are full of themselves.** The owner asked for this to vary, so that they do not all come out of one mould.
Every one of them has its own cause, its own bad habit, and its own way of being brought down. The habit leaves an
opening, and learning whose opening is whose is the point of knowing them by name.

| Name | What sets it off | What they do | The opening it leaves | What ends it |
| --- | --- | --- | --- | --- |
| Sotong | Two kills in one life | Cannot believe it. Stops to tell everybody, forgets to reload | Standing still with an empty gun | The first loud noise |
| Blur | Any kill at all | Runs ahead of his team, fires from too far, crouches over the body | Alone, and soon out of rounds | Dying. It turns straight into sore. |
| Kancil | Kills by somebody who never saw her | Teases. Hits you once and runs off, then does it again | She does not finish you, and uses the same way out | Being caught once |
| Helang | Clean kills from far away | Gets picky. Waits for the perfect shot and lets easier ones go | Stares down one lane; come from the side | A miss |
| Harimau | Leading his own team | Goes in without waiting for anyone, throws every grenade he has, gives orders | Nobody behind him | Two deaths. The first was the team's fault. |
| Buaya | Somebody answering him in chat | Would rather talk. Steps out to be seen, stops to type | He is typing | Being ignored |
| Garuda | A long time up high without being hit | Gets comfortable. Same roof, standing up straight, no hurry | You know exactly where he is | A shot that only just misses |
| Naga | Two kills from behind | Comes closer than it needs to before it shoots, and follows you for longer | Near enough to be heard | Being looked at |
| Rajawali | Her team well ahead | Turns generous. Holds her fire so that the weakest teammate gets the kill | She gives you a second you should not have had | The other side catching up |
| Singa | A good kill with people there to see it | The full show: jumps while shooting, takes out the pistol, crouches over the body | All of it, in the open | Dying in front of them, or having nobody watching |
| Badang | Winning fights up close | Stops using cover and walks. Will not step back from anyone | Slow and in plain sight; stay far away | Losing one up close |
| Mahaguru | Winning by a lot | Makes it a lesson. Single shots to the head only, and marks you for effort | He lets you shoot first | Being hit by that shot |

Crouching over a body belongs to Blur and Singa. If everybody did it, it would say nothing about anybody.

**So that one character does not repeat either.** Each has two or three habits like the one above, and draws one when the
mood comes. It does not come every time its cause does, it comes stronger in some matches than in others, and nobody
does the same thing twice running. Sore and full of itself can also follow each other, as Blur's always do.

**Borrowed from real players.** The owner's idea: shooters are famous for certain bad behaviour, and it is funnier from a
bot than from a stranger. These are the second and third habits to draw from. Some come with either mood, some are simply
how that one is.

| What players do | Who does it here | How it looks |
| --- | --- | --- |
| Baiting: letting a teammate go first and die, then taking the kill | Buaya | Always one step behind somebody. Thanks them for it afterwards. |
| Kill stealing | Singa | Finishes whoever a teammate has nearly killed, and celebrates it as his own |
| Playing for his own score and ignoring the objective | Blur | Never on the Hardpoint station, and types that nobody is on the station |
| Hogging the best weapon | Harimau | Leaves any fight for the central crate, and says it is his |
| Rushing with no plan at all | Badang | Runs straight in and does not stop, whoever is there |
| Camping | Garuda, Helang, Naga | A roof, a lane and a dark corner. Three kinds, so that finding one does not tell you how to find the next. |
| Jumping about all the time | Kancil | Hops down every corridor. Hard to hit, until you see that the hops are even. |
| Telling others how to play | Mahaguru | One line after your death on what you did wrong. It is usually right. |
| The insincere compliment | Buaya, Garuda | "Unlucky." "So close." "Good try." |
| Blaming lag, the team, cheats | Blur, Harimau | Typed already. New: Blur calls you a cheat to a teammate, who says no, you are just better. |
| Quitting in a rage | Blur, Harimau | Really leaves, then comes back so as not to be banned. See below. |
| Running up to finish somebody with a knife | Harimau, Naga, Blur | Stops shooting, takes out the knife and comes for you, or for your body. See below. |
| Blocking a teammate | Harimau, Mahaguru, Singa, Blur | Stands in the way of somebody on his own side who annoys him. See below. |
| Being away from the keyboard | Sotong | Stands still at the start. "sorry i was in the toilet" |
| Standing in the doorway | Sotong, Rajawali | He has not noticed. She is making sure you are all right. Both step aside the moment you walk at them. |
| Reloading after every shot | Sotong, and some ordinary bots | You can hear when to go |
| Strong player pretending to be new | Naga | Comes in under an ordinary name and rating. The board gives it away after the third kill. **Agreed.** |
| Running down the clock when ahead | Mahaguru | His side stops coming to you. You have to go to them. |

Rajawali is there for the opposite: she is the one who says well played to both sides, and tells the others to stop it.

**Quitting, and coming back.** The match says that Blur has left. His name goes grey on the board and his side is one
short. Half a minute or so later he has joined again: "ok ok i back", "cannot get ban again". Harimau leaves because
the team does not deserve him, and returns as if to rescue it. It takes a run of deaths to set off, happens once in a
match at most, and never in the last minute. He comes back sooner if his side is losing ground without him.

Today a player who leaves is replaced by a bot at once, and a match insists on full teams. So he has to stay on the
list, marked as away, rather than be removed. In a hosted match the others see the same thing.

**Blocking a teammate.** One bot is unhappy with somebody on its own side, a player or another bot, and gets in their
way. Which kind of teammate annoys it depends on who it is:

- **Harimau**, when you play badly. He plants himself in the doorway: you are not going out there again like that.
- **Mahaguru**, when you play badly. He stands in front of you until he has finished explaining.
- **Singa**, when you play too well. He steps into your view so that people look at him.
- **Blur**, when you play too well. He is supposed to be the one carrying.

Stepping in front of your gun works already, because a round stops at a teammate. The doorway needs people to be solid,
which is the next piece below.

It lasts a few seconds, once or twice in a match. It never starts while you are hurt or being shot at, and stops at once
if that changes. There is always a way to end it early: shoot him. He flinches, jumps aside and complains.
Between bots it is something to watch: Harimau in front of Blur, and both of them typing.

**Shooting a teammate to annoy them.** The same grudge, the other way round: one round into the back of somebody on its
own side, to spoil their aim. Harimau does it to whoever is not moving, Singa to whoever has just taken his kill, and
Blur does it by accident and says so. The one who was shot may answer in kind, once.

**Running up with a knife.** The owner's idea: shoot somebody, run up to the body, and knife them while they are down.
Three of them do it, each in his own way:

- **Harimau**, only to somebody he is sore at. He shoots you, runs all the way over and stabs the body, and that is what
  settles it for him.
- **Naga** does not wait for you to fall. With you nearly dead and your back turned, it puts the gun away and walks up.
- **Blur** sees that you are hurt, takes out the knife and charges from much too far. You still have a rifle.

The opening is the same for all three: a knife in the hand means no gun in it, and a run across open ground. Your
teammates should learn to watch your body. It is a quick jab with no blood, in keeping with the rest of the game.

What it needs, in order:

1. **A knife**, for players as well. **Agreed.** The key is **V**, which only changes seats in a vehicle and does
   nothing on foot. Tap it for a jab and the gun comes straight back; hold it to keep the knife out, as these bots do. Touch
   screens need a button. With this, Naga's and Blur's versions work.
2. **Bodies that stay.** They vanish in under two seconds, too soon for anybody to reach one. Harimau's version needs one
   to lie there for longer, and you to see what he does to it.
3. **Being down but not dead.** Nobody is today: at no health you die. It is
   [planned for playing together](MULTIPLAYER.md), where a teammate can pick you up. Once it exists, knifing somebody who is down
   really takes something from them, and the run becomes a race against the teammate coming to help.

**What blocking and shooting a teammate need in the game itself.** These two are rules for everybody, players included, not only for the named bots.

- **People are solid.** Today everyone walks straight through everyone else. Once they do not, two people cannot stand
  in one spot and a doorway can be held. The danger is a whole team stuck in a corridor, or two bots pushing at each
  other for ever. So a teammate gives way when you keep walking at them, unless they are blocking you on purpose, and
  bots walk round each other. Nobody is solid for a moment after coming back to life, in case two arrive together.
- **A teammate's round makes you flinch.** The flinch exists, for players and bots both, but only a hostile round sets it
  off. A friendly one would jerk the aim in the same way and take no health. Held down, a machine gun would keep somebody
  from ever aiming, so one flinch is followed by a second or two when friendly rounds do nothing. Bots fire past each
  other all the time, so a smaller flinch than an enemy's is the place to start.

Both change how every fight plays, so they are worth trying on their own before any bot is taught to misuse them.

**Rules, so that it stays funny.**

- On the other side, a habit leaves an opening. On your side, it may annoy you but should not lose you the match: it is
  short, it is rare, and it stops when you are in trouble.
- One of these at a time in a match, or it turns from a character into noise.
- They go for how somebody plays, never for who somebody is. A study of insults in *Valorant* clips found how a person
  plays to be the commonest opening, and their gender the next. The first is fair game here and the second never is.
- Nothing that is only misery: no waiting at your spawn, no losing on purpose, no shutting you in with no way out. No
  threats, no hate, nothing that follows a player out of the match.
- Killing teammates does not come up, because a team's rounds take no health from its own side.
- Habits are always on. The Bot chat setting still decides what is typed.

**The ordinary bots.** They differ today by role, by rank and by how bold they were drawn. A small habit each would help
them too: one reloads after every shot fired, one always goes round the left, one hoards grenades, one will not leave a
friend. Nothing announced, only something you might notice. Worth doing after the twelve.

**What is new for bots.** They already kneel, lie down, go round, follow, throw grenades, go for the crate and type. I
did not find them jumping, changing to a pistol, or holding their fire for a teammate, so those need writing. Crouching over a
body also needs the game to remember where the last one fell. Leaving needs a place on the team that can be empty for a
while.

**Where the player sees it.** A line on the bot's card on The Pros in that bot's own terms, such as "Sore at you. Two
more matches, or one good kill", with a face to match. The same line on the name card before a match, so you know who has
come for you and why. A mark beside the name on the scoreboard shows that it is in a mood, not which one: working that
out is part of the game. Once you have seen a habit, its line is filled in on the card for good.

**Kept simple at first.** Matches only, since the open world has no named bots. The memory is about the player on this
device, in the browser, beside the records, with a button to clear it. In a hosted match it is the host's. It is not sent
to the server.

## Two kinds of match (2026-12-25)

The owner's point: soldiers with NS ranks who sulk and hold grudges do not fit a war between the Armed Forces
and Black Kite. So matches are split in two. **War games** is an exercise between two sides of the Armed Forces,
and is where the comedy lives. **Not a Drill** is the Armed Forces against Black Kite, played together
(docs/MATCHES-MENUS.md, "War games and Not a Drill"), whose own operators each have a name and a way of working,
and whose commander arrives part-way through by parachute (docs/BOT-AI-PLAN.md, "Black Kite's operators"). "Not a Drill" is a working name; Open Mobilisation and
Stand To were the others.

**Stock take** is in, in War games only (docs/MATCHES-MENUS.md, "Stock take"). Each side's stores hold two or three things
(a signal set, a generator, the cookhouse's rice cooker, a crate of durians), and several can be out at once. A light one
can be run with; a heavy one has to be walked home, under cover. The owner's changes: no rounds, a thing taken is made up
by a different one; and the heavy ones are worth twice the light ones.

## Weapons worth crossing the map for

**Put off by the owner** until the game's design has been overhauled. Kept here for then.

The owner's idea, from extraction shooters: put more weapons in the open world, so that more of the map is fought over. It
answers a wider complaint of theirs, that a big map is wasted on capturing zones alone.

**Why it does not happen today.** A district has two to five weapon crates. They are placed once, do not come back, and
are not announced. More to the point, **only the player wants them**: soldiers walk past a weapon crate, and leave their
own work only for a supply drop. A crate nobody else wants is not a fight. Adding more of the same would not change that.

**The pattern to copy is in the game already.** In matches a [central weapon crate](TEAM-ARENAS.md#central-weapon-drop)
is announced, shown on the map and takes three seconds to open with nobody hostile near, and bots go for it under the
same rules. The open world needs that in several places at once.

- **Three weapon sites open at a time**, away from the command posts, in parts of the district with nothing to capture.
  The map says what kind of gun is there, so you decide whether it is worth the walk.
- **Both sides send people.** A squad gets a weapon site as its objective the way it now gets a post. No soldiers are
  added, so it costs about what the open world costs today. That is the difference from Last stand.
- **They use what they take.** The soldier who opens it carries that gun, shows on the map as having it, and drops it
  when killed. So the fight moves with the gun.
- **The sites move.** An emptied one closes, and a while later another opens in a different part of the district, so the
  busy spot keeps changing.
- **The place suits the gun.** A .50 among the containers at Tuas, a marksman's rifle on a hotel roof, something short
  and loud in the wet market. The better the gun, the more open the ground you cross for it. Sectors already carry the
  settings for how good and how exposed each part of a district is.

**Taking it out.** What makes extraction shooters tense is that you only own what you carry away. Three ways to go:

1. **Keep it for the expedition**, as with anything found today. Nothing to decide about the shop.
2. **Carry it out to keep it for a while.** Bring the gun to a helipad your side holds and wait for the pickup, with the
   enemy told where. Get away and it is yours free for the next few expeditions. Die first and somebody else has it.
3. **Risk your own guns too**, the full extraction rule.

I would build the first, play it, then add the second. The third takes away things people levelled up and paid for.

## What the game already has

| Trope | Here already |
| --- | --- |
| Kill Streak, Style Points, Post-match awards | Streak rewards, revenge, shutdown, comeback, longshot and the rest, then MVP and anchor on the end screens |
| Announcer Chatter, Enemy Chatter, Trash Talk | Encik, squad barks, bot chat, the AI commentary cast |
| The Rival, inside one match | Named bots with tempers, paired rivalries, a short grudge against whoever shot them, a death recap that names your nemesis |
| Wanted level | Faction heat in each sector |
| Quad Damage, a pickup both sides want | The central weapon crate in every match ([rules](TEAM-ARENAS.md#central-weapon-drop)) |
| Contested cargo | The proxy factions' prototype crate, with a choice of who gets it ([operations](PROXY-OPERATIONS.md)) |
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

Checked in the code and not found: music during play, saved best times, achievements, a photo mode,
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
| Exploding Barrels | **Gas cylinders** behind kopitiams and hawker stalls. The first hit makes one hiss and shoot flame, which is the warning; then it goes. **Agreed:** it kills up close, and further out does some damage and sets you alight for a moment. Hit the valve and it skids off. **Fuel drums** at Tuas and the workshops leave a patch of fire. | The shared blast code, which already lets one blast set off another | Medium |
| Exploding Barrels, turned round | **Water drums** at building sites, gardens and back lanes. Water runs out from the height of the bullet hole. It wets the ground, puts out fires, and the drum is lighter and easier to knock over once empty. | Splashes and wet ground | Medium |
| Geo Effects, smoke | **Fire extinguishers, flour, cement and spice sacks** burst into a cloud that blocks sight for a few seconds. Turmeric in Little India, flour in a bakery, cement at Tuas. | Smoke clouds, which bots already respect | Medium |
| Steam Vent | A shot **hydrant** throws up a jet that pushes people and hides what is behind it. A **kopi urn** or a wok gives a short puff of steam. | Hydrant [built](STREET-PROPS.md#live-props); the urn is not | Medium |
| Shooting out the lights | **Lamps and signs** that go out, each one darkening its own corner. Night maps gain most. | The blackout events. Many separate lights may cost too much, so measure first. | Medium |
| Everything-Is-Smashable | **Fish tanks, ice boxes, crockery, fruit, glass panes.** Only for show. Fish flap on the wet market floor. | Today's falling props, as they are | Small |
| Attackable Pickup | A **drinks machine** that drops cans when shot. A can is a small heal. | [Built](STREET-PROPS.md#live-props) | Medium |
| Alarm | **Car alarms.** Shoot a parked car and it wails, so bots come to look, and the noise covers footsteps. | [Built](STREET-PROPS.md#live-props) | Medium |
| Tactical Door Use | **Roller shutters** you can drop to close a shopfront and shoot through once they are thin. | The shutters in the map events | Large |
| Conspicuous Electric Obstacle | A broken **junction box** beside flood water makes the puddle live for a while. | The substation event | Medium |
| Die Chair Die, Rewarding Vandalism | A **damage bill** after a match. **Built, 2026-12-25** (`src/game/damage-bill.ts`, [Street props](STREET-PROPS.md#the-damage-bill)). | Counting what already falls over | Small |
| Improvised Weapon | A **durian pile** that hurts whoever is under it. Later, one you can throw. | [Built](STREET-PROPS.md#live-props), but not the throwing | Medium |
| Seasonal hazard | A **fireworks crate** at Lunar New Year that goes off in all directions. | Holiday mode, celebration fireworks | Medium |
| Falling hazards | An **air-con unit** or bamboo laundry poles that come down from a flat when shot. | The map events' way of dropping things | Medium |
| Wreaking Havok | A warning. Props that show off the physics but do not matter in play stop being noticed within a week. | | |

The first four rows are the first batch. They need the same groundwork, so the later ones get cheaper.

## Modes and objectives

One thing to settle before any new objective: **bots seldom get to the Hardpoint station**. One replay of Bishan had it
empty for 337 of 360 seconds ([notes](BOT-AI-PLAN.md#hardpoint-bots-seldom-reach-the-station-found-on-the-way)). A mode
that needs bots to walk somewhere and stay there will fail the same way until that is fixed. The weapon sites above need
the same thing of them.

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Capture the Flag | **Take their mascot.** One arena at a time, with something heavy and local to carry, such as a lion dance head. | Team arenas. Needs the bot fix first. | Large |
| Weapon ladder (Gun Game) | **Built 2026-12-27** (docs/MATCHES-MENUS.md, "Weapon ladder"). Two kills with each class of gun, then one with the knife. Each player climbs with the versions they own, which the owner chose on purpose. | Free for All | Medium |
| Tiebreaker Round | **Overtime. Agreed.** A level score at the whistle plays on until the next kill wins it, or in Hardpoint until one team holds the station alone. If nobody manages it in a minute, it is a draw. Encik gets to shout. | Matches that end in a draw today | Medium |
| Escort Mission, done kindly | **Walk the cargo lorry** through a district. It moves only while you are near it, it is tough, and it never wanders off. | Event lorries, road routes | Large |
| Rescue | **Get somebody out** of a held building to a checkpoint or a helicopter. They can follow orders and are not made of glass. | Squad orders, passengers | Large |
| Straight for the Commander | **Hunt one officer.** Kill them and the posts nearby stop getting reinforcements for a while. | Command hunt, facilities | Medium |
| Stealth-Based Mission, Optional Stealth | **Quiet jobs.** Sabotage a post at night before the alarm goes. Loud still works, it is only harder. | Suppressors and how far bots hear footsteps. An alarm state would be new. | Large |
| Sniper Duel, Sniping Mission | **Two rooftops, one shot each.** Also a good drill. | Rooftop sniper, glint, bullet drop | Medium |
| Time Trial, Pass Through the Rings | **Set routes against the clock**: a run over Marina's roofs, a drive up Bukit Timah, a boat round the bay, a helicopter through gates. | Vehicles and mantling. Best times would have to be saved. | Medium |
| Product Delivery | **Deliver supper.** Hot food from one hawker centre to another before it goes cold, through a war. The food's own effect fades as you go. | Food, checkpoints, district travel | Medium |
| Video Game Raids | A long job for four with parts for each. The co-op plan has to come first. | [Multiplayer plan](MULTIPLAYER.md), phase 1 | Large |
| Combat Resuscitation | **Downed and picked up** by a teammate. Already planned for co-op. | Same plan | Medium |
| Challenge Run | **House rules** for private matches: pistols only, heads only, low gravity, everyone gets a durian. | Match settings | Medium |
| Quest Giver, Repeatable Quest | **Locals with small jobs**: find my cat, chase off the men on level 3, bring kopi. One or two in each district. | Food sellers and people you can already talk to | Medium |

## Enemies and rivals

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Boss Subtitles, Boss Warning Siren | A **name card and a sound** when a commander arrives. | The event banner | Small |
| Shield-Bearing Mook | A **riot shield** that has to be flanked, or blown aside. Also a job for the proxy faction's shield specialist, who has the art and no ability yet. | [Proxy factions](PROXY-FACTIONS.md) | Medium |
| Shoot the Medic First | An enemy **medic** who gets others back up, plainly marked, so there is a right person to shoot. | Bots already heal | Medium |
| Metal Slime, Money Spider | A **runner with a full bag** who flees when seen. Catch them for good loot. | Field loot | Medium |
| Anti-Entrenchment Mook | Somebody whose job is to **move you out of a corner**, by grenade or by going round. Bots do some of this already, so give it to one role. | Bot tactics, grenades | Medium |
| Morale Mechanic, Cowardly Mooks | A squad that has lost its leader **breaks and runs**, or gives up. | Bots already carry fear and suppression | Medium |
| Set a Mook to Kill a Mook | **Lead one faction into another.** It half works now. Reward it and let Encik notice. | Factions that already fight each other | Small |
| Artificial Brilliance | Bots **use the props**: shoot the cylinder you hide behind, set off a car alarm. | The props above | Medium |
| Mook Debut | A **short look** at each new kind of enemy the first time you meet it. | Barks and banners | Small |
| Weather and dark | **Rain hides footsteps, night and haze shorten sight**, for bots as for you, and the better bots have night vision. **Built, 2026-12-27** (`src/game/bot-night.ts`). | Bot senses | Medium |

The idea of one officer in the open world who remembers you became [the named bots](#bots-that-remember-you).

## Exploring and collecting

The passport this section was built round is [waiting](#not-yet) until there is more reason to move about the map. What is
left are small things that stand by themselves.

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| First-Person Snapshooter | **A camera.** Hide the display, set the time and weather, choose a frame, save the picture. A postcard frame with the district's name would do well when shared. | World conditions, the finished-frame effects | Medium |
| Camera Sniper | **Photograph the animals**: otters, monitor lizard, myna. Photographs only, no hunting. | Animals already in the districts | Medium |
| Revisit Reward | **Things that are only there sometimes**: otters at dawn, the pasar malam at night, lanterns in season. | Time of day, holiday mode | Medium |
| Lore Codex | **A short true note** on a place when you first reach it. Two sentences, never needed to play. | Place cards and guides, already written | Small |
| Achievement System | **A short list of funny ones**, not a hundred dull ones. "Reserved": shoot a tissue packet off a table. | Match and expedition events | Medium |
| Cosmetic Award, And Your Reward Is Clothes | What all of the above pays out: **clothes, badges and wraps. Never power**, so nobody has to do them to keep up. | The armoury's cosmetic items | Small |
| Style ranking, Speed Run Reward | **Best times and best scores** for drills and routes, saved. | Range drills | Small |
| Play Every Day, done kindly | **A district of the day** with a small bonus. Nothing is lost by missing it. | District list | Small |
| Model Museum | Open the **bot, faction and model galleries** to players, not only from the debug pages. | They exist | Small |

## Mood, sound and jokes

| Trope | Here | Builds on | Size |
| --- | --- | --- | --- |
| Variable Mix | **Music in layers.** Quiet and thin when a sector is calm, drums as it heats up, full when an elite squad lands, then down again. Off by a slider. | Faction heat. New music is needed, and it falls under the licence the menu music already uses. | Medium |
| Songs in the Key of Panic | **Matches stay silent until the last minute.** Footsteps matter too much before that. | Encik's one-minute call | Small |
| Developers' Foresight | **Encik notices.** Shooting the tissue packet, driving into the reservoir, standing still for five minutes, dying to a durian. | Announcer lines, as captions until recorded | Small each |
| Musical Gameplay | The **last kill** of a match lands on a beat, or the music cuts out for it. | The win and lose stings | Small |
| Play of the game | **Replay the last kill** from the killer's eyes. | Snapshots, the death camera. The history it needs is not kept today. | Large |
| Taunt Button, Emote Command | **Four gestures**: wave, thumbs up, salute, sit down. Seen by everyone, and bots answer. **Built, 2026-12-25** (`src/game/gestures.ts`, [Callouts](CALLOUTS.md#gestures-srcgamegesturests)). | Shared figures, the callout wheel | Medium |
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
| Quick Melee | **A knife. Agreed**, for players and bots. There is no close attack today, so an empty magazine face to face has no answer. | Reload and arm animations | Medium |
| Lethal Joke Item | **A slipper** you can throw. Hardly hurts, and the kill feed never lets them forget it. | Grenade throwing | Medium |
| Sound-Coded | **A different click for the last five rounds**, so you hear it coming. | Weapon sounds | Small |
| Weapon records | **Kills and distance kept for each gun**, shown when you inspect it. **Built, 2026-12-28** ([Each gun's record](ARMORY.md#each-guns-record)). | The inspect view | Small |
| Rocket Jump, Recoil Boost | **Extinguishers and blasts that push you** where you could not jump. Private matches first. | The host's movement rules | Medium |

## Not yet

Good ideas the game has not grown to fit. Each says what would have to change first, so it can be picked up again then.

| Idea | What it is | What it is waiting for |
| --- | --- | --- |
| A stamp passport | Over 400 stamps in 24 districts, kept, with a page for each district and something to wear for finishing one | A reason to be all over the map. Weapon sites that move would send people to places they never see now, and a record of where you have been starts to mean something. |
| Last stand | You and three others hold a real place against waves | Bots cheap enough to come in crowds, a simpler kind that only has to rush. Or a small one that comes out of play: waiting at a helipad for your pickup while everybody comes for the gun you carry is already a last stand. |
| Escape | The tide or the haze closes in and you leave by the last boat | The same, and a round in the open world with an end to it. |
| Secrets | A hidden room or a local joke in each district for those who look | People looking. It follows once more of the map is worth crossing. |

The first step towards all four is the same one: the [weapon sites](#weapons-worth-crossing-the-map-for).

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
| Notes and diaries to pick up everywhere | A few true lines at the place itself do this better. |
| More medals | There are plenty. Another would make each of them worth less. |
| A boss that is only a pile of health | Commanders should be beaten by flanking and timing. |
| Losing everything at death | Wrong mood for a game people open in a browser for ten minutes. |

## What the owner has to decide

1. **What happens to a gun you win in the open world?** Not needed until the weapon sites come back. Keep it for the expedition, or carry it out to keep it for a
   while. I would start with the first and add the second.

Decided since: a bot may get better when it is sore, by who it is (2026-12-25), and weather and dark limit the bots too, by what
they wear (2026-12-27).

## An order that would work

Each one goes live by itself, so that it can be played before the next begins.

1. **A teammate's shot makes you flinch.** Built: half an enemy's flinch, and a second and a half before the next.
2. **Overtime.** Built: the next kill, or in Hardpoint the next point, and a draw after a minute. Encik calls it.
3. **A mockup of the first props**: gas cylinder, water drum, extinguisher, sacks. The owner looks at it while the next
   piece is being built, and nothing is built from it before that.
4. **People are solid**, and bots walk round each other. Built (`src/game/body-blocking.ts`).
5. **The knife**, and bodies that stay long enough to be reached. **Done, 2026-12-24.** Two jabs from the front, one stroke from
   behind (docs/ARMORY.md, "The knife"); a body lies for eight seconds. The bots that run up with it come with step 8.
6. **The first props**. Built as drawn ([Live props](STREET-PROPS.md#live-props)). Bots keep away from a hissing cylinder but
   do not yet shoot one on purpose.
7. **Bots that remember you**: the memory, the cooling down, and the line on The Pros. Built (`src/game/bot-memory.ts`). A sore
   bot is likelier to turn up on the other side, comes in with its temper already up, leaves a nearer enemy for you, and greets
   you. Taunting it or crouching up and down over the body makes it worse; "Nice shot" helps.
8. **Moods and bad habits** for the twelve, a few at a time. Built so far (`src/game/bot-moods.ts`): both moods, each changing
   how well its bot plays; what sets off and ends being full of itself, simplified from the table above (Helang's ends when he
   is hit, not when he misses; Buaya wants any word at all); Harimau, Naga and Blur with the knife; Blur and Singa crouching
   up and down over a body; Badang, Singa, Harimau and Buaya giving up on cover; Badang and Garuda strolling; Naga coming
   closer before it shoots; Mahaguru's single shots at the head. "In a mood" on the scoreboard shows either mood. Quitting
   and coming back, blocking a teammate and shooting one are in `src/game/bot-manners.ts`. The
   second and third habits in the table above are there too, except camping, which is no more than how Garuda, Helang and
   Naga already choose where to stand. Badang's and Kancil's are for a life at a time, and so are most of the others:
   some lives they have none. Faces and habits seen are on The Pros (`src/game/bot-habits.ts`).
9. **Bots that go to a place and hold it.** Done for Hardpoint: `src/game/bot-hold.ts`, and the figures are in
   [the bot plan](BOT-AI-PLAN.md#hardpoint-bots-seldom-reach-the-station-found-on-the-way).

Weapon sites were tenth. The owner has put them off until the game's design has been overhauled, and carrying guns out goes
with them.

After those: small habits for the ordinary bots, being down but not dead, and music in layers. Encik has his opening lines for
Stock take, and bots shoot the gas cylinder somebody is hiding beside ([how](BOT-AI-PLAN.md#the-gas-cylinder)); both
2026-12-27, as are his lines for the four newer killstreaks.

Two things the owner has left for later: [sizing the world and its props](LEVEL-DESIGN.md#for-later-sizing-the-world-and-its-props-together),
and why one side's bots nearly always win. In 30 bot-only team matches on ten maps, Bravo won 28, both before and after
headshots counted. Both sides start with similar guns and armour. The cause is not known.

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

**On how players behave badly**, read the same day for [the bots' habits](#bots-that-remember-you):

- The [Disruption and Harms in Online Gaming Framework](https://thrivingingames.org/wp-content/uploads/2020/12/FPA-Framework.pdf)
  by the Fair Play Alliance and the ADL (the part that sorts and describes behaviour). It is the source for most of what
  to leave alone.
- [Types of players in online shooters](https://whatculture.com/gaming/10-types-of-gamers-you-see-in-fps-online-play),
  [things players cannot resist doing](https://gamingbolt.com/15-things-we-cant-resist-doing-in-multiplayer-games/),
  [Counter-Strike's unwritten rules](https://www.hotspawn.com/counter-strike/news/cs2-unwritten-rules-explained),
  [odd habits](https://svg.com/106846/bizarre-habits-gamers-picked-years) and
  [excuses](https://whatculture.com/amp/gaming/10-excuses-gamers-make-for-sucking-at-games). These are lists for fun, not research.
- [Where crouching over a body comes from](https://inverse.com/gaming/how-a-simple-video-game-mechanic-became-esports-most-controversial-insult),
  and the [study of insults in Valorant](https://languagedlife.ucla.edu/?p=1404), which is small: ten clips of women playing.
- Several other pages would not open, Kotaku's and PC Gamer's among them. The compliment, the toilet and the doorway
  owe as much to common knowledge as to any of these.
