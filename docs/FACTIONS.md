# Factions

Every soldier fights for a faction registered in `src/game/arena-factions.ts`
(`registerArenaFaction`). A faction carries the uniform (palette, printed
camouflage, equipment silhouette, sewn badges), its role accents, and a `side`.
The two local factions use fixed sides. Independent proxy cells use explicit encounter targets instead.

| | Armed forces (`armed-forces`) | Black Kite mercenaries (`mercenaries`) |
|---|---|---|
| Who | Every player, the friendly squads, and the crews of friendly fire support | Enemy squads, and the crews of events aimed at players |
| Side | forces | opposition |
| Uniform | Jungle-green pixel camouflage (`digital`) on shirt, trousers and helmet cover | Deep navy, soft `blotch` camouflage on the shirt over plain trousers, near-black plate carriers |
| Faction silhouette | Open webbing, a long pale bedroll across the top of the back and pale canvas gaiters at the shin | Faceted shoulder guards, a raised collar and lower-face wrap at every rank, and a pale box kite on a short mast behind the left shoulder, level with the head |
| Identification | Paired pale horizontal bars on chest, back and both shoulders | A single large pale kite on chest, back and both shoulders |
| Headwear | Rounded, brimmed, camouflaged helmet; boonie for marksmen | Flat-crowned cap and wraparound shades on patrol; a taller slab-sided helmet with a ridge front to back for heavies and veterans; boonies for marksmen |
| Badges | Red-over-white flag (left), gold bar (right), name tape (chest) | Orange kite on black (left, chest), orange chevron (right) |
| On the soldier models ([character models](CHARACTER-MODELS.md)) | A round, brimmed, camouflage-covered combat helmet; boonie for marksmen | Naval special-operations kit: a high-cut helmet with side rails and a night-vision mount for heavies and veterans, a comms headset under every helmet, cap and boonie, knee pads, and a slim plate carrier |
| Band accent | Leaf green; lime mortar crew, yellow overwatch | Amber, red (tank), lavender (sniper), orange (mortar crew), yellow (overwatch) |

In [War games](MATCHES-MENUS.md) both sides are the Armed Forces, and a ribbon
and armbands in the team's colour (`CharacterLook.team`, `EXERCISE_COLORS`) tell
them apart. Enemies there share a faction, so ask `hostile` or `alongside`,
never whether two factions are equal. Soldiers in those team matches draw a version
of their weapon by rank (`FORCES_ARMAMENT`), as contractors do everywhere;
elsewhere they carry the plain one.

There is no separate militia. The crew roles (`mortar-crew`, `overwatch`)
belong to whichever side owns the event: the side opposing the soldier
nearest the event's target. So a mortar on a player is a mercenary crew, and
a mortar on a mercenary patrol is armed-forces fire support, named FRIENDLY in
the comms log and skipped by the AI pilot.

Black Kite is fictional. The forces' badges are generic, not any real unit's
insignia, and the camouflage is only in the spirit of a pixelated temperate
pattern. The About copy's disclaimer of any Singapore Armed Forces affiliation
still applies.

## Proxy factions

Freedom Force and Collective Corps are independent, event-only expedition cells.
They have no permanent ally/enemy mapping to the Armed Forces or Black Kite.
The [prototype operation](PROXY-OPERATIONS.md) gives each cell explicit targets:
its rival recovery cell, a player who interfered, and nearby friendly defenders.
The targets expire with the finite encounter. Personal favor tracks each proxy
independently across district travel during this expedition. There is no
faction-wide diplomatic escalation or ambient proxy army.

The [design gallery](PROXY-FACTIONS.md) supplies their uniforms and four specialist
silhouettes. On the [soldier models](CHARACTER-MODELS.md) both are black-ops cells with no face showing:
Freedom Force in a charcoal balaclava, smoked goggles, a comms headset and a high-cut helmet with folded twin
night-vision tubes; the Collective behind a balaclava, a continuous dark visor and a jaw guard under their
round helmet. Their panels, shoulder shells, hip plates and role kit are carried onto the models. The first slice adapts existing combat AI; shield/sensor mechanics and
proxy weapon art remain future integrations.

## Rules

- `ArenaActor.faction` is set by the host: players get `armed-forces`, squad
  bots their squad faction, and event crews their event's faction. Snapshots
  with an unregistered faction are rejected. `arenaFaction` dresses an actor by
  that field, falling back to its role's faction for figures without one.
