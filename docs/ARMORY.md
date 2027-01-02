# Field exchange, progression and FPS equipment

The Armory sidebar offers twenty-six fixed weapon variants across five platforms, nine cosmetic finishes, seven carrying rigs, eleven insert choices (including no inserts), seven vehicle wraps, rechargeable food and field utilities, and a token-priced level skip. Weapon performance changes only by buying and equipping a complete variant. Optics, magazines, ammunition, handling hardware and [accessories](#accessories) cannot be bought or swapped separately. All prices and stats are original arcade balancing. The prototype starts with 1,600 credits and 300 tokens. The explicit +250 demo-token and +1,000 demo-credit buttons do not charge money. All paid shop equipment is rental-only; free issued equipment is always available. There is no checkout or random purchase. Three further platforms are carried only by the enemy and taken in the field; see [enemy-issue weapons](#enemy-issue-weapons).

The [upper-tier weapon design brief](WEAPON-VARIANT-DESIGNS.md) lists nine exchange rentals, four Black Kite recoveries and two faction Ultimates with their drop odds.

## Play loop

1. Enter any region’s FPS range and clear the eight targets. Each elimination earns 25 XP immediately, including kills in an unfinished exercise.
2. Completion earns `250 + round(accuracy × 100) + max(0, 100 − floor(seconds))` credits. Accuracy counts successful damage hits divided by shots, rather than kills divided by shots. Counter-fire adds 100 credits.
3. Completion also adds `200 + round(accuracy × 100)` XP, plus 100 XP in counter-fire. A fully cleared practice drill earns 400–500 XP in total, including its eight eliminations.
4. Level 2 begins at 300 XP, level 3 at 800, level 4 at 1,500 and level 5 at 2,400. The threshold for level `L` is `100 × (L − 1) × (L + 1)`, capped at level 50. Rank titles are Recruit, Operator, Specialist, Veteran, Elite and Legend.
5. Reaching a level unlocks purchasing, not ownership. Credits/tokens are still required. A level can be earned in the range or bought with tokens (below), but neither discounts the item behind it. Previewing any item is free, even when locked. Buying and equipping are separate actions.

| Level | Newly purchasable equipment |
| --- | --- |
| 1 | Issued weapons/finish/rig, no inserts, soft armor |
| 2 | Steady Lah, Route March, MP5 IC Please, jungle/urban/Ugly jumper/Candy cane/Mandarin orange/Pineapple tart/Ketupat/Kueh lapis/HDB block/Old playground/Murukku/Marigold garland/Jack-o’-lantern/Old bones skins, enhanced LBS, ceramic plates |
| 3 | Garang, P30 Blur Like Sotong, Ultimax Jalan Jalan, gold, Gift wrap, Red packet, Songket, Miss Joaquim, Kanchipuram silk and Black widow skins; the six festival grenade skins |
| 4 | Orchid, Orchard light-up, Firecracker, Pelita, Ninth of August, Peacock and Pontianak skins, Sentinel rig, Aegis ceramic inserts |
| 5 | Encik’s Favourite, SAR 21 Sharpshooter |
| 6 | Own Time, Own Target, Ultimax Kongsi |
| 7 | Fort Siloso, MP5 Roadblock Ahead |
| 8 | P30 Kopi O Kosong, P30 Lights Out (Ultra), Pineapple · Ong Lai inserts |
| 9 | Ultimax Lights Up (Ultra) |
| 10 | FN MAG Tumpang, Pathfinder rig (Ultra) |
| 12 | SAR 21 Night Owl (Legendary), MP5 Plainclothes (Ultra), Steel · Lao Jiao inserts |
| 14 | FN MAG Chope, P30 Chiong Ah (Legendary), Aegis II · Strider inserts (Ultra) |
| 15 | P30 Kiasu Hunter (Ultra) |
| 16 | P30 Bo Bo CANNOT |
| 18 | MP5 Lim Kopi (Legendary) |
| 20 | P30 Atas Race Gun (Mythic) |
| 22 | CIS 50MG Tuas Shift, SAR 21 Two Eyes Open (Mythic), Composite · Tahan inserts (Ultra), Expedition rig (Legendary) |
| 24 | FN MAG Jaga Corner |
| 26 | MP5 Low Crime (Mythic) |
| 28 | FN MAG Lepak Position, Composite · Guardian inserts (Legendary) |
| 30 | Durian · Mao Shan Wang inserts (Legendary), Encik’s 10-pack (Legendary) |
| 32 | CIS 50MG Merlion Roar |
| 34 | Heavy · Pillbox inserts (Legendary) |
| 36 | CIS 50MG Bukit Timah, Maid rig (Mythic) |

Ranks and XP continue to level 50. Purchases, XP and equipped items persist under `blockplay.armory.v1` in local storage. Old two-platform saves gain the three free baseline classes without changing balances or existing selections. Unknown IDs are sanitized and retired attachments are discarded without refunds. Clearing browser site data resets the profile.

See [service-inspired classes](SERVICE-WEAPONS.md) for source references, controls, role tradeoffs and the new fixed variants.

## Equipment rentals

Paid shop weapons, armor, rigs, vision devices, weapon finishes, vehicle wraps and the extra main slot default to a **1-hour** rental. Choose **1 hour**, **2 hours** or
**4 hours** of active play. One hour costs 10% of the catalog base price, rounded
up. Two hours receive a 10% bulk discount and four hours a 20% bulk discount
against buying that many single hours, with final prices rounded up. The Store
shows exact currency savings. Steady Lah costs 90 / 162 / 288 CR; Garang costs
24 / 44 / 77 TK. Level requirements apply to every term.

Rental time is a remaining active-play balance. It decreases only while playing
a range or a live match; menus, pause, loading, death screens and offline time do
not count. All rented equipment spends the same active play time, whether carried
or in the locker. Existing longer rental balances are preserved; the new terms
apply to new purchases. The Inventory, shop and carry slots show remaining time. Buying a rental grants access, then **Equip**
puts it in the loadout. **Extend** adds the selected duration to remaining time;
an expired rental starts from the new purchase time. There are no automatic
renewals or charges. Paid non-consumable equipment cannot be purchased permanently.

Expiry returns weapons and finishes to issued variants, rigs to ILBV, inserts to
none, vision to unaided eyes and vehicle wraps to issued paint, after death or when a game ends. Equipment stays usable for the rest of the
current life even if its active-play balance reaches zero. An expired extra main slot closes and stows the second main.
The next life uses the issued rig and its magazine capacity. Issued utilities and unexpired rentals remain. The match authority applies the same expiry rules to
weapon stats, insert protection and extra-slot access on respawn.
Food, medical supplies, grenades and ammunition utilities use the same rental terms. Their one-hour rate is their former single-use price. Free issued equipment always remains available.

Old permanent weapon unlocks retain the earlier migration to issued variants.
Former permanent non-weapon purchases convert once to one hour of active play,
keeping any longer existing balance and equipped selections. XP carries over. Legacy supply stacks are refunded to the original currency at their former prices. Paid items leave `owned`; rentals are stored as
remaining play-time milliseconds in `rentals`, marked by `rentalClock: "playtime"` under the existing local profile key. Restoring
an older save preserves its wallet and progression; old calendar-based rentals migrate once to their remaining time; exhausted or
invalid entries are discarded. Like the rest of this prototype's inventory,
rentals are local to this browser profile.

## Inventory

Use **Inventory** on the main menu or in the Store header to inspect the locker.
Weapons lists issued weapons and active rentals, showing their remaining play
hours and equip state. Gear lists issued equipment and active rentals for armor, vision, finishes and
slot upgrades. Supplies shows issued and rented utilities, their recharge times and whether they are packed. Equip directly from
these cards and review carried slots above them. Weapons absent from this
locker remain available to rent in the Store. The rental clock is paused while
viewing Inventory, including across reloads and offline time. Use **Discard rental**
on an active rental in Inventory or the Store to remove its remaining time without a refund. Confirming returns an
equipped rented item to its issued counterpart; issued equipment remains available.

### Skins belong to a gun

Each gun wears its own skin (`profile.guns[family].skin`), shared by every version of that gun. In the Store and Inventory
the skin's row sits under the gun it is on, and a skin's page says which gun it is going on and lets you pick another. There is no
row for weapon skins in general. The car and the helicopter each have a row in the same way (`profile.vehicleSkins`). One rental
covers the skin on as many guns, or on both vehicles, as you like. Grenade skins are one set for the frag, smoke and stun together,
so they keep a single row.

### Each gun's record

A gun's page says what you have done with it: kills, headshots, longest kill and accuracy. Inspecting the gun in play (K) shows the
kills and the longest one. Every gun in the catalog keeps its own, so two builds of the SAR 21 are counted apart. Matches and the open
world count; the range, training, passive bots and games with cheats do not. A kill goes to the gun that fired, which the host names
in the kill feed, and grenades, the knife, vehicles and an under-barrel launcher count for no gun. It is kept in the browser and carried
by an account (`src/game/gun-records.ts`).

## Choosing the next respawn loadout

Open **Choose next respawn loadout** from the Open World pause menu or the
allied-zone respawn card. In multiplayer, use **Your loadout** in the match menu,
or the loadout button while down. The dedicated selector offers a main weapon,
a sidearm and an optional extra main if its slot is unlocked. Choose a platform,
then one of its issued or currently rented variants, and confirm **Use on next
respawn**. You can change the queued choice again before respawning.

Confirmation queues weapons for the next life; it does not change the current
life, armour, supplies, wallet or saved Store loadout. The battle and respawn
timer keep running while the screen is open. Choices last through subsequent
lives and Open World district travel in the current session. Multiplayer hosts
validate guest choices against the inventory they joined with. Expired rentals
are unavailable at confirmation; a rental that expires while queued falls back
to the issued variant at respawn. Field-only enemy pickups are not locker choices.

## Rank insignia

What a level is *called* is a set, and there are four of them. The choice is
free — insignia is dress, not equipment, so nothing is bought and nothing is
gated — and it is saved with the profile under `rankSet`. The shop's INSIGNIA
row previews every set at the level you are, so you pick by looking at your own
badge rather than at an example.

| Set | Reads as | Ladder |
| --- | --- | --- |
| **Field** (default) | `Specialist` | Six unnumbered steps, Recruit to Legend. What the range always called you. |
| **Numerals** | `37` | No titles at all. The level number, in a badge that deepens every ten levels. |
| **Service** | `Corporal III` | Twelve graded ranks: chevrons, bars, diamonds, stars. |
| **Shadows** | `Marksman VI` | Gun silhouettes, sidearm up to crossed rifles. |

A set is a list of **bands** over the fifty levels, and two decisions keep fifty
badges cheap to define:

- **The emblem is a vocabulary, not a drawing.** `{ kind: 'star', count: 3,
  wreath: true }` is a rank. `RankBadge` generates the art — a star is polar
  arithmetic, three chevrons are one chevron three times — so a band is one
  line and no set needs fifty pictures.
- **Grades come from the band, not from more bands.** A band covering levels
  10–13 has four grades, so `Corporal II` needs no entry. `grade` picks how
  that reads: `roman`, `arabic`, the `level` itself, or `none` for a set whose
  titles stand alone.

`registerRankSet(set)` adds one at runtime, so a set can ship from anywhere
that knows the shape. Bands are sorted on the way in, a set that does not cover
level 1 is refused rather than left to resolve to nothing, and a profile naming
a set that is no longer registered falls back to Field instead of breaking.

Crossing into a new band is a promotion rather than a level: the range's
completion card reads `PROMOTED` on the level a band starts and `LEVEL UP`
inside one, from the same `promoted` flag.

The Encik notices too. His lines have registers keyed to your level — he stops
insulting you, then starts using your rank, then starts apologising for
speaking — and the shop's ENCIK row switches between that and the recorded
shouting he greets a recruit with. See
[Registers](ENCIK-VOICE.md#registers-he-defers-as-you-outrank-him).

**On drawing a wreath at 40 pixels.** Two attempts failed the same way and the
shape is worth keeping: a *stroked* wreath with tick-mark leaves aliases into a
bowl with rays, and any mark above it then reads as a pair of eyes over a
smile. Filled leaves fanned along a stem read as laurel at badge size, because
each leaf is a shape rather than two converging lines. A wreathed mark is also
scaled into the laurel's opening rather than laid over it.

## Buying levels

Levels are for sale as well as earnable. The control sits in the shop's
progression strip and buys the next level only — there is no jump to an
arbitrary one, so the climb is visible a step at a time.

**Tokens buy XP at one flat rate, and a level's price is the gap it closes**
(`XP_PER_TOKEN = 25`, floored at `MIN_SKIP_PRICE = 5`). Nothing is written
beside a level number, which gives two properties a price table would not:

- **Earning discounts the skip.** Standing halfway up a level halves what the
  rest of it costs, so playing and paying combine rather than competing. The
  strip's price falls as you shoot.
- **Higher levels cost more, without a second rule.** The gap from level `L` to
  `L + 1` is `100 × (2L + 1)`, so the price rises with it.

A bought level lands exactly on its threshold and opens at zero progress: you
are charged for the XP you were missing and credited with precisely that.

| Skip | XP gap | Price |
| --- | ---: | ---: |
| 1 → 2 | 300 | 12 TK |
| 2 → 3 | 500 | 20 TK |
| 3 → 4 | 700 | 28 TK |
| 4 → 5 | 900 | 36 TK |
| 7 → 8 | 1,500 | 60 TK |
| 1 → 8, from zero | 6,300 | 252 TK |

Level 8 is the last equipment gate, so 252 TK buys the right to purchase
everything in the catalog — less than the 340 TK Fragmenting rounds that gate
holds back, and less than the 360 TK Bastion behind level 7 (192 TK). That
ordering is deliberate: levels are a shortcut past the climb, not the sink.

Each item still costs its own price, a locked item's dossier names both the
XP and the token climb in front of it (`skipCostFrom`), and the breakpoint
report prints the same figure beside a tier's gate (`LV7 (+192TK)`), so the
true cost of reaching a weapon is legible rather than implied.

Level 50 is the ceiling and the control disappears there. XP bought this way is
XP like any other: it advances rank titles and persists in the same profile.

## Weapon differences

| Variant | Damage | Magazine | Cycle | Reload | Recoil |
| --- | ---: | ---: | ---: | ---: | ---: |
| SAR issued | 36 | 30 | .120 s | 1.80 s | .018 |
| SAR Steady Lah | 39 | 30 | .115 s | 1.65 s | .016 |
| SAR Garang | 50 | 36 | .105 s | 1.53 s | .0101 |
| SAR Own Time, Own Target | 58 | 36 | .100 s | 1.50 s | .0082 |
| SAR Sharpshooter (semi) | 66 | 30 | .220 s | 1.80 s | .014 |
| SAR Night Owl | 58 | 36 | .094 s | 1.80 s | .0079 |
| SAR Two Eyes Open | 60 | 36 | .088 s | 1.80 s | .0076 |
| Ultimax issued | 30 | 60 | .085 s | 2.50 s | .026 |
| Ultimax Route March | 34 | 50 | .080 s | 2.10 s | .022 |
| Ultimax Encik’s Favourite | 40 | 75 | .075 s | 2.10 s | .0148 |
| Ultimax Fort Siloso | 50 | 80 | .072 s | 2.00 s | .0119 |
| Ultimax Lights Up | 54 | 75 | .068 s | 2.50 s | .0112 |
| Ultimax Jalan Jalan (specialist) | 36 | 50 | .078 s | 2.20 s | .014 |
| Ultimax Kongsi (specialist) | 40 | 30 | .075 s | 1.50 s | .018 |

Targets alternate 100 and 115 health. Garang clears a 115-health target in three landed shots versus four for the issued SAR. The dossier draws two charts: damage against range, over hits-to-kill bands, and the spray pattern of a twenty-round held burst, laid over the same target at 12, 20 and 30 m. Both simulate through the engine's own code — `hitDamage` and the recoil module — so the shop cannot advertise a figure the range does not produce. Each variant fixes its optic, magazine capacity, recoil, recovery and ammunition behavior. Skin palettes change only materials. Variant accents and built-in hardware appear in both the preview and viewmodel.

## Weapon names and flavour

Display names reflect each fixed configuration. Internal item IDs stay unchanged so existing saves and effect bindings continue to work. Flavour text appears separately from the gameplay description in the dossier.

| Weapon | Configuration | Flavour |
| --- | --- | --- |
| SAR 21 · BMT | Baseline 30-round rifle with integrated scope | Thirty rounds, an integrated scope, and strict instructions not to lose either. |
| SAR 21 · Steady Lah | Modest damage and handling upgrade | Same familiar rifle. A little more punch, a little less jump. Steady, lah. |
| SAR 21 · Garang | 50 damage, 36 rounds and quicker cycling | Hits harder, cycles quicker, brings six extra rounds. Volunteered before the briefing ended. |
| SAR 21 · Own Time, Own Target | Precision scope, long-range barrel and boosted headshot damage | The barrel is matched. The scope is set. For once, nobody is rushing you. |
| SAR 21 · Sharpshooter | Semi-automatic, integrated 3.0× sight, long heavy barrel | Three times the scope, one round per press. Aim properly, don’t anyhow whack. |
| Ultimax · Sai Kang | Issued 60-round support weapon | Sixty rounds of section support. You looked strong, so this one became your problem. |
| Ultimax · Route March | 50-round drum, faster movement and reload | Ten rounds lighter. By the eighteenth kilometre, you will appreciate the difference. |
| Ultimax · Encik’s Favourite | 75-round drum and buffered recoil | Seventy-five rounds, a steady muzzle, and fewer interruptions. Encik approves. |
| Ultimax · Fort Siloso | 80-round drum, bipod and strongest support recoil control | Eighty rounds and a bipod. You have selected this position for a reason. |
| Ultimax · Jalan Jalan | No bipod, softest recoil, laser for hip fire, short reach | Encik calls it marching fire. You call it a stroll with a drum. |
| Ultimax · Kongsi | SAR 21 thirty-round magazines instead of a drum | Your buddy’s SAR magazines fit. Your buddy has been informed. |
| FN MAG · Tumpang | Short barrel, sliding stock, fifty-round pouch, no bipod | Short enough to tumpang the assault section. Heavy enough that they notice. |
| FN MAG · Lepak Position | Sustained-fire barrel, 4× prism, must be fired prone | Find a good spot. Lie down. Do not move until somebody brings dinner. |
| CIS 50MG · Bukit Timah | Single shots, 6× prism, armour-piercing round through cover | Highest point on the island, 163 metres. Everything else is in range. |

## Platform tiers

Each platform is a four-step ladder, and every weapon's description says where
it sits ("Tier 3 of 4 on this platform"), so the ordering is legible in the shop
without comparing stat rows.

| Tier | SAR 21 | Ultimax |
| --- | --- | --- |
| 1 | Issued, 36 dmg | Issued, 30 dmg |
| 2 | Steady Lah, 39 dmg | Route March, 34 dmg |
| 3 | Garang, 50 dmg | Encik’s Favourite, 40 dmg |
| 4 | Own Time, Own Target, 58 dmg | Fort Siloso, 50 dmg |

Each step shortens time to kill inside the drill, and the two premium tiers buy
a shot off the count outright: Garang drops a standard target in two hits at
close range, Own Time, Own Target drops the tougher one in two. `armory-balance.test.ts`
asserts that time to kill never rises with tier and falls at every step.

The **SAR 21 · Sharpshooter** (level 5, 300 tokens) is a sidegrade among the
Elite rifles, not a rung, after the real rifle's 3.0× marksman configuration.
It is semi-automatic (a trigger-group part sets `fireMode`), its long barrel
brings 66 damage, full damage to 60 m, an 80% floor and 2.4× precision, and it
cycles at .22 s and moves at 97%. Inside the drill it is slower to kill than
the Garang, so `ShopItem.specialist` takes it off the ladder: it is not ranked
against the other Elite rifles, the ladder tests (time to kill, damage, recoil,
impact) skip it, and the breakpoint analysis measures it against the issued
BMT. It still out-kills the BMT and Steady Lah at every range, and every
higher tier has to out-kill it (see [what outranks what](#what-outranks-what)).

## Role variants

Five variants change how a platform is *played* rather than adding to its
figures. Each is built on something the platform already is, and each pays for
what it gains in something the shop shows.

| Variant | Tier · level · price | What it changes | What it costs |
| --- | --- | --- | --- |
| Ultimax · Jalan Jalan | Field specialist · 3 · 1,600 CR | Made to fire on the move: no bipod, the softest recoil on the platform (a longer constant-recoil spring), a laser that halves the hip cone | Reach: full damage only to 10 m, 40% by 40 m; ten rounds fewer |
| Ultimax · Kongsi | Elite specialist · 6 · 260 TK | Runs on the SAR 21's thirty-round magazines (a `feed` part): a rifle's 1.5 s reload, 6% quicker on its feet, the Encik's Favourite's damage and cycle | Changes magazine two and a half times as often |
| FN MAG · Tumpang | Field specialist · 10 · 3,600 CR | The one GPMG that moves with the section: short barrel, sliding stock, fifty-round pouch, 84% movement, a 3.4 s belt change, the Chope's .112 s cycle | No bipod, half the belt, and past 30 m it falls off sooner than any other GPMG |
| FN MAG · Lepak Position | Elite · 28 · 620 TK | The sustained-fire gun: full damage to 70 m, two hits drop a drill target at 120 m, a 4× prism on the feed cover, 150 rounds, the heavy bipod | Must be fired prone like the issued .50 (20 health a burst standing, 10 crouched); 67% movement |
| CIS 50MG · Bukit Timah | Elite · 36 · 760 TK | The .50 as a long rifle: single shots, 220 damage, full damage to 120 m, a 6× prism, and an armour-piercing round (`penetration`: three things, 30% lost at each) that goes through people and thin cover | One round per press at .35 s; still needs the prone mount |

All five clear [what outranks what](#what-outranks-what). The two sidegrades
that trade reach had to be tuned to it: Jalan Jalan's band first fell below the
issued Ultimax at 30 m, and the Tumpang was at first "no better than Carry On
anywhere", a handling sidegrade the kill model cannot see, so it took the short
barrel's slightly faster cycle. The GPMG keeps its envelope (two body hits to
45 m, three at 120 m) on every variant except the Lepak, the one gun that has to
be braced to reach further (`service-weapons.test.ts`).

A **low-rate FN MAG** (a slower, steadier regulator setting) was considered and
left out: the outrank model assumes every round lands, so a slower gun always
reads as worse than the issued one, whatever it gains in accuracy. It needs a
rate switch on one gun, or an outrank model that counts accuracy.

## The SAR 21's shape and hold

The model was rebuilt from photographs on 2026-12-30, because the old one was far too deep in the body.

- **Shape.** Length is the published 805 mm. Heights and outline were measured off a side photo scaled to that length, and the
  handguard's thickness off a head-on photo. No photo settled how thick the middle and the butt are: those are estimates.
  The numbers are in `asset-pack/scripts/build_assets.py` (run it with `-- --sar-only`, then copy the model to
  `public/models/field-kit`).
- **What sits on it.** The hands (`weapon-hands.ts`), add-ons (`weapon-fittings.ts`, `weapon-accessory-models.ts`), rounds
  (`magazine-ammo.ts`), sights (`weapon-optics.ts`, `weapon-sight-housings.ts`), cocking lever (`fps-viewmodel.ts`) and the marks on
  Three by Three (`edition-finish.ts`) are all placed by number. Change the model and check each of its nine versions.
- **Hold.** Guns not yet redrawn are carried at arm's length. The owner chose Modern Warfare's hold for this one: tucked in under the eye, so the
  butt runs off the bottom of the picture instead of showing its end. `weapon-hold.ts` has the place, how the gun comes up
  and across for a reload so the magazine can be seen, and its own pose at a wall. Running is in `fps-weapon-run.ts`.
- **Open sights.** The notch and post on top of the scope work: X (or the button above aim on touch, right on a controller's pad) lifts the
  eye over the scope to them, and back. Every edition that keeps the rifle's own scope has them (`secondSight` in `fps-rules.ts`). They
  magnify nothing and change no figures. They are like a pistol's: the post sits level between the ears of a square notch. Photos show the front
  block, the stepped post and the rear plate's outline; the notch is the owner's correction (there is no ring), and its size is an estimate. The line is `IRONS` in the build script and `IRON_SIGHT` in `weapon-optics.ts`: move both together.
- **Looking at it.** `scripts/fixtures/gun-in-hand.html` shows any version of any gun from any side, and aimed, run with, reloaded,
  racked, inspected or at a wall. `gun-scale.html` lays guns side by side at one true scale.

## The P30's, G36's and Ultimax's shapes

Redrawn from photographs and maker's drawings on 2026-12-30, the same way as the SAR 21, and held close like it. The owner approved
them from pictures. Widths that no photo showed head-on are estimates. Every bore stayed where it was, so rounds leave from the same place.

- **P30** (`p30-model.ts`). Drawn in the photo's own millimetres; `at()` turns them into the game's. The magazine is a whole one
  hidden up the grip, on the grip's rake, with rounded corners so none of it shows through. A longer magazine sticks out by a
  length for each round it adds (`perRound` in `weapon-fittings.ts`).
- **The P30's moving parts.** The slide stays back when the last round goes and until one is chambered, whatever is done in between
  (`LOCKS_OPEN` in `fps-weapon-motion.ts`). The reload from empty takes as long as before, but the firing thumb drops the catch instead
  of a hand racking the slide; only the spawn rack does that. The port is a real opening: the barrel stays with the frame, filling the
  port while the slide is shut, and its breech drops as the slide leaves it. The slide cocks the hammer, which is down on a gun just
  drawn. The trigger moves with the finger. A red dot or scope rides the slide, and the dot sits behind the port. One liberty: the
  slide also stays back if the last round is fired with the magazine out, where a real one would close.
- **The rifles that lock open** (`weapon-action.ts`): the M16, SCAR-L, SCAR-H, SCAR 20S, G36 and XM8. `openPort` cuts a real hole through the
  right side of the model and puts the chamber, the bolt and the empty magazine's follower behind it. It goes before `mergeStaticParts`,
  and the gun's steel and dark materials draw most of it, so only the bolt costs extra draws. The bolt moves with every shot, stays back
  when the last round goes, and is let go in the reload from empty, which takes as long as before (`LOCKS_OPEN` in `fps-weapon-motion.ts`):

  | Rifle | Let go by | What moves |
  |---|---|---|
  | M16 | a slap on the catch on the left (`slap`) | the bolt alone: its cocking handle stays forward |
  | SCAR-L, SCAR-H, SCAR 20S | pressing the pad above the magazine catch on the left (`press`) | bolt and handle together |
  | G36, XM8 | a short tug on the handle (`tug`) | bolt and handle together; the handle swings out to the hand |

  Held normally, the port cannot be seen from the player's eye. The M16 and SCARs used to roll over to show it as the catch was worked; the
  owner found that forced, so they stay level (`catchKeys`).
  Sources: FN's manuals for the SCAR 16S, 17S and 20S; HK's SL8 manual for the G36's action; US service training material for the M16. HK's
  XM8 leaflet does not say how its bolt is let go, so the tug is taken from the G36. How far each bolt stands back is an estimate. The liberty
  taken with the P30 applies here too: the bolt also stays back if the last round is fired with the magazine out. Other players' guns
  have the ports, but their bolts do not move. The MP5 has a port too, but its bolt closes on empty ("The MP5").
- **G36** (`buildG36` in `enemy-weapon-models.ts`). The gap under the carry handle is open, and the magazine is smoked rather than
  black, with the rounds showing. Where the rounds sit is `userData.rounds` on the magazine's body.
- **Ultimax** (`asset-pack/scripts/build_assets.py`, run with `-- --ultimax-only`, then copy the model to `public/models/field-kit`).
  The carry handle is folded over to the right, as it is carried, which clears the sights. The cocking handle is on the left and
  worked by the left hand; it moves, so the game draws it (`fps-viewmodel.ts`), not the model. A deeper drum grows downwards from its
  neck. Kongsi's rifle magazine goes in the same place.
- **The magazine in the hand.** A pouch reload used to show a plain dark box. It now shows a copy of the gun's own magazine, rounds
  and all, for every gun fed by one (`copyLoadedMagazine` in `magazine-ammo.ts`, used by `fps-pouch-reload.ts`). The box is still
  there, unseen, to steer the hand.
- **Changing one.** Sights, hands, bipods, add-ons and edition marks are placed by number, as on the SAR 21. Look at all nine
  Ultimaxes, eight P30s and seven G36s afterwards, and redraw the menu pictures.

## The M16's, XM8's, MG4's and SCARs' shapes

The second batch, redrawn the same way on 2026-12-31 and held close. The owner approved them from pictures. Lengths are the
published ones: M16A1 986 mm, XM8 838 mm, MG4 1,030 mm, SCAR-L 889 mm, SCAR-H 969 mm. Only the MG4's width is published; the other
widths, the SCARs' folded sights and the MG4's rear sight are estimates.

- **Drawing one.** `traceKit` in `traced-parts.ts` takes the photo's own numbers: millimetres back from the muzzle and up from the
  bore. The shapes are in `m16-model.ts`, `buildXm8` and `buildMg4` in `enemy-weapon-models.ts`, and `scar-model.ts`.
- **M16.** An A1: triangular ribbed handguard, fixed carry handle, solid stock. Its cocking handle is at the very back of the
  receiver, so the gun goes nearly to arm's length to be cocked, or the hand would fill the view. A longer magazine carries on along
  the curve of the standard one (`rake` in `weapon-fittings.ts`). A new gas block is a collar at the foot of the front sight.
- **XM8.** The magazine is smoked and the rounds follow its curve. The long versions' bipod hangs under the end of the handguard,
  ahead of the magazine.
- **MG4.** The belt, its box and the feed cover moved in with the narrower body. The cocking handle is on the right.
- **The SCARs** (Soft Power and Hard Power). Both come out of one builder; the heavy one is longer by its receiver and has a straight
  magazine. They are cocked with the left hand. `proxy-weapon-models.ts` uses the same shapes for the faction studies.
- **Changing one.** As above, everything fitted to a gun is placed by number. Look at all six M16s, seven XM8s, six MG4s and both
  SCARs, and redraw the M16's menu pictures and all five outlines.

## The FN MAG's, CIS 50MG's and Intervention's shapes

The third batch, redrawn the same way on 2026-12-31. The owner approved them from pictures. Lengths are published ones: FN MAG 1,263 mm,
CIS 50MG 1,670 mm with a 1,143 mm barrel, and the CheyTac M200 behind the Foreign Intervention 1,346 mm with its stock out. Sources
disagree on the fifty (1,670 or 1,778 mm); the shorter is the bare gun. No true side photo of the fifty was found, so everything on it
but those two lengths is an estimate, as are most widths and both ammunition boxes.

- **Where.** `machine-gun-models.ts` (`buildMag`, `buildCis50`) and `intervention-model.ts`, all on `traceKit`.
- **FN MAG.** Solid stock, bright gas collar, piston tube under the barrel, carrying handle folded to the right. Held close like the rifles.
- **CIS 50MG.** Spade grips, slotted belt guides on both sides, a tall flip-up rear sight. It stays at arm's length, as a mounted gun
  would. The left guide lifts with the feed cover.
- **Intervention.** Kept tan, as the owner had it. The faction study is the same shape without the working parts.
- **Boxes.** An edition with more rounds has a deeper box in the same olive. Boxes that are scaled whole grow down from the lid
  (`edition-finish.ts`).
- **Seen on others.** A gun longer than 1.3 m is drawn a little coarser in other people's hands (`figure-guns.ts`), so the fifty keeps to
  the same limit as the rest.
- **Changing one.** Look at all eight FN MAGs, seven CIS 50MGs and both Interventions, with sights fitted and bipods down, and redraw
  the menu pictures, the skins shown on families 3 and 4, and the three outlines.

## The last five: SCAR 20S, XM29, QBZ-95-1, QBZ-191 and QTS-11

The fourth batch, redrawn the same way on 2026-12-31 and approved from pictures. All five are held close.

| Gun | Length used | How sure |
|---|---|---|
| SCAR 20S (Smart Power) | 1,048 mm, FN's shorter figure | Its rail teeth, 10 mm apart in FN's own side photo, give the same |
| XM29 (Peace Offering) | 890 mm | Published; good side photos of the earlier version, not the later Block 3 |
| QBZ-95-1 (Strong Objection) | 743 mm | A museum's card and a clean side photo |
| QBZ-191 (Consensus Builder) | 950 mm, stock out | Sources disagree; the Australian Army says 900 |
| QTS-11 (Win-Win Cooperation) | 950 mm | Published, but only angled photos were found, so its shape is the least exact |

Every width is an estimate.

- **Where.** `longwatch-model.ts`, `oicw-model.ts` and `collective-models.ts`, on `traceKit` and `traced-proxy.ts`. The faction studies are the
  same shapes. `proxy-weapon-models.ts` now holds only their descriptions and picks the builder.
- **Magazines.** The SCAR 20S's and XM29's are longer than in the photos, for the 20 and 40 rounds they hold here.
- **Launchers.** The XM29 changes a box in its stock. The QTS-11 takes a single grenade by hand, as the real one does, behind a bright bolt.
- **Sights.** Each scope looks as large when aimed as it did before; `relief` in the model sets that. The Bilateral Accord's second sight is
  a small round one beside the first, and its launcher aims through it.
- **Cocking.** The SCAR 20S is cocked on its left side and the QBZ-95-1 from above, under its carrying handle.
- **Changing one.** Look at all five, both launchers and both halves of the Bilateral Accord, and redraw the outlines.

## The MP5

The submachine gun (family 19, since 2026-12-27) is free to everybody in its plain
version and goes in the main slot. It is the lightest main gun to run with and the
quickest to bring up, fires fast, and is weak past fifteen metres. The owner chose the
police theme and approved the looks from a mockup; none carries a real police crest.

| Version | Tier | Level | Price | Damage | Interval | What it wears |
| --- | --- | --- | --- | --- | --- | --- |
| Neighbourhood Post | Issued | 1 | free | 26 | .075 s | Plain black, solid stock, worn edges |
| IC Please | Field | 2 | 1,200 CR | 28 | .072 s | Dark blue, white stripe, sliding stock |
| Roadblock Ahead | Elite | 7 | 2,400 CR | 34 | .070 s | Orange and white bands, torch |
| Plainclothes | Ultra | 12 | 380 TK | 36 | .066 s | Unmarked black, built-in silencer |
| Lim Kopi | Legendary | 18 | 520 TK | 42 | .064 s | Coffee brown and gold, red dot, a packet of kopi |
| Low Crime Doesn't Mean No Crime | Mythic | 26 | 720 TK | 50 | .060 s | White and blue checks, lamps, red dot, torch, two clamped magazines |

- **One model wears all six** (`mp5-model.ts`). Parts that only some versions have sit in
  groups tagged with `configs`; `applyMP5Edition` shows one version's set in its colours
  and is called first by `dressWeapon`, so a finish goes on over it. The shop item's
  `config` names the version. Review page: `scripts/fixtures/mp5.html`.
- **Its magazines are its own.** It fires the P30's 9 mm, so loose 9 mm feeds both, but
  `magazinePattern` keeps an MP5 magazine out of a pistol. Code that wants "the pistol's
  magazine" asks `pistolMagazine`, not the calibre.
- **The round leaves at the P30's speed** (650 on the table below), not a real MP5's 400,
  so that the longer gun is never slower than the pistol.
- **Its shape** was redrawn on 2027-01-02 from side photographs scaled to the published lengths: 680 mm with the fixed stock, 700 and 550 mm
  with the sliding one out and in. The gun before it was about 7 cm too long in front and its stock 4 cm too short. Widths are estimates.
  The bore and the red dot stayed where they were; the iron sights came down about 1 cm. It is held close, like the other main guns.
- **The port and the bolt.** `openPort` gives it a real opening, and the bolt moves with every shot while the handle stays still, as on
  the real one. It does not lock open: a 9 mm MP5 closes on an empty chamber.
- **The cocking handle** stands out to the left and up, and the left hand hooks its fingers over it (`HOOK_HAND` in `fps-viewmodel.ts`).
  `userData.action.hook` says how far it turns to sit in the notch at the back of its slot.
- **Loading it.** At the start of a life the handle is pulled back, hooked up in its notch and slapped down (`slapRack`, `SLAP_BEATS`). In
  the reload from empty the magazine goes in first, then the handle is pulled right back and let go. Both are HK's own drills (operator's
  manual, 1989 draft): the slap for the first loading, the pull for reloading once firing has begun. The owner chose the pull over the more
  famous slap for the reload. No timing changed.

## Looking a gun over

Three looks, all only for show: none touches the ammunition, and a shot, a reload, aiming or running cuts any of them short. The owner asked
for them in place of turning the gun to show its state during a reload, after the levels of inspecting in Gray Zone Warfare.

- **K** turns the gun to show both sides. Every gun has it. It takes 3.6 seconds.
- **Shift + K** takes the magazine out and holds it up: the rounds at its lips, and how far the brass reaches down the sight holes in its back,
  the lowest going dark first. Shift is the run as well, so asked for on the run it slows to a walk until Shift is pressed again.
- **Alt + K** turns the opening to the eye, and the hand draws the bolt or slide back a little to show brass or an empty chamber. A gun the
  last round left open is only turned. The MP5's bolt does not lock open, so its empty chamber is drawn open by hand.

Every gun has all three. A touchscreen has three icons under the ammunition count, one for each look; the look under way is lit, and a second tap ends it. At a full-stick run none of them starts. Some guns do it their own way:

- **Ultimax.** Its bolt waits at the back while there is a round, so Alt + K only turns it, to show the round waiting. On an empty drum the
  bolt is shut and is drawn by hand. The drum's holes go round its back. Kongsi's rifle magazine has them down its back.
- **FN MAG, MG4, CIS 50MG.** Shift + K turns the gun to show a window in its box, with the belt folded up inside; the box stays on. Alt + K
  lifts the feed cover to show the belt in the tray.
- **Foreign Intervention and Win-Win's launcher.** The firing hand turns the bolt up and draws it, then leaves it open to be seen. The launcher
  holds one grenade under its bolt and has no magazine, so Shift + K shows the same thing as Alt + K (`lookFor`).
- **Peace Offering's launcher.** The hatch in the stock drops open over its port.

The SAR 21, Ultimax, Intervention, Peace Offering, Strong Objection, Consensus Builder and Win-Win had their ports painted on until 2027-01-02.
They are now cut, with a bolt inside that is thrown back by each shot like the other rifles' (the Intervention's goes with its handle). The
first two come as files, so theirs are cut as the file arrives (`openLoadedPort`). None of these bolts stays back on empty.

- `weapon-inspect.ts` has each gun's poses and the timing. A gun gets both looks by being added to `LOOKS`; it needs a port cut with
  `openPort`, or a slide. `gunHold` turns the gun and `createWeaponHandling` moves the hand, the magazine and the bolt.
- `magazine-look.ts` draws the rounds at the lips and the holes on the solid magazines. The holes are found by looking at the back of the
  magazine, so they follow its curve. **Where they are is our choice**, not measured from the real magazines. The G36's and XM8's
  magazines are clear and show their own rounds, as does the SAR 21's. The window in a belt gun's box is ours too: the real boxes are shut.
- Cut short, the gun comes back over `INSPECT_CUT` rather than in one frame.
- `scripts/fixtures/gun-in-hand.html?view=inspect&look=magazine&at=.45&rounds=18&capacity=30` shows one moment; `look=chamber&at=.5`, with
  `&open` for a gun that ran dry. `scripts/fps-inspect-smoke.mjs` presses the keys in the running game.

## How a weapon is built

There is a hardware build behind every weapon; only the finished weapon is
sold. A variant's figures are not written beside its name, they are computed
from the hardware it is made of, so the shop can say which part is responsible
for which gain: the Garang's 50 damage is its match barrel's +14 on the
platform's 36, and the dossier says so.

`applyBuild` folds a variant's internal parts onto the platform. Numeric fields
add, `mobility` multiplies and `ballistics` replaces. Issued weapons have no
parts and are the platform itself. `armory-variants.test.ts` pins what every
weapon resolves to, so a change to a part that moves a figure fails there
first, and it holds that no weapon carries a hand-written `stats` block.

Internal parts and fitted hardware are permanently part of the selected variant. The optic, magazine and handling summaries are read-only on every weapon, including issued and field variants.

| Weapon | Fitted | Slot |
| --- | --- | --- |
| SAR 21 · Garang | Match trigger group | handling |
| SAR 21 · Own Time, Own Target | Fitted 1.75x match scope, free-floated barrel and match trigger | optic, handling |
| SAR 21 · Sharpshooter | Integrated 3.0× sight in the issued housing | optic |
| Ultimax · Encik’s Favourite | Reinforced feed tray and buffer | handling |
| Ultimax · Fort Siloso | Heavy barrel, bipod and buffered carrier | handling |
| [Accessory variants](#accessories) | Suppressors, compensators, lasers, lights, sights and a brace | optic, muzzle, rail, handling |

Legacy saves discard modular attachment ownership and clear all weapons' attachment selections, without refunds. All other valid progress and equipment survive. Runtime resolution ignores injected attachment data too, so switching variants or opening a preview cannot revive an old modification.

## What the build looks like

There is one GLB per platform, so a tier used to reach the preview as the same
silhouette in a different accent: the figures said the Own Time, Own Target was a different
rifle and the picture said it was a repaint. A variant now wears its parts.

`weapon-hardware.ts` derives that from the build rather than from a second list
keyed on weapon ids, so a variant added tomorrow arrives wearing its hardware
with nothing to update. A part is read by what it does:

| A part that… | reads as | and shows up as |
| --- | --- | --- |
| adds damage | a barrel | a thicker profile, flutes past half weight, a machined chamber collar |
| adds damage *and* movement | a lightened barrel | a slotted shroud with cooling ports, since weight removed cannot look like weight added |
| carries its own `ballistics` | a match barrel | the longest profile, behind a ported muzzle brake |
| adds or gives up rounds | a magazine | a longer magazine and baseplate on the rifle, a deeper or shallower drum with an accent band on the support weapon |
| shortens the cycle | a gas system | a gas block, regulator and tube above the barrel, vents scaling with how much quicker |
| is fitted to the handling slot | a bipod, a free-float nut or a buffer | legs stowed forward under the barrel, a barrel nut with daylight behind it, or a pad on the butt |

How pronounced a fitting is comes from the share of the *platform's own* figure
its part shifts, against the share that reads as the heaviest hardware on the
ladder (`REFERENCE`). Relative to the platform rather than to the rest of the
catalog, so a heavier barrel added later cannot quietly reshape every weapon
already on the shelf.

`weapon-fittings.ts` turns that plan into geometry, and `dressWeapon` calls it,
so the shop preview and the FPS viewmodel show the same weapon. Every fitting
lands in a zone the authored mesh leaves empty — the bare barrel ahead of the
handguard, past the muzzle, under that barrel, on the magazine node, or off the
back of the butt — so nothing has to intersect geometry it cannot see. The
anchors in `ANCHORS` were measured off the GLBs themselves, by binning vertex
positions of each primitive along the model's -Z axis to find where the mesh
stops and where the empty air is; re-measure the same way if the assets are
re-exported. The magazine is the one authored node the fittings touch: a drum
scales in place and a box magazine grows downward through a child mesh, so the
viewmodel's reload animation, which reads position and rotation only, still
plays over the change.

The words follow the geometry. The preview chips each fitting over the model
("Match barrel", "Deeper drum"), and the dossier prints what to look for under
the part that paid for it, next to the stat it bought. `weapon-hardware.test.ts`
covers the plan without a renderer and `weapon-fittings.test.ts` covers the
scene graph headlessly — which meshes land where, what the magazine ends up
scaled to, and that a teardown puts the model back exactly as it was found.

## Accessories

Eight variants are built around what is fitted to them. Seven are the
platforms' top tiers and out-kill everything they outrank (see
[what outranks what](#what-outranks-what)); the Blur Like Sotong is a Field
sidegrade (`specialist: true`). Each accessory is a `FittedPart` with
`accessories` (`weapon-accessories.ts`), resolved onto the weapon's spec, and
each one changes something in play besides a figure in the dossier:

| Accessory | In play | Where it is read |
| --- | --- | --- |
| Suppressor | Muzzle flash cut to a tenth; the report a fraction as loud, and heard by other players as if from 2.5× further off; arena heat from the shot ×0.3, so world events are drawn to you far less; the round leaves 8–10% slower | `fps-effect-styles`, `gunshot-audio`, `gunfire-reports`, `arena-rules` |
| Compensator | Recoil ×0.78–0.8; a bigger flash, a louder, sharper report and more heat | the same |
| Laser | Hip-fire cone halved (aimed fire unchanged); a red beam and a dot on the crosshair while the gun is simply carried. Recoil, a fast turn or a reload swings it off with the muzzle, and hip shots go to the dot. **B** switches it | `accessorySpreadScale` in `fps-engine`, `weapon-rail-effects` |
| Weapon light | A spot cone from the muzzle that lights the scene at night (a tenth as bright by day); the lens glows. **L** switches it | `weapon-rail-effects` |
| Folding brace | Recoil ×0.75, recovery ×1.2, hip cone ×0.75 | `resolveLoadout`, `accessorySpreadScale` |
| Slide-cut red dot | A 1× dot over the P30's iron sights, which co-witness through the window | `weapon-sight-housings`, `weapon-optics` |
| Holographic sight | A 1× window with a 65 MOA ring around the dot | the same |
| 4× prism | A magnified prism with the `prism-chevron` reticle, its chevron lit red | the same, `scope-reticles` |
| Offset dot | A 1× dot at 45° beside the prism. **X** rolls the weapon over onto it and back; the HUD and the scope picture switch with it | `WeaponSight.offset`, `fps-engine` |
| Pistol scope | A 2.5× long eye-relief scope on a slide-ride mount | `weapon-sight-housings` |

| Variant | Tier | Level / price | Fitted | Damage · rounds · cycle |
| --- | --- | --- | --- | --- |
| P30 · Blur Like Sotong | Field | 3 · 1,500 CR | Laser-light module, 21-round magazine | 28 · 21 · .20 s semi |
| P30 · Lights Out | Ultra | 8 · 400 TK | Match barrel and trigger, slide-cut red dot, suppressor | 36 · 15 · .20 s semi |
| P30 · Kiasu Hunter | Ultra (specialist) | 15 · 450 TK | Long hunting barrel, 2.5× pistol scope, 2.4× precision | 50 · 15 · .32 s semi |
| Ultimax · Lights Up | Ultra | 9 · 420 TK | Heavy barrel, tuned gas, 75-round drum, holographic sight, weapon light, compensator | 54 · 75 · .068 s |
| SAR 21 · Night Owl | Legendary | 12 · 540 TK | Threaded match barrel, match carrier, holographic sight, suppressor, laser in the handguard | 58 · 36 · .094 s |
| P30 · Chiong Ah | Legendary | 14 · 520 TK | Selective-fire sear, 33-round stick, compensator, folding brace | 36 · 33 · .09 s **auto** |
| P30 · Atas Race Gun | Mythic | 20 · 680 TK | Long slide, race trigger, 20-round magazine, slide-cut red dot, compensator | 50 · 20 · .13 s semi |
| SAR 21 · Two Eyes Open | Mythic | 22 · 720 TK | Chrome-lined match barrel, competition carrier, 4× prism with offset dot, compensator | 60 · 36 · .088 s |

**Tiers above Elite.** Rarity runs Issued, Field, Elite, then **Ultra**,
**Legendary**, **Mythic** and **Ultimate** (`ITEM_TIERS`, `tierRank`). The exchange sells variants through Mythic. Its high-tier builds have fixed equipment and handling. They are token-priced and unlock later the
higher they go. Each has its own shop colours (teal, violet, crimson with a
gold edge and a slow glow, which reduced motion stills), its own flash, tracer
and brass (`fps-effect-styles`), and a rarity chip beside the weapon's name in
the field HUD from Elite up. Ordinary enemy patrols stay within Issued to Elite.
Rare Black Kite squads carry their own Ultra, Legendary and Mythic enemy configurations;
these can be recovered from casualties. The two faction Ultimates appear in expedition cargo and central arena drops.

The sidearm carries most of them because it has the least balance to protect:
it already trails the main weapons, so the P30 gets a machine pistol and a
scoped hunting handgun as well as the quiet and the lit builds.

Models: `weapon-accessory-models.ts` builds the muzzle devices, rail devices and
brace on the platform's own model, and leaves `fps-muzzle-exit` (where the
flash and the shot's origin move to), `fps-laser-emitter` and
`fps-light-emitter` for the engine; `weapon-sight-housings.ts` builds the sight
housings and says where `weapon-optics` puts each lens. Mount points were
measured off the GLBs by binning vertices along -Z, as for the build fittings.
Open-frame red dots share `buildOpenReflex`, shaped after Call of Duty's: a thin
hoop with an arched top on a low base, with shoulders behind it and the emitter
just showing under the window. It is used by the Soft Power, Strong Objection
No. 496, the slide-cut dot and the offset dot. Lens and glass take the hoop's
`SightWindow` outline, so glass fills the opening. On the proxy rifles the whole
sight is the dark hardware material, because each model is held to six draw calls.
The torch exists only when the loadout carries one and is switched by
intensity, because adding a light recompiles every lit material.
Touch play gets two pad buttons (`cant`, `rail`) only for a weapon that has them.

The machine guns take their sights on a rail along the feed cover, as the real
guns do. The sight rides the cover (`SightHousing.carrier`): the housing is
reparented to the cover node, offset by its rest position, so it swings up with
the cover on a belt change and sits exactly where the housing says while the
cover is shut. The rear aperture or notch folds away under it
(`SightHousing.folds`), restored when the sight comes off. The Lepak Position's
4× and the Bukit Timah's 6× use it.

Review any variant at `/scripts/fixtures/weapon-accessories.html?variant=p30-silent`
(`&view=side|hip|ads|cant|irons`, `&night=1`, and `&yaw=`, `&zoom=`, `&cz=`, `&cy=`
for side close-ups). `scripts/fps-accessories-smoke.mjs` drives the cant and
the laser-light through the real engine; `weapon-accessories.test.ts` covers
the rules, the sounds, the models and the dossier without a browser.

## Parameterized bullet impacts

Surface hits leave lit, normal-mapped craters with a chipped rim and cavity
occlusion. This is apparent depth on a decal, not a change to world geometry or
penetration. The normal data is linear; only the colour texture is sRGB. Each
instance stores its own depth and fade, so holes from different weapons share
one draw call. The normal map's strength is the square root of the hole's
depth-to-radius against the issued 5.56 mm round's (`scorchRelief` in
`fps-impacts.ts`), so that round shows the atlas's authored slopes, a shallow 9 mm
hole reads at about 0.8 and a .50 at about 1.8; blood is flat. The pooled
dust/smoke uses three normally blended wisps per hit, visible against bright
scenery as well as dark surfaces.

`WeaponSpec.caliberMm` sets bore diameter. Both current platforms are 5.56 mm;
a future complete variant can change caliber through an internal build part.
`fps-impact-profile.ts` derives these visual parameters from caliber and resolved
damage (an arcade power proxy, not a physical energy calculation):

| Parameter | Main driver |
| --- | --- |
| Hole radius | Caliber; 7.62 mm is 1.6 times the width of 5.56 mm at equal power. A pistol round (9 mm) counts six tenths of its bore, so its hole is just under a rifle's |
| Apparent hole depth | Variant power and remaining shot energy |
| Smoke size, opacity and lifetime | Variant power; caliber also affects cloud size |
| Spark count | Variant power, bounded to the fixed pool budget |

Relative to BMT, Own Time, Own Target keeps the same bore width but resolves to
2.14 times the apparent depth, 1.69 times the smoke size, and about 0.88 seconds
of smoke instead of 0.60. Per-variant art direction can override fields through
`registerEffectStyle(id, { impact: { ... } })`; the renderer has no weapon-name
branches. Penetration and ricochet energy losses attenuate the effect. Projectiles
keep their firing weapon's style when landing after a swap. Water still splashes,
and practice targets still omit smoke and persistent holes. Surface normals
include instance transforms, so marks align on rotated batched scenery.

### What was struck

`fps-surfaces.ts` sorts a hit into seven kinds, which also settle armour-piercing depth, footsteps and echo.
For the look of a hit alone, `fps-finish.ts` splits those into sixteen finishes: raw concrete, painted plaster, brick
and clay, glazed tile, stone and paving, tarmac, bare steel, painted steel, glass, timber, bark, leaves, turf,
earth, sand and flesh. Each has its own mark (leaves and bodies take none), one or two sorts of fragment and
its own dust in `SURFACE_LOOKS`; `sound` there names the kind it is heard as.

- The finish is read from the colour really drawn: the material's, times the copy's own on instanced blocks,
  times the corners' on painted hills. So most scenery needs no tag. Where the reading is wrong, name the
  material (`brick`, `tile`, `stone`, `bark`) or set `userData.impactSurface`.
- Flakes, dust and some marks take the struck colour, so a red container sheds red paint.
- An undrawn shape that stands for something else answers through `userData.struckAs`; parked cars and drinks
  machines do (`live-prop-finish.ts`), so a windscreen crazes and a door rings.
- One round leaves one mark. The nine hard finishes have six shapes each (`decal-painters.ts`): three for pistol and
  rifle rounds, and three for 7.62 mm and up that break the face away in one uneven patch, with cracks and nicks
  about it. The hole differs too: torn, oval, two bites run together, or a groove from a round that came in askew.
  Marks are turned and mirrored at random, and two running are never the same shape. A part too narrow for a wide mark gets a small one.
- A worker paints them once a page (`decal-atlas.worker.ts`, under a second), so a map does not wait. Until then marks are clear.
- A new finish needs a row in `SURFACE_LOOKS` and a painter in `decal-painters.ts`; the atlas lays itself out.
  Fragment counts stay at a dozen or fewer, since a burst shares one pool.
- `scripts/fixtures/impact-materials.html` draws them all: `window.board(1.6)` for the marks, `window.board(.12)`
  for the burst, `window.board(1.6, true)` for the seven kinds alone, and `window.wall()` for every shape on the hard ones.

## Range and hit zones

Damage is no longer a single number per weapon. `hitDamage` resolves each round
from the range it travelled and the zone it struck, and both the engine and the
shop dossier call it, so a purchased band cannot mean one thing in the range and
another on the item card. Results are rounded, so shots-to-kill breakpoints stay
predictable.

Falloff holds full damage inside `near`, interpolates linearly to `minScale` at
`far`, and holds that floor beyond it. Each target carries a second, smaller
collider above centre mass; a hit there multiplies damage by the weapon's
precision trait. The two colliders never overlap, so the nearest-surface rule
picks exactly one.

| Weapon | Full damage to | Floor at | Floor | Precision |
| --- | --- | --- | --- | --- |
| SAR 21 · BMT | 30 m | 90 m | 55% | 1.6x |
| SAR 21 · Own Time, Own Target | 45 m | 130 m | 75% | 2.2x |
| SAR 21 · Sharpshooter | 60 m | 150 m | 80% | 2.4x |
| Ultimax · Sai Kang | 14 m | 45 m | 40% | 1.5x |
| Ultimax · Fort Siloso | 24 m | 70 m | 60% | 1.9x |
| MP5, every version | 15 m | 45 m | 35% | 1.5x |

Drill targets sit 12.0-30.3 units from the spawn, so the rifle's band does not
bite inside the range while the support weapon's does. Both paid variants are
strictly better than their platform's issued band at every distance.

Matches use the same sum (since 2026-12-24; the owner chose it). The match host
keeps each carried gun's falloff and precision within bounds (`hitTraits` in
`arena-rules.ts`) and prices a round with `hitDamage` where it lands, for
players and bots alike. Before that, a player's rounds and those of bots on the
player's side did flat damage. A vehicle's own guns still do. One exception
stays: between two bots, limbs take a full hit.

An armour-piercing round (`penetration`) goes on through people and thin cover,
in matches, at the range and in the copy each screen draws, by one rule
(`round-through.ts`, the owner's choice of 2026-12-24). Thin is by material and
by the depth along the shot: wood to 1.3 m (a tree trunk to 0.3 m), sheet metal to 0.3 m, anything else
to 0.12 m. Thick walls, buildings, the ground, water, vehicles and the street
props stop it. A material nothing is known about counts as concrete.

## Travelling rounds

Every carried gun's rounds travel. A weapon's `ballistics` gives a muzzle
velocity and a downward acceleration, set by `muzzleBallistics` from the gun's
real muzzle velocity times `BALLISTIC_SCALE` (.75) under real gravity (9.8). The
districts are compressed and most fights happen at short range: at real speed a round
would read as instant, and scaled by the whole compression it would crawl. At
.75 a rifle round crosses 100 m in about a seventh of a second, so a long shot on
a moving target needs a little lead. It was .55 until December 2026; at that
speed the lead at medium range felt more than a rifle should ask for. Longer shots require more holdover.
Hitscan (`HITSCAN`, infinite velocity) is still the degenerate case of the same
code, but no catalog weapon uses it.

Rounds are stepped per frame and raycast segment by segment, so they can be
blocked in mid-air and arrive late. Falloff reads the whole arc a round
travelled rather than its final segment. Rounds in flight are capped, and they
share one batched draw rather than an object each.

Infantry travel limits are shared by the range, arena authority and local
visuals: rifles and light MGs reach 300 m, the carried FN MAG and CIS 50MG
reach 400 m, and the P30 reaches 180 m. These limits are separate from damage
falloff: each weapon retains its existing minimum damage beyond its far band.
Cover still stops rounds along their actual arc. Vehicle-gun limits are separate.

Infantry identification builds gradually for each observed actor. Role sight
figures are reference distances for spotting speed; passive identification can
reach the carried weapon's travel limit when sight is clear and the target stays
exposed long enough. For ordinary assault infantry, a stationary standing target
takes about 0.4 seconds at 20 m, 1.2 seconds at 65 m, 4 seconds at 150 m and
9 seconds at 250 m to identify, followed by the existing reaction delay. Moving
targets are easier to notice; settled crouch and prone reduce exposure to 60%
and 28%. Accepted shots add a brief fading visual cue, with compensators more
conspicuous and suppressors less conspicuous. Walls, foliage and smoke still
block visual evidence. Partial glimpses fade; identifying one actor does not
identify another or a new respawned life. Normal visual memory lasts six seconds
and stores only the last confirmed position. Each bot performs at most one
normal sight sample per 0.2-second recheck, rotating past obstructed candidates.
Nearby newcomers can interrupt slow identification of a distant target; an
occluded nearby actor cannot monopolize attention.

Direct hits and bullets passing within 2.5 m create a twelve-second threat report and alert up to
four same-faction bots within 35 m. Alerted bots evade for four seconds, seeking
nearby cover when available, and can return fire at a visually confirmed attacker
out to their own weapon's travel limit, even beyond their sector leash. Cover,
foliage and smoke still control sight. Hidden attackers leave a saved position
to investigate; reports expire rather than tracking their hidden movement.
Existing reaction delays, aim spread and the two-bot firing limit remain.

Capture squads keep their assigned facility as their movement goal while
observing or firing at players. At the site they stay close enough to complete
capture/build/repair work. Searching for a lost player cannot replace that
objective. A short evasive action may interrupt the approach, but repeated
harassment cannot restart that four-second detour indefinitely. Barrage escape
and explicit squad orders retain their priority. Unassigned patrols search a
last confirmed position briefly, then return to patrolling; they do not follow
the live coordinates of unidentified or hidden players.

| Weapon | Real m/s | Game m/s | 100 m flight |
| --- | ---: | ---: | ---: |
| SAR 21, Ultimax | 970 | 534 | .19 s |
| G36, XM8 | 920 | 506 | .20 s |
| MG4 | 925 | 509 | .20 s |
| CIS 50MG | 890 | 490 | .20 s |
| FN MAG | 840 | 462 | .22 s |
| P30, MP5 | 650 (tuned; really about 360 and 400) | 358 | .28 s |
| SAR 21 · Own Time, Own Target | 1130 | 622 | .16 s |
| SAR 21 · Sharpshooter | 1150 | 633 | .16 s |
| XM8 · Sharpshooter | 1160 | 638 | .16 s |
| Ultimax · Fort Siloso | 1050 | 578 | .17 s |

In the arena and the open world the host flies the real round (`launch` and
`stepRounds` in arena-rules): walls, rendered cover, people, vehicles and raiders are tested along each
tick's stretch of its arc, so a target can step out of its way. Hits reach the
shooter when the round lands (`takeHits`; a guest gets an `arena-hit` message
then). The shooter's own screen flies a show-only copy along the same arc for
the tracer and impact. Bots aim ahead of a moving target by their rank's `lead`
share of the round's flight, and up by its drop.

Vehicle guns fly too: the car's roof GPMG at 462 m/s and the helicopter's chin
HMG at 490 (`VEHICLE_COMBAT[kind].ballistics`), leaving their own hull, in the
arena and on the Training range alike. The raid helicopter's door gun flies at
468 m/s; its walk-in rounds are real tracers that harm nobody. Snapshots carry
every round in flight (`rounds`), and each screen flies show-only copies of
everyone else's, and of every vehicle's and raider's, for tracers and impacts
(`adoptPublishedRounds`), within 220 m of the viewer. Each published round
names its gun as its strike's look is built, bore (`calibre`, mm) and the damage
the look is sized by (`power`): a bot's drawn variant, a vehicle gun's own
figures, and for the raid door gun a GPMG's (7.62 mm, 60), since its in-game
damage is set low for balance. Each screen builds and registers that look on
first sight, so a .50's strike reads as a .50's wherever it came from.

The AI pilot compensates. `PilotContact` carries the range to a target and the
observation carries the equipped ballistics, so the controller holds over by the
drop at that range and tests its firing gate against the compensated error
rather than the raw one. Both fields pass through the strategy whitelist, which
copies fields explicitly; a hitscan velocity survives JSON as `null` and is
restored to instant rather than rejected.

## Penetration

A shot resolves every surface it passes through rather than stopping at the
first. Its damage decays once per surface, so a round that reaches a target
through cover lands for less than one that arrives clean, and a round that
lines up two targets damages both. Penetration remains an engine trait for authored weapons; the retired Penetrator and Fragmenting magazines are no longer purchasable. No current variant grants those traits, so current player weapons stop at the first surface.

Thickness is not modelled: each intersected face spends one surface, so a solid
prop with front and back faces costs two while a thin panel costs one.
The splash trait adds a burst where the shot stops: everything else within
2.2 m takes a share of the damage, full at the centre and 35% at the edge. The
target struck directly is excluded, having already taken the round itself, and
a round spent on penetration carries its reduced damage into its burst. A round
in flight carries its remaining budget and its decayed damage between frames,
so piercing works the same whether the shot was instant or travelling. The
arena host still resolves only the nearest surface.

## The knife

Everybody carries one, bots included; it takes no slot and weighs nothing. The owner's rule (2026-12-24): **two jabs from the
front, one from behind**, whatever armour the other person has on.

- **V** jabs and the gun comes straight back; held, the knife stays out and the trigger jabs, until a weapon is chosen or R is
  pressed. In a vehicle V still changes seat. Touch has a button left of crouch; on a controller, hold Y.
- It reaches two metres, not through walls or thin cover, and one jab hits one person. A teammate only flinches. With the
  knife out there is no shooting, reloading or aiming, and no extra speed. Jabs are .75 s apart.
- With the knife out and an enemy's back in reach, it turns over in the hand: a stroke now will be the one from behind. The
  screen asks the same question as the host, `knifeStroke` in `knife.ts`, so what the hand shows is what the host will do,
  give or take the moment in between.
- Bots jab when they are in reach with an empty gun or at somebody's back.
- Numbers are in `KNIFE`; the hand, the model and the timing are in `knife-viewmodel.ts`. `scripts/fixtures/knife.html` and
  `knife-figure.html` draw every stage of both strokes, from inside and outside.
- The practice range with dummies has no match host yet, so there is no knife there.

## Supplies

The elastic bandage and white smoke grenade are free issued utilities, packed by default. Other utilities rent for one, two or four hours of active play. The two-hour term saves 10% and the four-hour term saves 20%. A stun grenade costs 190, 342 or 608 CR. Choose **Rent & equip** to pack it immediately. Each packed utility adds its weight once.

Old saves refund carried and stowed copies at their old prices in the original currency, subject to the existing wallet caps. The refund runs once when the updated profile is saved.

| Control | Tap | Hold |
| --- | --- | --- |
| `F` — Recovery | Use the selected food, dressing, medkit or plates | Choose a carried recovery item |
| `G` — Combat | Ready the selected grenade or other throwable | Choose a carried combat item |

Every utility has its own number of charges and its own recharge time, both listed on its Store page (`chargeByItem` in `src/game/utility-recharge.ts`). The elastic bandage holds three charges at 25 seconds each and the smoke grenade three at 30. Single-charge items such as the combat medic pack keep one long recharge. A completed use or accepted throw spends one charge of that item only. Spent charges return one after another while the rest stay ready. The wheel marks each item with its own ring, which fills clockwise as the next charge returns, and a charge count on items that hold more than one. The center shows the pointed item's charges and the seconds to its next one. The belt slot shows `2/3` and counts down only when the item is empty. Swapping items, respawning and crossing districts retain every timer. Each new match starts full.

A carried automatic ammo pouch provides up to two compatible magazines when a reload needs a spare. It holds two charges at 75 seconds each. Ammo Refill sits on the recovery wheel with its own 120-second recharge.

The catalog's `medical` field ('dressing' or 'kit') still chooses the use
animation: a kit is opened and worked through (4.4 s), a dressing wound on
(2.7–3 s). Grenades still use fire to cook/release to throw and aim for a lob.

### Food effects

Food heals and then keeps working for a while (`food-effects.ts`). Every effect
comes from something in the food, and the tier is how much of a meal it is: a
snack carries one effect, a hawker plate two, a full ration three. Ultra and up
are local legend rather than bigger meals and carry the strongest version of
what they give. A test holds that no higher tier carries a weaker or shorter
version of an effect a lower tier has.

| Food | Tier | Heals | Effects, and where they come from |
| --- | --- | --- | --- |
| Kaya toast set | Issued | 20 | Wired: reloads 12% faster, 60 s (the kopi) |
| Curry puff | Issued | 30 | Energised: 5% faster on foot, 45 s (pastry and potato) |
| Chicken rice | Field | 60 | Well fed 1 HP/s, 40 s; energised 5%, 90 s (slow-burning rice) |
| Bak kut teh | Field | 45 | Load bearer: load feels 35% lighter, 120 s (the dock coolies' breakfast); well fed 0.8 HP/s, 40 s |
| Malt field ration | Elite | 100 | Well fed 1.5 HP/s, 60 s; energised 8%, 120 s; load bearer 50%, 180 s |
| Mala xiang guo · Da La | Ultra | 80 | Numb: 20% less damage, 90 s (the ma); fired up: 12% faster fire and 12% more damage, 90 s (the la); well fed 1.5 HP/s, 60 s |
| Ah Ma's tingkat | Legendary | 100 | Well fed 2 HP/s, 90 s; energised 10%, 180 s; load bearer 60%, 240 s; Ah Ma's watching: once in 300 s, a lethal hit leaves 35 HP. Takes 7 s to eat |
| Smoking Corner Special · Cigar and Milo Set | Mythic | 50 | Five cigarettes bundled into one "cigar", a BBQ slab smoked over them, an iced Milo. Well fed 2.5 HP/s, 90 s; energised 15%, 240 s; steady aim (25% faster onto the sights, 25% less kick), 180 s; wired 25%, 180 s. Takes 6 s |

An effect already running is refreshed, never stacked: the stronger strength and
the longer time win. The effects show as timed chips over the belt and end when
the player goes down or the exercise resets.

Hold `F` to choose a specific food, then tap `F` to eat it. A selected food
with buffs can be eaten at full health. Eating starts the meal’s recovery cooldown.

In any arena (a shared LAN match, Solo vs bots, every expedition) the host owns
supplies. At the commit point the engine sends the item's id (`useSupply`,
`arena-supply` over the wire). The host then heals, refills the inserts up to
what is worn, and starts the meal from the catalogue's figures, never the
client's. It runs the timers, the healing over time, the gun and damage effects
and Ah Ma's save. The host checks each player's packed utilities and slot cooldown before applying an effect. Each player's meals ride in the snapshot (`actor.food`,
validated on arrival), and the engine copies them for the HUD and for what the
host never sees: the stride, the load and the sights. A player using a supply
sends its progress with their input, so everyone else sees them kneel to patch
up or eat, as bots do. Ammo pouches stay with the engine, which owns the physical magazine inventory.

Armor is restored only up to the protection the equipped inserts provide, and
ammunition fills up to two empty rig pouches with magazines compatible with the weapon in hand. Each packed utility contributes its carried weight throughout its recharge.

## Weapon slots

Every loadout has one main weapon and one P30 sidearm. Renting the extra slot
adds an optional second main, with no level gate: **40 / 72 / 128 TK** for
**1 / 2 / 4 hours** of active play. It may be left
empty to travel lighter; main and extra must use different platforms. Premium
weapon variants can occupy any compatible slot without the extra slot.

The Armory slot selectors choose among stored platform configurations. Equipping
a variant from an uncarried main platform replaces main. Existing ownership,
balances and variant selections survive old-save migration, which starts with
SAR + P30. Field pickups replace a slot rather than expanding the loadout.

Keys **1 / 2 / 3** select main / sidearm / extra. Touch Swap cycles only carried
weapons. The multiplayer host rejects attempts to use an uncarried family.

## Enemy-issue weapons

Opposing forces carry three platforms the exchange never sells: an **XM8**
modular carbine, a **G36** rifle and an **MG4** light machine gun (families 5–7,
`xm8-inspired`, `g36-inspired`, `mg4-inspired`). They are catalog entries like
any other weapon, marked `source: 'enemy'`, so variants, builds, falloff, bipods
and the shop's own maths all apply; `isEnemyIssue` keeps them off the shop
shelf, the platform tabs, the carry selectors, the free issued kit and supply
crates, and `purchase` refuses them. A restored save, or a LAN peer's profile,
claiming one gets the baseline instead: taken weapons last one expedition.

| Variant | Tier | Config | Damage | Rounds | Notes |
| --- | --- | --- | ---: | ---: | --- |
| XM8 · Carbine | Issued | carbine | 33 | 30 | Integrated red dot on the carry handle |
| XM8 · Compact Carbine | Field | compact | 30 | 30 | Fastest cycle, shortest reach, short stock |
| XM8 · Sharpshooter | Elite | sharpshooter | 53 | 20 | Long barrel, 3.5× telescope, 45 m full damage, 2.1× precision, quick bipod, travelling rounds |
| XM8 · Automatic Rifle | Elite | automatic | 36 | 100 | Heavy barrel, twin drum, bipod |
| G36 | Issued | rifle | 36 | 30 | SAR-like reach, steadier, slower reload; 3× dual optic |
| G36K | Field | k | 34 | 30 | Short barrel and birdcage |
| G36C | Field | c | 32 | 30 | Compact; fastest G36; rail-mounted 1× red dot |
| MG36 | Elite | mg | 42 | 100 | Heavy barrel, twin drum, bipod |
| MG4 | Issued | standard | 31 | 100 | Belt-fed, bipod |
| MG4KE | Field | short | 29 | 100 | Short barrel, quick bipod |
| MG4 · Sustained Fire | Elite | heavy | 38 | 200 | Heavy barrel, 200-round box |
| XM8 · Spectre | Ultra | compact | 40 | 30 | Suppressed breacher, laser/light, 24 m full damage |
| G36 · Sentinel | Ultra | rifle | 46 | 30 | Braked rifle, 3× scope, laser/light, 42 m full damage |
| MG4 · Bastion | Ultra | heavy | 43 | 200 | Control brake, heavy bipod, 38 m full damage; long belt change |
| XM8 · Sovereign | Legendary | sharpshooter | 58 | 20 | Suppressed command DMR, 3.5× scope, 2.2× precision, 55 m full damage |
| G36 · Regent | Legendary | rifle | 51 | 30 | Suppressed command rifle, 3× scope, 2× precision, 48 m full damage |

**Rare deployments.** [Elite sweeps and command hunts](COMBAT-EVENTS.md#rare-black-kite-squads)
are the only source of these five variants. Every member is a veteran in
GPMG-rated composite plates. Ultra specialists have blue helmet bands and labels;
the legendary commander uses gold. Equipment remains expedition-only, following
the same enemy-drop and save-restoration rules as ordinary enemy weapons.

**Who carries what.** Each bot role lists weighted `armament`
(`arena-roles.ts`), drawn again at every spawn on its own seeded stream:
assault squads carry XM8 and G36 rifles, tanks the MG4 family, MG36 and XM8 AR,
snipers the XM8 Sharpshooter or a G36. The draw decides what they hold, what
they leave behind and how they fight with it: a bot's loadout slot takes the
drawn variant's fitted figures (`fittedVariantSpec`), so its damage, falloff and
precision multiplier (`hitDamage`, by range and by whether the round reached
the head), cycle, magazine and reload are the variant's. A role's `weapon` is
only the fallback for a slot no draw fills. Every mode's bots are armed this
way; only an expedition has pickups. Fixed suppressors, optics, recoil and muzzle
velocity resolve identically for the bot and the player who takes its weapon.

**How bots shoot it** (`arena-bot-combat.ts`). A trigger pull is a burst of
the role's `burst` length (assault 2–4, tank 4–8, sniper 1) at the weapon's own
cycle plus a little trigger slack (`botFireCadence`), then the role's
`shotDelay` pause. That length is then fitted to the shot (`botBurstRounds`):
the range allows twelve rounds out to 15 m and one over the range from there
(four at 45 m, three at 60 m), down to a rifle's pair, a tank's four or a heavy
gunner's eight (`botBurstLimit`); and both the draw and that limit are scaled
by how easily the shooter holds the gun (`botBurstEase`), which is the
weapon's recoil against a rifle's, by its square root, over the share of the
kick the shooter feels: three quarters kneeling, half lying, and a named
bot's own control. So a soldier lying behind a rifle fires bursts about twice
as long as one standing, and a world champion three times. Inside 10 m the
trigger is held as before. The role's aim error is the first round's cone; each round
already fired opens it by the weapon's recoil, and a magnified sight tightens
the opening round (`botShotSpread`). So an MG4 gunner lays down long, loosening
bursts, a G36 rifleman places short accurate ones, and a sharpshooter's single
round can land a 2.1× head hit. A bot that has just been hit flinches: its
spread is up to 3.4× wider, easing back over 0.45 s, and its next round waits
at least 0.12 s (`BOT_FLINCH`). Gas and crashes do not flinch it.

**Bots patch up.** Each spawn carries the role's `medkits` (assault and sniper
1, tank 2). Below half health a bot out of sight for a moment kneels, slings
its rifle and winds a dressing round its forearm for 3.2 s, coming back up
with 55% of its health restored; in sight it backs away first, unless it is
below a quarter and nobody has hit it for 2.5 s. A hit stops the dressing and
the kit is kept. Bots never patch up inside a marked barrage. The snapshot's
`healing` share drives the shared rig's pose (`CharacterDrive.healing`).

**Drops.** On an expedition, a bot seen alive and then dead (any cause,
artillery included) leaves its kit where it fell (`ExpeditionLoot.fallen`).
An enemy leaves its variant; a friendly leaves the issued weapon of its
family (SAR 21 · BMT, or Ultimax · Sai Kang in support). The weapon carries
only its magazine; beside it lie its rounds as a pickup of their own, half the
platform's issued reserve in its calibre (`WEAPON_AMMO`). Either side then
rolls `FALLEN_KIT` by rank: recruits 35% for an elastic bandage and never a
plate; regulars 50% for a field dressing or first aid kit and 30% for soft
inserts; veterans 75% for a first aid kit or combat medic pack and 70% for
ceramic plates (one in five of those Aegis). A dressing restores its catalog
health. For plates, **E / Collect** adds the dropped set's armor value to
your current armor, capped at the capacity of your worn inserts; absorption,
weight, rating and special traits stay with the worn set. Full armor leaves
the pickup on the ground. With no inserts, Collect equips the dropped set at
full armor. **I / Swap inserts** deliberately replaces the worn set and
fills the new set to capacity, even if that lowers your current armor. The
card previews both outcomes, including the swap's absorption, weight, rating
and special traits; touch controls offer separate Collect and Swap buttons.
The pilot only collects and never swaps inserts automatically. Rolls are
seeded by the expedition, district and the bot's life, so
the same body always leaves the same kit. The weapon is drawn as itself on its
side, in a tier-coloured ring with a label, and the HUD prompt reads like a
crate's: `E · Elite MG4 · Sustained Fire · replace main`; the kit lies within
a metre round it as a case or a pair of plates. Taking a weapon uses the crate
path (a loaded magazine and preserved compatible spares, or one full spare
magazine in an empty pouch if the same variant is already carried). A district keeps the newest six weapons and, apart from
them, the newest twelve kits; none are written into a checkpoint. A kill of
your own puts "… dropped by …" on the radio, and a friendly falling within
90 m puts "… is down, 40 m to your left. Left …".

**Models.** `enemy-weapon-models.ts` builds each platform procedurally, with
every configuration's barrel, handguard, stock and feed on one model in groups
tagged `userData.configs`; `applyEnemyWeaponConfig` (called by `dressWeapon`)
shows the variant's set and moves the muzzle socket to its flash hider. Sights
follow the real rifles. The XM8 carries its integrated sighting module (ISM): a
squared body on the carry handle with a round window, rubber eyepiece, front
shade, laser pod and battery cap, aimed as a 1× red dot. The XM8 Sharpshooter
swaps the ISM for a 3.5× telescope (the prototype's sharpshooter sight was
3.5×): a rail along the handle, two rings, turrets, bells and a rubber eyecup,
fitted as a fixed `optic` with a classic round `mil-dot` telescope reticle.
The SCAR 20S (`ff-longwatch`) uses a `tmr` hash crosshair instead of the G36
rangefinder fallback. Both are visual adaptations of Leupold's published
[Mil Dot](https://www.leupold.com/media/EN_2025_Leupold_Catalog.pdf) and
[TMR](https://www.leupold.com/reticle/tmr) designs: spacing and line weights
are tuned for small game lenses, not calibrated angular ranging. Neither is
a claim about these platforms' original factory reticles. Both light the inner
cross red (`SCOPE_GLOW` in `scope-reticles`), as the prism lights its chevron;
the SAR 21, G36 and match-duplex etchings stay black. The G36, G36K and MG36
carry the German dual optic: the carry handle is a 3× scope, objective in the
front leg and eyecup behind the rear block, with a small hooded reflex on top
(modelled, not aimed through). The G36C swaps it for a short rail handle with
a tube red dot, a fixed `optic` fitting on that variant. Each configuration
names its sight in `enemy-weapon-layout.ts` (`optic`: kind, height, lens
position, radius, eye depth), and `fitWeaponOptic` fits the same collimated
dot and coated glass as the Ultimax, or the SAR's picture-in-picture scope, at
that lens; the model supplies the housing. The MG4 keeps an aperture and a
hooded post.
`enemy-weapon-layout.ts` holds the sight height, eye depth, hand poses and
muzzle positions the viewmodel and models share. Review them at
`/scripts/fixtures/enemy-weapons.html` (`?view=sight` for the aimed picture,
`?view=ground` for drops, `?only=id,id&yaw=0.5` for close-ups);
`/scripts/fixtures/reflex-render.html?variant=g36-rifle` (any enemy-issue id)
shows the fitted sight against a world, PiP included;
`/scripts/fixtures/enemy-drops.html` runs a live Marina Bay expedition with the
autopilot for checking drops end to end.

## Prone heavy-weapon mount

Big Encik, the base CIS 50MG, requires grounded prone support for safe firing.
Press **Z** or tap **Prone** to deploy the mount; it locks movement while the
base weapon is in hand. Stand/crouch or switch weapons to reposition. Other
weapons allow slow prone crawling; prone disables sprinting and jumping.

Unsupported base shots still fire: **20 recoil damage standing, 10 crouched**.
Worn armor absorbs its normal share, consuming armor points; depleted armor
leaves the remaining damage to health. The weapon HUD warns before firing. Empty/cooldown/reload attempts cause
no damage. The multiplayer host enforces both self-damage and the movement lock.
Tuas Shift and Merlion Roar retain safe upright firing as arcade carryable
configurations; their weight, handling and movement penalties remain.
The CIS 50MG · Bukit Timah keeps the mount, and the FN MAG · Lepak Position is
the one GPMG that takes it on: the same rule, for the reach it buys.

## Carried weight

Spare ammunition is a physical magazine inventory, bounded by the worn rig:
ILBV has six positions, Enhanced LBS eight, Sentinel nine, Pathfinder ten,
Expedition and Encik’s 10-pack eleven, and Maid twelve. The issued rifle and
pistol start with four rifle magazines and two pistol magazines, plus the loaded
magazine in each gun. A single drum/belt main starts with three spare containers;
rig upgrades add positions. A second main divides the main's allocation rather
than adding an invisible reserve. Damage and reload durations are unchanged.

Compatibility follows seven gameplay groups: 5.56 rifle magazines (SAR, box-fed
XM8/G36 variants, Ultimax Kongsi); 5.56 drums (other Ultimax variants, XM8 Automatic
Rifle, MG36); MG4 5.56 belt boxes; P30 9 mm magazines; MP5 9 mm magazines; FN MAG 7.62 belt boxes;
CIS 50MG 12.7 belt boxes. Containers in a group are interchangeable and hold what
the gun loading them holds: a magazine from a 36-round SAR 21 gives an XM8 30 rounds.

Reloading discards rounds in the removed magazine, preserving a closed-bolt
weapon's chambered round. A full magazine cannot be reloaded, and a usable last
magazine cannot be ejected without a replacement. A seated, uncharged magazine
can still be readied without a spare. The hand takes compatible magazines from
the upper torso row first, then the lower row and side pouches. Each pouch stays
put; empty cloth folds flat against the vest and the retaining band settles
down, exposing the pouches below. Refilling restores their loaded shape. The
spare disappears at the grab stage,
not on pressing R. A grabbed magazine remains with its interrupted reload until
seated and cannot be counted, picked up or consumed twice.

The support hand now reaches the actual pouch visual, closes its fingers,
extracts a matching magazine vertically, carries it clear of the rig and aligns
it with the weapon's physical magazine well. A connected upper arm and forearm
follow the wrist; the gun parks to the right to clear the path. Body and weapon
camera projections are matched, including when leaving ADS. The carry visual
shares the pouch's geometry and materials until seating; the gun's own seated
magazine is hidden during that transfer. Reload duration, grab/seat timings,
ammunition rules and recorded sound onsets are unchanged.

`node scripts/fps-pouch-reload-smoke.mjs` captures reach, grip, extraction,
carry and insertion in the training world. Set `POUCH_RELOAD_FAMILY=0..7` and
`POUCH_RELOAD_RIG=rig-ilbv|rig-lbs|rig-sentinel` to exercise each platform and
pouch layout, using the same Vite/Chrome environment variables as the ammo smoke.

Calibre pickups provide whole containers for the matching held weapon (or a
matching carried weapon), capped by free pouches. Issued ammo pouches fill at most two
pouches. **Ammo Refill** costs 50 TK per use in Store → Utilities. Pack it, hold
F to select it, then tap F: its 1.8 s action fills the weapon in your hands
and every empty rig pouch with compatible magazines. Existing spares and donor
magazine capacities stay intact. It restores interrupted reloads to a ready gun;
cancelling before the effect or using it with full ammunition spends nothing.
Range stations refill missing starting positions without changing loaded
or held magazines. Found weapons bring only their loaded magazine; compatible
spares retain their size and position, while spares no longer usable by a carried
weapon leave with the replaced gun. District travel saves exact pouch positions,
capacities and interrupted reloads. Legacy round pools migrate once into bounded
whole magazines; respawn restores the starting inventory.

The HUD shows rounds in the inserted magazine, the chambered round separately,
and the number of compatible spare magazines. `pnpm test:fps:ammo` checks physical
pouch removal, separate rifle/drum stock, ammo kits, HUD and reset in a real browser
(Vite on 5175, isolated Chrome DevTools on 9228; overridable through the script's
environment variables).

Movement now combines **total carried load** and **the weapon in hand**.
`fps-encumbrance.ts` is the common calculation used by gameplay and the shop:

- Every slotted weapon counts once, including the active weapon, plus rig,
  inserts, loaded/reserve ammunition, and one of each packed utility. Owned but
  unequipped variants, spare armor and cosmetic skins add no weight.
- `weightKg` is fictional arcade carry tuning, not a real equipment specification.
  Complete variants can override platform mass; lighter patrol configurations
  reduce the burden even when another weapon is in hand.
- Carried mobility is `armorMobility / (1 + totalKg * 0.006)`, bounded to 35–100%.
  Existing rig/insert mobility values represent handling bulk in addition to mass.
- The active variant's mobility multiplies that carried factor, bounded to
  20–100% final movement. Walking, sprinting, crouching and aimed movement all
  use this same factor. Swapping to the pistol does not discard the stowed MGs.
- Jump velocity is `0.5 + 0.5 * movement`; displayed jump height squares that
  factor. Aim-in speed is `(0.35 + 0.65 * carried) * ergonomics / 70`, with a
  positive minimum. Both remain usable under extreme burdens. Vehicles are unaffected.
- Ergonomics is a 0–100 score on each weapon, separate from its mobility: how
  readily it comes onto its sights. 70 is a service rifle (about .2 s to aim);
  the pistol is 92, the Ultimax 60, the MG4 46, the FN MAG 36 (about .4 s) and
  the CIS 50MG 22. The factor is bounded to 20–130%. A variant takes its
  platform's score times the square root of platform weight over its own
  weight, so a build a fifth heavier loses about a tenth; a part may add or
  take points on top (`ergonomics` on its build part). Aim-out is not affected.
- Actual ammunition mass decreases when fired and increases when picked up.
  Each physical spare is weighed once, plus loaded and hand-held ammunition.
  Discarded rounds reduce carried weight; taking and seating a spare conserve it. Consuming supplies removes their mass exactly once,
  including after expedition equipment is re-resolved. Spent armor remains worn.

The shop compares full-load weight, carried mobility, in-hand mobility and
combined movement; its armor view also compares jump height and aim-in speed,
and its weapon view ergonomics and aim-in speed.
The FPS ammunition HUD reports live kilograms carried and final movement percent.
A premium rig's extra reserve ammo now has weight even without extra rig bulk.

## Breakpoint analysis

Damage alone does not tell you whether a purchase is felt: only crossing a
shots-to-kill threshold does. A tier that adds damage without removing a shot
reads as a spreadsheet entry, which is why `hitDamage` returns whole numbers.

`pnpm analyse:weapons` prints shots-to-kill and time-to-kill for every
purchasable variant across seven ranges, both health pools and both zones, and
says what each tier removes versus the tier below it on its own platform. Pass
`--json` for the raw rows. The analysis lives in `src/game/armory-balance.ts`
and resolves through the same catalog and `hitDamage` the engine fires through,
so it cannot drift from the game; the script only formats it.

By default it measures against the drill's two target pools. `--opponent <id>`
measures against a named one instead, `--list-opponents` shows them, and
`--plate <id> [--health N]` builds a hypothetical one wearing any catalog
insert. Armor is stepped through the engine's own `applyArmorDamage`, so
absorption and the moment the plates break are modelled rather than
approximated: against the Tank squad's 100 points at 65%, the issued rifle needs
seven hits where a bare drill target takes three. `--fine` samples every 5 m out
to 125 m for a smooth curve.

It reports two problems:

- **Dead buy** — removes no shot at any range. None currently exist, and
  `armory-balance.test.ts` fails if one appears.
- **Unfelt in the drill** — neither removes a shot nor meaningfully shortens
  time to kill between 12 and 30 m, so a player who never leaves the range
  cannot tell it apart from the tier below. None are in this state, and the test
  fails if one appears. Time to kill counts because it is what a player
  experiences; a faster cycle is felt even when the shot count is unchanged.

Run it after any damage, falloff or precision change.

### What outranks what

A gun has to be at least as good as every gun it outranks, and better
somewhere (`mustOutrank`, `outrankFailures`, asserted in
`armory-balance.test.ts`). On the same platform, gun A outranks gun B when A
unlocks at the same or a later level **and** sits in the same or a higher tier,
and is above B on at least one of the two. "At least as good" means never more
shots to kill and never a slower kill, to the body or the head, at any of the
seven ranges against either drill pool; "better somewhere" means a shot off the
count or a kill at least 5% faster at some range.

Where one gun has the later level and the other the higher tier, neither
outranks the other: a high tier at a low level is strong for its level, and a
lower tier further up can be its equal. The P30 shows it: Lights Out (Ultra,
level 8) and Bo Bo CANNOT (Elite, level 16) are near equals, while the Atas
Race Gun (Mythic, level 20) has to beat both. A sidegrade (`specialist`) trades one
strength for another inside its own tier, so it is not ranked against that
tier, but lower tiers below its level must lose to it everywhere, and higher
tiers from its level up must beat it at drill range (12–30 m). They are not
held to its specialty. Held to it at every range, as they first were, each
higher tier had to carry every sidegrade's strength at once: the SAR 21's
Night Owl took the semi-auto Sharpshooter's 66 damage held to 150 m at an
automatic rate, and Two Eyes Open, which had to beat that, reached 72 damage,
more per round and more reach than any GPMG. They are now 58 (the Own Time,
Own Target's barrel, threaded for the can) and 60 (full damage to 55 m), and
`armory-balance.test.ts` keeps the top rifle at or below the Lepak Position's
damage at every range.

The P30 had the same problem from two directions. The Kiasu Hunter, a scoped
sidegrade that was not marked as one, dropped the tougher drill target in two
58-damage hits, and the Chiong Ah fired 36 damage at 857 rounds a minute, more
output than the Garang rifle; the Atas Race Gun had to beat both, so it reached
60 damage. Now the Kiasu Hunter is an Ultra specialist at level 15 with 50
damage at .32 s and the longest reach on the sidearm; the Chiong Ah cycles at
.09 s (about 670 rounds a minute); and the Atas Race Gun is 50 damage at .13 s,
full damage to 30 m but falling to 50% by 70 m, short of the hunting barrel. The shop shelves by level with tier as the tiebreak
(`byUnlock`), so reading a platform left to right, each gun beats everything
before it that it outranks.

The weapon dossier carries the same reading as a chart: damage against range for
the previewed weapon and the one already equipped, drawn over bands showing how
many hits each damage level needs against a stock 100 hp target. The bands are
the point, because a tier is only felt where the curve crosses into a lower one.
Hovering moves a crosshair and puts the values in the legend rather than a
floating tooltip, so nothing ever covers the lines. Bands too thin to label
collapse into a single floor.

The two series use validated categorical steps for the panel's dark surface
(worst-pair CVD delta E 26.8, normal-vision 31.8, both clear of the floors), and
identity is carried by a legend and an end-of-line label as well as by hue. A
visually hidden table gives the same numbers to a screen reader.

## Armor and counter-fire

The rig slot supplies reserve capacity; the insert slot supplies armor points and absorption. Enhanced LBS adds two visible magazine positions at a 2% movement cost; Sentinel adds three without an extra rig handling penalty; the ammunition still adds carry weight. A bare ILBV-inspired carrying rig has zero armor points.

| Rig | Tier / level | Pouches | Empty weight | Handling cost | 1-hour rental |
| --- | --- | ---: | ---: | ---: | ---: |
| ILBV | Issued / 1 | 6 | 1.5 kg | None | Free |
| Enhanced LBS | Field / 2 | 8 | 1.8 kg | 2% | 100 CR |
| Sentinel | Elite / 4 | 9 | 1.5 kg | None | 18 TK |
| Pathfinder | Ultra / 10 | 10 | 1.4 kg | None | 26 TK |
| Expedition | Legendary / 22 | 11 | 1.3 kg | None | 36 TK |
| Encik’s 10-pack | Legendary / 30 | 11 + 24 reserve slots | 3.8 kg | Weight of the entire pack | 40 TK |
| Maid | Mythic / 36 | 12 + 48 companion reserve slots | 1.2 kg | Wait for the walking companion | 48 TK |

All carried weapons share the pouch budget. Intervention magazines can stack two
per pouch; other feeds occupy one. New pouches preserve the original front/rear
addresses in checkpoints, so upgrading does not move or refill existing magazines.
Shrinking to a smaller rig retains only magazines in its available positions.
Ammunition on the player weighs its full amount and rigs do not alter reload speed.

Encik’s 10-pack and Maid are alternative rig-slot setups. The 10-pack is a
Legendary level-30 endurance sidegrade to Expedition: 24 reserve slots in a
visible backpack, in addition to eleven ready pouches. Its empty pack and all
ammunition count toward encumbrance. Maid remains Mythic level 36, adding a
personal non-combat companion with 48 reserve slots to twelve ready pouches.
She walks at a fixed 2.4 m/s through the infantry collision/navigation system;
she cannot sprint or teleport to catch up. Her stock has no weight on the player.
The companion is currently rendered locally for her owner, not replicated as an
actor to other multiplayer clients.

Hold E away from other interaction prompts, or hold **Transfer** on touch,
to move a compatible container into an empty rig pouch. Each completed container
takes one second. Maid must be within 2.8 m, on the same level and reachable
without a wall between you. Release, firing, sprinting, reloading, switching
weapons, opening a menu or mounting a vehicle cancels the unfinished container;
completed transfers stay in the rig. R still reloads exclusively from the rig.
The HUD shows reserve slots, compatible containers, distance and transfer progress.
Transfers now reach for the source, grip the matching magazine/drum/belt box,
and guide it into the actual empty front, rear or side pouch. Field ammunition
pickups and station refills also populate the rig one container at a time visually,
with each pouch expanding as it is filled. Newly collected ammunition remains
immediately available: firing, aiming or reloading interrupts the packing display
without losing the collected stock. Deployment and district travel do not replay
pickup animations for magazines already in the rig.
A standard magazine uses one reserve slot, a drum two, a belt box three. All
carried feeds share one finite stock; common feeds are counted once. New stock is
issued on deployment/respawn, with a 4:1 main-to-sidearm container allocation
before slot costs. Supply stations top it up; Maid must be nearby to refill her
stock. Travel preserves stock. Weapon changes preserve compatible stock and leave
incompatible containers behind, freeing space for the new feed at resupply.
Ammo consumables fill ready pouches only. Transfers from Maid add weight; transfers from the 10-pack merely
move existing carried weight. District crossings preserve her remaining catch-up
time and she arrives at the fixed entry, not wherever the player has run to.
Old checkpoints with no carrier stock restore it empty until resupply. Rental
expiry removes the carrier with the rig.

| Insert | Tier / level | 1-hour rental | Armor | Absorption | Rating | Weight | Handling cost |
| --- | --- | ---: | ---: | ---: | --- | ---: | ---: |
| None | Issued / 1 | Free | 0 | 0% | — | 0 kg | None |
| Soft | Field / 1 | 40 CR | 35 | 45% | Rifle | 2 kg | 2% |
| Ceramic | Field / 2 | 90 CR | 75 | 65% | Rifle | 6 kg | 6% |
| Aegis | Elite / 4 | 16 TK | 100 | 72% | Rifle | 4 kg | 3% |
| Pineapple · Ong Lai | Field / 8 | 180 CR | 40 | 35% | Rifle | 1.5 kg | 1% |
| Steel · Lao Jiao | Field / 12 | 240 CR | 90 | 55% | GPMG | 10 kg | 10% |
| Aegis II · Strider | Ultra / 14 | 24 TK | 110 | 75% | Rifle | 3.5 kg | 2% |
| Composite · Tahan | Ultra / 22 | 26 TK | 110 | 72% | GPMG | 5 kg | 5% |
| Composite · Guardian | Legendary / 28 | 34 TK | 125 | 78% | GPMG | 4.5 kg | 4% |
| Durian · Mao Shan Wang | Legendary / 30 | 36 TK | 150 | 85% | GPMG | 6.5 kg | 7% |
| Heavy · Pillbox | Legendary / 34 | 42 TK | 150 | 80% | Heavy MG | 13 kg | 16% |

Handling costs are separate from the weight penalty on movement. Strider is the
lighter rifle upgrade; Guardian is the lighter GPMG upgrade. Durian retains the
highest absorption and scent drawback; Pillbox alone retains full absorption
against heavy rounds. Mythic inserts are reserved for a later balance pass.

In districts with a base premium loot chance of at least 30%, or exposed sectors
with positive tier bias, premium armor rolls yield 55% Aegis, 25% Strider,
15% Tahan and 5% Guardian. Other armor rolls and ordinary fallen-soldier kits
keep their existing pools. These percentages are conditional on a premium roll,
not overall drop probabilities. No additional random draw shifts seeded loot.

**Ratings** (`armor-inserts.ts`). Rounds come in four classes by calibre:
pistol (9–12 mm), rifle (5.56), GPMG (7.62) and heavy (12.7 and up). An insert
takes its full share of anything up to its rating and half as much for each
class past it (`OVERMATCH`), so a .50 meets rifle plates at a quarter of their
share and kills through the Aegis in one hit, and only the Pillbox retains its full absorption against it. A
hit that is not a round (a blast, gas, the gun's own recoil) meets the full
share. The four inserts from before ratings are all rifle-rated, so nothing
changes for them against rifles and pistols; against a GPMG or a .50 they hold
less than they did. That includes the vehicles' roof GPMG and chin HMG, and the
raid gunship. The tank bots wear GPMG-rated plates, so a GPMG meets them as
before. Ratings run wherever a calibre is known: the arena host (every round
carries its calibre), the drill's counter-fire (rifle) and the breakpoint
analysis (`shotsToKillOpponent` takes the weapon's calibre).

**Pineapple · Ong Lai** is the luckiest insert and one of the weakest: each
round has a one-in-five chance (`deflect`, at most 30%) of glancing off the
crown, taking nothing from the pool or the wearer. The host draws for it only
for a lucky insert, so every other fight keeps its random sequence. The radio
says "Ong lai!" when it happens, in the drill and in the arena. The breakpoint
analysis leaves the luck out, since a shot count cannot hold a chance.

**Durian · Mao Shan Wang** is the thickest insert there is and gives you away.
In the arena it sets `scent` on the wearer's actor, and opponents' minimaps,
which show no other opponent, draw a smell cloud where they stand. Bots see a
scented target from half again as far (`sightRangeAgainst`) and through smoke
(`smokeHides`); the drill's counter-fire targets do too.

The optional counter-fire drill uses surviving targets with line of sight within 65 game units. A 0.7-second warning locks an aim point; move at least 0.75 units, clear the attacking target or break line of sight to avoid the shot. A hit deals 18 incoming damage. Armor consumes `min(remaining armor, incoming × absorption)` and health receives the remainder. At zero health, the exercise ends without completion rewards. Pause freezes damage and warning timing. Reset restores health, plates and ammo; owned plates never need repurchasing.

Real-world naming reference: [CMPB's issued-equipment page](https://www.cmpb.gov.sg/life-in-ns/saf/items-issued/) describes the iLBV's modular load carrying and support for armor inserts. [MINDEF's enhanced-equipment factsheet](https://www.mindef.gov.sg/news-and-events/latest-releases/02dec20_fs/) describes the LBS carrying system. Geometry is an original simplified interpretation. All damage, armor, mobility and capacity values here are fictional game statistics, with no real protection-rating claim.

## Night vision, thermal and IFF

The **Vision** tab sells head-mounted devices, after the tiers of
S.T.A.L.K.E.R.'s suit night vision. One is worn at a time (`profile.vision`,
default `vision-none`); it uses the same active-play rental terms as other equipment and its weight counts with the
rig and inserts. **N** switches it on, **J** cycles a thermal core's palettes,
and on a touchscreen one eye button walks off → on → each palette → off and
carries the device's state as a badge. A device comes up from cold over its
warm-up, and stays on across an expedition gateway.

Switching is animated (`VisionState.mount` and `fading`). The device's body
swings down from the top of the view in 0.28 s (`VISION_MOUNT_SECONDS`), the
naked-eye world showing round it, and only powers once it is in front of the
eyes, so neither the tube's gain nor the thermal material swap touches the world
before then. A tube lights from the middle out and overshoots before its
brightness control reins it in; a thermal core shows a flat field with boot
noise, scans its first picture in from the top and clicks its shutter. Switched
off, a tube's phosphor glows on with its last picture, brightest parts longest,
closing towards the middle (`shutdown`: 0.9 s on a first-generation tube, 0.35 s
on white phosphor), and a thermal display folds to a line, then a point; then
the device swings back up. Switching off before it lit just swings it up. With
reduced motion the swing and the dying are skipped. The canvas records
`data-vision-motion` as mount:fading.

| Device | Tier | Gain on the deepest shadows at night | Screen inside the image | Grain | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| NV-1 · Blur Like Sotong | Field, LV 2, 850 CR | 11× | 17% | 42% | Soft, barrel-distorted, noticeable halos, 1.4 s warm-up |
| NV-2+ · Jaga Malam | Field, LV 4, 1,900 CR | 17× | 23% | 32% | Smaller halos, 0.8 s |
| NV-3 · Confirm Plus Chop | Elite, LV 6, 280 TK | 30× | 40% | 13% | White phosphor, sharp, 0.35 s |
| TI-1 · Cheap and Good | Field, LV 5, 2,600 CR | — | 68% | 30% | 160 lines, white-hot only, freezes 0.4 s every 26 s to recalibrate |
| TI-2 · Kiasu Fusion | Elite, LV 8, 420 TK | — | 92% | 10% | 360 lines, edge enhancement, white-hot / black-hot / ironbow |
| IFF-1 · Kawan or Lawan | Field, LV 5, 2,200 CR | — | 100% | — | Clear visor, no light gain; boxes people in sight within 80 m |
| NV-3X · Confirm Kawan | Ultra, LV 10, 520 TK | 30× | 40% | 13% | The NV-3 tube plus the IFF reader, 120 m, boxes inside the circle; J for IFF only; 0.45 s |

A tube amplifies light, so most of its gain (gain^0.7, `tubeGain`) is real
light: while it is lit the world is drawn that much brighter, before tone
mapping crushes the shadows, and the uncovered eye's part of the screen is taken back
down through the same ACES curve (the district sky dome and a plain sky colour
are raised to match, so haze and sky still meet). The rest is a logarithmic
response over the picture, whose slope at black is the remaining gain, so the
darkest shadows come up most and a lamp stays the brightest thing in view.
Effects drawn without tone mapping (beacons, glows) read a little dimmer to the
uncovered eye while a tube is lit.

The brightness control follows the light steeply (darkness^6), so at dawn and
dusk a tube is held back to a bright but readable picture and opens fully only
once night has fallen. No tube is for daylight: past the end of the control's
range it cannot close the gain below about 45% of its rating, so from
mid-morning to mid-afternoon (`visionOverload`, none through dawn, dusk and
night) the picture is driven past full brightness:
a saturated green on Gen 1 and 2, white on white phosphor, halos everywhere.
Bright-source protection then switches the tube off (`cutoff`: 1.6 s, 2.1 s and
2.6 s of full daylight once lit), its picture dying on the phosphor; the HUD says
TOO BRIGHT while it builds and AUTO-OFF · TOO BRIGHT afterwards. The glare drains
at half the rate it filled, so switching straight back on trips sooner. The
NV-3X's IFF-only view (J) has no tube up and works by day, as do thermal and IFF.

Gen 1 should reveal nearby obstacles and people in shade well enough to justify
wearing it. It keeps the smallest view, softer optics, more grain and bloom, and
a slower startup than Gen 2. NVG grain follows the available image signal so
noise cannot wash out faint detail; occasional bright scintillation remains.

Powered, lowered NVGs also change the response of visible aiming lights. Laser
spots stand out more at the same hit point and angular size, with tube colour
and tier-dependent halo supplied by the intensifier. Red-dot, holographic and
canted sights automatically use an NV illumination profile: a readable core or
ring with less broad optical scatter. This is a simplified intensifier response,
not a separate IR-laser mode. Raising or switching off the NVGs restores the
normal sight illumination; thermal does not enable this profile. Magnified
scopes retain their existing etching and target image.


A tube is a worse *instrument* at a lower tier, not a different filter: less
gain, so the dark stays dark; more grain, worst when the gain is up; a narrower
image circle; and halos that hide what stands under a lamp. The two green monoculars use circles with diameters of 62% and 72%
of the shorter screen side. Both sit slightly right of centre with the unaided scene visible on both
sides and a narrow contact shadow at the lip. The white-phosphor pair fuses two strongly overlapping
89% circles around a single landscape image. Outside the binocular housing, the
unaided scene remains visible at 30% of its usual display brightness. The recessed glass sits inside a shaded eyecup with an offset front lip.
Its upper mounting arm continues out of view at the brow. During a turn the far
aperture trails slightly and a soft crescent shades the trailing edge. Both binocular
apertures move together. Reduced motion keeps the assembly steady. The foreground equipment softens inside the tube
while the landscape stays in focus. Thermal retains its longer-side diameters
of 76% and 98%. The table's
screen shares use a 16:9 viewport. A tube's automatic brightness control holds
the gain near 1 by day and opens it as the hour's light
goes (`visionGain`), further in a blackout, so a tube at noon is a washed-out
green picture rather than a blinding one.

Thermal sees heat. While it is on, every opaque mesh draws with an unlit
temperature shader: character rigs (`impactSurface: 'flesh'`) are hot, vehicles
and the raid truck (`userData.heat = 'engine'`) warm, the range's targets heated
(`'target'`), a figure's rifle cut out (`'none'`). Dark and sun-facing surfaces
are a little warmer, green ones, bare metal and water cooler, lamps hot, the sky
cold, and distance fades everything towards the air. Glass on a hot object goes
opaque as it does in long-wave infrared. Effects keep their own look, so a
muzzle flash is the hottest thing on screen, and a thermal core sees through
most of a smoke or gas cloud (`cloudOpacity`). Because the swap is on the meshes,
the PiP scope and optic reflections show the same picture. Ambient occlusion is
off while thermal is on.

IFF (identification friend or foe) devices box whoever the reader can see:
red for hostile, green for friendly, white for neutral (`fps-iff.ts`). Sides
follow the minimap's rule (`hostile` in arena-factions): in an arena or
expedition, enemies are red, your squad green, and proxies not after you
white; an expedition's townsfolk are white; the range's targets red. The
reader needs line of sight (`visiblePilotContacts`, checked every 0.2 s, the
boxes following the bodies every frame), so walls, vehicles and grenade smoke
hide people from it as from the eye. The box comes from a figure's joints, so it
follows a crouch, prone or a fall, and leaves out the name tag over its head. A
far figure's box is never smaller than about 2% of the screen height. The IFF-1
is clear glass, so it changes nothing else about the picture; on the NV-3X the
boxes are drawn after the phosphor and clipped to its image circle. **J** on
the NV-3X switches between tube + IFF and IFF only (`visionViews`, `iffOnly`):
the tube's picture and gain crossfade away to the naked eye over its shutdown
(0.35 s) and come back over its warm-up (0.45 s), the reader staying up
throughout, and the boxes then fill the screen as on the IFF-1. NV aiming
response is off in IFF only. N keeps the chosen mode; the touch button walks
off → tube + IFF → IFF only → off.

Through a magnified scope the reader is linked to the sight, on both devices.
Each box is also drawn in the scope's picture where the magnified body is:
projected through the camera the lens's picture is drawn with
(`createScopeRenderer().camera`), carried onto the lens on screen (following a
rolled lens) and clipped to its picture, while the unmagnified boxes keep off
the lens. Both cross over with the raise, as the scope picture comes up. A bar
under the reticle takes the colour of the nearest boxed body the reticle is
on, since at high power one person can fill the lens. Range and line of sight
stay the reader's own, so a scope does not identify anyone further away.
`data-iff` marks a scope's boxes `side:id:zoom` and ends with `|aim:side`. The boxes
come up once the device is lowered and warm, with a two-tone chirp; the canvas
records `data-iff` as side:id for each box shown.

So the reader has something to tell apart at a practice range, every district's
range has people who are not targets (`range-figures.ts`): two of your section
standing just behind and beside the firing point, facing downrange, and three
members of the public about 7 m behind the line, watching. They are green and
white to the reader, against the red targets. They stand where there is room
(each has fallback spots, and one with nowhere to stand is left out), glance at
a shooter who comes within 7 m, block movement, and are ignored by the drill.

Clear direct moonlight supports unaided navigation, while sheltered detail
remains difficult without NVG or a weapon light. Geometry controls sky/moon
visibility instead of dimming every location alike; see [night visibility](NIGHT-VISIBILITY.md).

Code: `vision-devices.ts` (specs, state, gain), `fps-vision.ts` (the thermal
material swap and both post passes, which read the finished canvas back),
`fps-iff.ts` (friend-or-foe boxes), `FpsVisionChip.tsx` (desktop HUD chip), `visionModel` in `armory-visuals.ts`
(shop preview). Tests in `vision-devices.test.ts`; `pnpm test:fps:lens` watches
both kinds switch in a browser. `node scripts/fps-night-vision-smoke.mjs` checks
eyepiece geometry at five viewport sizes, peripheral refraction, foreground focus,
phosphor highlights and monocular afterglow. It also
captures city views for all three tubes and both thermal cores using
`scripts/fixtures/vision-render.html`. Gameplay values are
fictional and the device names are game names, not real products.

## Announcements and mouse capture

Only target eliminations advance the chain. Eliminations within three seconds of the previous elimination produce Double Kill, Triple Kill, Multi Kill, Ultra Kill, Monster Kill, Unstoppable and Rampage. A longer gap restarts the chain. Pause freezes gameplay time; reset starts a new chain. Each callout shows a banner and synthesized stinger. An installed local English speech voice is used when the browser exposes one; otherwise the banner and stinger remain. The range sound toggle mutes both.

Desktop Enter/Resume requests browser pointer lock directly from the user click. Gameplay begins on successful capture, and cannot silently fall back to an unconstrained cursor. Escape releases the pointer and pauses. Browser/OS focus loss also pauses. Capture denial leaves the ready/paused screen and a retry message. Touch devices use drag-look and touch controls.

## Implementation and validation

- `src/game/armory-catalog.ts`: item definitions, prices, level requirements and modifiers.
- `src/game/armory-state.ts`, `use-armory.ts`: pure purchase/equip/reward rules, validated persistence, immediate state references to prevent repeated clicks charging twice.
- `src/game/progression.ts`: XP thresholds, level pricing and timed elimination chains.
- `src/game/rank-insignia.ts`: the rank sets and their bands; `RankBadge.tsx` draws them.
- `src/game/encik-registers.ts`: what the Encik says, and how it changes with your rank.
- `src/game/festive-patterns.ts`: the Christmas, Lunar New Year, Hari Raya, National Day, Deepavali and Halloween skins' and the Christmas wraps' prints. An item with a `pattern` wears that print in its palette's
  colours; a `palette` alone is digital camouflage. A print is laid on at its true size (`printedGeometry`), since the models' own
  mapping stretches a square over each face. They are looks only and are on sale all year.
- `src/game/muzzle-particles.ts`: what every shot throws out of the muzzle: tongues of flame that billow and burn away, sparks, a
  breath of smoke, and a festive skin's own small shapes (drawn in `festive-flash.ts`; there is room for 32, `PICTURES`). They move in the world and are drawn with the
  gun in one call. Colours are the style's `flare`; a muzzle device scales how much there is. Aimed, there is less of it and it is thinner.
- What a skin may change about a shot is all optional (`FESTIVE_SHOTS` in `fps-effect-styles`): the flash's colours and `flare.shape`, the
  tracer's `colour` and `stripe` (what tints the flash and vapour behind a round, `bullet-streaks.ts`; a skin without one can be given a trail in
  `SKIN_TRAILS` there), the spent case (`brass.shape`: candy stick, present, bulb, gold ingot, mandarin, firecracker, ketupat, slice of kueh lapis, reel of gold thread, oil lamp, rocket, chip of tile, orchid bud, clothes peg, bit of murukku, marigold bud, pair of bangles, clay lamp, sweet, finger bone, toy spider or frangipani flower, from `festive-casings.ts`), and the `rounds`
  seen in a clear magazine. What it does not name stays the weapon's. Other
  players see the skin, the flash and its shapes, but not the spent cases or the magazine rounds. Each festive skin also adds a sound to the shot,
  which others hear close by (`festive-shot-audio.ts`; docs/SOUND-EFFECTS.md, "Festive gun skins").
- Grenade skins (`grenadeSkin`, worn as `profile.grenadeSkin`) are one item for each festival, and dress the frag, smoke and stun together: 600 credits,
  level 3, rented like the gun skins. Looks only. How they are built and how they reach other players is in `docs/GRENADES.md`, "Festival skins".
- `src/game/figure-guns.ts`: the guns other people are seen holding. Each is the first-person model, dressed in its skin, then reduced to one mesh
  of a few thousand triangles, with a lighter one for further off. Everyone with the same gun and skin shares it, so a figure costs no more draws
  than with the plain gun. Making one takes tens of milliseconds, so it is done in short steps: behind the loading screen for whoever is
  there at the start, and one step a frame for a gun that turns up later, whose holder keeps the last gun until it is ready. `weapon-hands.ts`
  says where the hands go, for these and for the player's own. An actor's skin travels in the arena snapshot (`ArenaActor.skin`).
- `src/game/armory-visuals.ts`: shared procedural skins, accents, markers and rig/insert models. Preview resources are disposed on selection changes.
- `src/game/weapon-hardware.ts`, `weapon-fittings.ts`: what a variant's parts put on the model, and the geometry that puts it there. Both the shop preview and the viewmodel dress through `dressWeapon`, so they agree.
- `src/components/ArmoryShop.tsx`, `ArmoryPreview.tsx`: catalog, comparisons, preview and saved loadout.
- `fps-engine.ts`, `FpsGame.tsx`: snapshot the equipped loadout on entry. XP updates do not recreate the engine. Target health, ammo, handling, armor damage, rewards and callouts use that snapshot. Enter the Armory to change equipment for the next exercise.

75 unit tests cover purchase idempotency, level gates, validation, inventory, fixed configurations, legacy attachment removal, variant ammo/reload timing, health breakpoints, armor exhaustion, rewards, level boundaries and chain timing, alongside existing world/physics checks. Local Chrome checks cover buying/equipping, preview and skin rendering, persistence, narrow layout, armor damage/defeat/reset, XP/level-up, full drill completion, callouts, mouse confinement, denied capture, Escape/pause, renderer cleanup, no uncaught browser errors and zero map requests. The production build passes with pnpm 11.22.0; the existing Three.js chunk warning remains.

This is a local single-player economy, not an authoritative multiplayer inventory or real-money payment system. Actual mobile-device performance and voice availability vary by browser. No packages or release-age exemptions were added.

## Vehicles in the FPS session

Utility 01 is a driveable 4×4 at the starting promenade. Falcon 01 is a flyable helicopter on a nearby marked pad. Press **E** within interaction distance to enter. Vehicles use a chase camera with mouse free look; the same pointer lock and pause rules remain active. Dismount restores the weapon and preserves ammunition, targets, XP and the equipped loadout.

- **Car:** W/S accelerates or reverses, A/D steers, Space brakes. Maximum forward speed is 72 game km/h. The wheel takes a moment to wind on and centre, the car turns tightly at a crawl and wider at speed, and it keeps its momentum through a corner, so a hard turn runs a little wide and costs speed. Pulling S while rolling forward is the foot brake; lifting off lets it roll on. The body leans out of corners and dips under braking. Collision uses the rotating vehicle footprint with small movement steps. Brake below 2 game m/s to dismount.
- **Helicopter:** W/S cruises, A/D yaws, Space climbs, C/Ctrl descends, Shift boosts. It swings its nose quickly in the hover and makes a wider banked turn at speed, with the flight path trailing the nose; the nose drops to gather speed and the airframe rolls into the turn. Releasing lift stabilizes hover. Land on clear ground and slow down before dismounting. Altitude is capped at 120 game meters. Flight uses simplified obstacle volumes and a body clearance radius; roof interiors, rotor strikes and crash damage are not simulated. Water supports overflight but cannot be used as a landing zone.
- **Wraps:** Motor pool olive, Jungle patrol, Desert convoy, Arctic expedition, Black gold, Candy cane convoy and Santa’s sleigh. Unlock once, then equip separately on the car and helicopter. They are cosmetic and use the same XP/level/purchase rules as other shop items.
- **Scope:** vehicles are transport inside the existing target exercise. There is no vehicle combat, fuel system, passenger networking or full flight simulator. Character damage in counter-fire continues to use the player's position rather than the chase camera.

`vehicle-rules.ts` owns movement, clearance and safe exit rules. `vehicle-models.ts` supplies original reusable models and wraps. `fps-vehicles.ts` owns the vehicle instances, pad, labels and transitions. `pnpm test:vehicles` covers shop wraps and the full car/helicopter entry, movement, pause, landing and dismount loop in isolated local Chrome.

## Immersive fullscreen

The Fullscreen toolbar button and F shortcut expand the existing FPS/vehicle session. Desktop play fills the display with the game and HUD; the toolbar returns when paused. Escape releases the captured mouse and pauses, and native browser fullscreen exits according to the browser's Escape behavior. The pause screen includes an explicit Exit fullscreen control. Unsupported/denied native requests fall back to a viewport-filling view with an explanatory notice. Exiting restores page scrolling. Touch controls remain available in immersive view.

`use-fps-fullscreen.ts` owns native/fallback state and cleanup. `pnpm test:fullscreen` verifies native entry, FPS/car play, F toggling, Escape capture release, session continuity, denial fallback, scroll restoration and renderer cleanup. These browser checks passed locally. The combined checkout rebased onto `2f27af2` passes all 75 tests and the production build.

## Planned work

A rate switch for the FN MAG's regulator, and the CIS 50MG's dual feed (ball
and armour-piercing belts, switched in play), are designed but not built; see
[role variants](#role-variants).

Behavioral weapon traits, ballistics, penetration, consumables and the economy
sink are planned but not implemented. See [the armory roadmap](ARMORY-ROADMAP.md)
for the phases, their dependencies and the design decisions already taken.


### Grenades

Tap **G** to ready the selected grenade or hold **G** to choose one. Hold fire to cook, then release to throw. The middle mouse button takes out the selected grenade and throws it in one press. The host confirms the throw and starts that grenade’s recharge. [Grenade effects](GRENADES.md)

## Practice range equipment

The equipment box provides practice utilities and ammunition. Practice utilities recharge during the exercise. The first field pickup of a utility unlocks it through respawns and district travel for the current expedition. Picking up a carried utility returns one charge of it. A duplicate stays on the ground while that utility is full. Neither changes the player’s rental balance. [Range drills and resupply](RANGE-DRILLS.md)

## Proxy faction art candidates

Freedom Force and Collective Corps have eight [weapon designs](PROXY-WEAPONS.md),
reviewable at `/faction-designs?study=weapons`. They are playable as
[proxy cargo](PROXY-OPERATIONS.md) and on the training range wall, each as its
own weapon family, but are never sold or saved. Existing elite Black Kite weapons
remain separate.


### Intervention variable scope

The Mythic Foreign Intervention has 3×, 6×, 9× and 12× optical zoom, starting at
6×. Scroll while aiming or press `[` / `]` to change one setting; the scope
readout has −/+ buttons for touch. It remembers the setting across weapon
switches during the session. The picture transitions smoothly, and aiming
sensitivity scales down at higher power. Other weapons keep their fixed optics.
The mil-dot pattern is the same game-scaled visual adaptation described above;
zoom does not change ballistics, damage or calibrate the marks for ranging.