- `hostile(a, b)`: proxy involvement first checks explicit, symmetric actor targets. Otherwise the two sides fight each other and never their own, and an
  event crew still spares its crew-mates. Players stay hostile to
  other players, so LAN matches remain a free-for-all between humans, with
  bots against every human.
- A bot only picks hostile targets. A player can deliberately shoot or blast a neutral proxy; a landed hit provokes that cell against the attacker. A round that strikes someone on the
  shooter's own side stops there and does no damage. Artillery and vehicle
  wrecks hurt everyone, whatever their side.
- Faction equipment and large identification shapes persist through every role
  and rank, including recruits, veterans, elites, event crews and remote players.
  The paired bars and single kite use the same pale-on-dark colours: shape,
  placement and kit distinguish the sides without reading a coloured label.
- Roles add equipment within each faction: gunners have wider shoulder guards
  and two hip ammunition boxes; marksmen have a split shoulder drape, boonie
  and scoped rifle; mortar crews carry two tall capped shell tubes. Riflemen
  keep compact kit. Role colour remains on the helmet band and health bar.

## Friendly squads

Wherever a district has heat (every expedition district), the forces field
small squads of their own: one to six soldiers (`FACTION_SCALE['armed-forces']`),
against three to fourteen contractors, so the player still does most of the
fighting. Every district's forces band rests high enough for one or two
soldiers, below the contractors' floor, and rises as the player fights. They arrive by the same trucks and helicopters, named
`Pte`/`Cpl`/`Sgt` and a surname. Riflemen and marksmen carry the issued
rifle, support gunners the Ultimax, and none of them drops a weapon. They
fight contractors, never the player: their rounds stop on players without
harm, the player's rounds do the same to them, and the AI pilot skips figures
in friendly uniform.

## Heat

`src/game/faction-heat.ts` keeps one heat value, 0–1, per squad faction
(armed forces and mercenaries) per sector, plus one for the district as a
whole (''). A crew's losses count toward its side like anyone else's. This is separate from the arena's activity grid (`heat` in
arena-rules), which only tells the combat director where fighting has been.

- **Bands.** Each sector may give each faction a band `{ min, max, curve }`.
  A sub-sector without one uses its `parent`'s, and a top-level sector uses
  the district default for its risk (`DISTRICT_HEAT`). A stronghold rests high
  in a high band, a backwater low, and contested ground runs high for both.
- **Losses.** A casualty raises its own side's heat by `HEAT_TUNING.casualty`
  in the most specific sector at the spot, and half of that (`spill`) in each
  sector above it, up to the district. The last stretch of a band climbs at
  under half pace, so only a sustained fight pins a side at its ceiling.
- **Contact.** A hit that does not kill adds `contact` (0.1) of a casualty at
  100 damage, so a running firefight builds heat before anyone falls.
- **Who is fighting.** A fight with a player at either end counts in full.
  Bots fighting bots alone count for `skirmish` (0.25), so the war between
  the squads goes on around the player without escalating by itself.
- **Leak.** Each rise passes `leak` × the rise × the other side's remaining
  room in its band across to the other side. What leaks in never leaks back,
  and the leak fades as the other side nears its ceiling, so the two cannot
  feed each other without limit.
- **Hold and decay.** A casualty holds its side's heat in that sector for
  `hold` (30 s); a smaller rise holds it for its share of that, so stray
  rounds cannot keep a sector hot. After that, heat drains toward the band's
  floor at `decay` per second: half that near the floor, twice it at the
  ceiling. A fight's peak falls away within a minute or two and the district
  is back at rest three or four minutes after it ends.
- **Curves** turn heat into strength. `linear` is proportional; `slow-burn`
  stays quiet and then escalates; `hair-trigger` answers the first trouble
  hard and levels off; `tiers` steps in thirds, wanted-level style.

Strength across the district sets each side's headcount and its top-up
interval between the ranges in `FACTION_SCALE`. It is the mean over the
top-level sectors by `botWeight`, pulled halfway to the hottest sector, so
one fight in a big district still moves the whole of it. The top-up interval
is read whenever a ride is checked, so heating up mid-wait sends one sooner.
Rides head for the sector whose wanted share most exceeds the troops already
there, and the troops make that sector home: they patrol it and only answer
contacts within `HOME_LEASH` (90 m), stretched up to twice that by their
side's surge there.

A side's **surge** is how far it has climbed through its band, 0 at the floor
and 1 at the ceiling, taken across the district the same way. Besides the
leash, it sets the combat director's tempo (see
[combat events](COMBAT-EVENTS.md)): contractors at their ceiling roughly
double how often strikes come, and the forces' own surge adds a little more.
The HUD's radio speaks as the hottest sector crosses each step in
`HEAT_CALLS` (Intel for Black Kite, HQ for the forces), and says when a side
that had stepped up twice has stood down. Arriving in a district only takes
a reading. Kit follows heat too. Armour on each
spawn scales from 0.75× to 1.25× the role's with the home sector's strength,
and hotter sides recruit more support gunners and marksmen.

HarbourFront is tuned by hand as the pilot. The quay is held by the forces,
the Cruise Centre is contested, and Keppel wharf is a Black Kite stronghold
on a slow burn. Every other sector uses its district's defaults.

## How the uniform is drawn

The rig is a vertex-coloured, merged mesh per bone, so patterns are not
textures. `printCamo` (character-rig.ts) patches the figure's
`MeshStandardMaterial` in `onBeforeCompile`. Every part carries a `fabric`
attribute (1 on uniform cloth, 0 on skin, kit and badges), and the fragment
shader recolours fabric from the bone-local position:

- `digital`: square cells, `floor(p)`, hashed and blended with a hash of the
  3×3×3 block they fall in, so pixels cluster into blobs.
- `blotch`: two octaves of smooth value noise, thresholded into patches.

Because the pattern is computed per fragment in bone space, it stays crisp at
the rig's low mesh density and moves with each limb. Colours are uniforms per
material, while `customProgramCacheKey` shares one compiled program per style
across every figure.

Badges are flat boxes sewn onto the outside of each upper arm and the left
breast; on a model figure they are laid over its own cloth instead and bend with
it (`docs/CHARACTER-MODELS.md`). Large faction markings also sit high on the chest and on the outermost
backpack or rear plate. Sleeve rank badges sit below the faction markings.
Faction and role equipment are merged into the existing bone meshes, adding
no mesh draw calls. The arm IK keeps each upper arm's local +x on the elbow
hinge, which points across the body, so the outside of either arm is local
`-side·x`.

The badge and camouflage colours are validated `#rrggbb` at registration, like
the rest of the palette. Review: `scripts/fixtures/faction-uniforms.html` (`?zoom=.3&focus=1.3&yaw=1.15&cols=3`
frames the shoulders).

The kite, the bedroll and every hat are kept inside the spheres a shot is tested
against (`actorRayDistance` in arena-rules.ts), so nothing that can be seen above
cover is something a round passes through; `character-shapes.test.ts` checks it.

What survives distance and darkness, from captures in Tampines with no name
tags or health bars: at 7 m every cue reads by day, at night and in a monsoon.
At 18 m by day the uniforms' tone separates the sides and the kite and gaiters
still show. At night beyond about 18 m the armed forces and Black Kite are both
dark figures and only the pale pieces (gaiters low, kite high) tell them apart;
at 45 m at night they do not reliably. The health bar and name tag are unchanged.

Line-ups: `scripts/fixtures/character-lineup.html` (`?set=factions|squad|faces`,
`&filter=gray|deutan|protan|tritan`, `&light=night|rain`, `&yaw=3.14`,
`&distance=16`) and `scripts/fixtures/character-district.html`, which stands the
four factions at 7, 18 and 45 m in a real district under the game's own sky
(`?region=tampines&time=night&weather=monsoon&filter=deutan`).

Colour-independent review: `scripts/fixtures/faction-readability.html` shows
the same four jobs in both factions. Use `?gray=1&labels=0` to hide names and
remove colour, `&yaw=3.14` for the rear, `&rank=1` or `3` for rank extremes,
and `&distance=12` for a smaller on-screen target. `?pose=run|crouch|prone`
reviews combat poses. `node scripts/faction-readability-smoke.mjs` captures
ten views with Vite on 5183 and isolated Chrome CDP on 9237 (origins can be
overridden with `FACTION_APP_ORIGIN` / `FACTION_CHROME_ORIGIN`).
