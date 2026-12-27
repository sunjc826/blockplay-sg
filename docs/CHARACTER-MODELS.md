# Character models

Arena soldiers of all four sides — the armed forces, Black Kite and the two proxy cells — are drawn from
MakeHuman models instead of the rig's built box figure, on everything but reduced effects. Everyone else —
district NPCs, range figures, the first-person body — keeps the built figure for now.

## What a figure is

`public/models/people/<id>.glb`, built by `scripts/characters` (see its README): a MakeHuman
man (CC0 body, skin, eyes, brows, lashes, hair, shirt and trousers, boots) wearing a patrol cap or
fishing hat (Mindfront's, CC BY, credited in the terms dialog) or a combat helmet modelled in Blender for
the game (the forces' round covered helmet, Black Kite's high-cut one). Black Kite and the named bots wear
Mindfront's tactical vest, a plate carrier; the armed forces a lighter load-bearing vest modelled for the
game: front and back panels on shoulder straps, open under the arms, three magazine pouches, a utility
pouch and a hydration pack, with the shirt pressed flat beneath it. The proxy cells are black ops with
their faces covered: a balaclava made from the model's own head and neck (the skin under it taken out of the
body), Freedom Force's smoked goggles, headset and high-cut helmet with folded twin night-vision tubes, and the
Collective's continuous visor and jaw guard under a round helmet. About 22,000 triangles
and 1 MB each, meshopt-compressed, WebP textures. Before export the skeleton is bent onto the
rig's rest joints (`CHARACTER_DIMENSIONS`): arms hanging, every bone's head on its joint.

`FIGURE_MODELS` lists each faction's models by headwear — helmets for both sides, boonies for both
(marksmen), patrol caps for Black Kite's patrols — and `figureModelFor` picks one per soldier by the
same seed as the rest of its look, so a soldier keeps one face. A headwear without models falls back to
the helmets. The arena loads the armed forces' and Black Kite's models as it starts; the proxy cells' load
the first time one turns up.

The twelve named bots each have a model of their own (`named-<name>`, `NAMED_FIGURES`), worn on either
side and loaded the first time one turns up: built to their `BOT_STYLES` with MakeHuman's own build,
hair and complexion, their caps, boonies, short sleeves, or a headscarf (`scripts/characters/headscarf.py`: a sheet of
cloth pinned round the face, let fall and tucked in under the vest; Rajawali's a square one with a peak, Kancil's a
close sports one). Those two are women, on women's bodies. `namedBotLook` sets `figureSkin`, so their skin is tinted towards the look's complexion from
the texture's median colour stored at export. Black Kite's operators (docs/BOT-AI-PLAN.md) have theirs the same way:
`kite-<name>`, `kiteFigure`, with the look in `kite-operators.ts`.

## How it is drawn

`character-models.ts` loads a model once and makes a template: each part's geometry turned to
face -z, MakeHuman's bones summed onto the rig's seventeen joints (fingers on the hand, the
mid-back half on spine and half on chest), and the measurements the rig needs.

`createCharacterRig` with `skinned` and a loaded `look.figure`:

- binds every part to the rig's joints at rest, so all of the rig's poses drive it;
- prints the uniform from the look: its camouflage over the cloth's own shading (texture
  luminance), shirt above the waist and trousers below; vest, helmet and boots recoloured;
- sews the badges and identification marks (`sew`) onto the model's own cloth: `figure-sewing.ts` casts rays onto
  the vest and sleeve triangles, drapes each badge over what they hit and gives it that cloth's skin weights, so it
  lies on the arm and bends with it. Over a plate or a pack it lies flat on that instead (`wornFace`). They are one
  skinned mesh, `<name>-sewn`. In War games a ribbon round the headwear, two armbands and the chest and back
  panels take the team's colour (`look.team`; `scripts/fixtures/exercise-bands.html` shows them). The helmet's own band strip takes the role accent, and Black Kite's helmet gets its
  ridge along the measured crest; Black Kite, kitted like naval special operators, wear comms headsets
  (modelled with the figure) and knee pads (sewn round the trousers at the knee like a badge, so they bend with it;
  `scripts/fixtures/knee-pads.html` shows them in every pose);
- tints hair and brows to the look's hair, paints gloves over the hands (where the skin follows a hand
  joint), recolours caps, boonies and scarves, and adds what the look carries, fitted to the measured
  face, neck and chest: sunglasses (two lenses bent round the face), a lanyard and card, a towel, a
  backpack, and plates over the vest;
- carries the proxy cells' own kit onto the model (`carry`): Freedom Force's tapered plate, ribs and
  shoulder pads, the Collective's chest panel, shoulder shells and hip plates, and each operator's role kit
  (scabbard, mast, shield, sensor heads), moved from the built chest's front or back onto the model's and
  their edges rounded; badges sit on the plates and pack where the look has them;
- keeps the built body and gear, not drawn, for shots: impacts and the arena's raycasts strike
  the same shapes as before. The model's own meshes (`userData.figureSkin`) never take a ray.

The weapon is the rig's own. Both hands are put on it by where the palm goes (`hold`): the right closed on the pistol
grip, the left under the fore-end. The rig has no finger joints, so `addGrips` folds each hand once from the file's
own finger bones and keeps it as a morph target per hand; the rig closes a hand that holds something, opens one that
gestures and half curls one at rest. A slung weapon hangs from a strap (`slingStrap`), shown only while it is slung;
it runs in under any plate.

Two things to know when posing or adding to a model:

- the arm solver leaves every posed arm turned half round about its own length from the rest pose, so the model's
  upper arms and forearms are bound turned (`HALF_TURN`). Code that sets an arm's or a hand's rotation itself has to
  turn it too, or the shoulder cloth wrings and the thumbs point outwards;
- a panel modelled as a few long triangles stays flat between its corners while a badge on it bends, and swallows the
  badge. `splitForBending` splits such triangles in the vest as the model loads.

Review page: `scripts/fixtures/match-lineup.html`, each soldier from the front, both sides and behind (`?set=stands`,
`named`, `factions`, `poses` or `weapons`; `&close=1` for the upper body, `R` or `L` for that hand).

The arena starts loading the models when it starts, and a figure
wears its model from the frame it has landed (the avatar key includes it); until then, and on
reduced effects, the built figure.

## Far away

Each model has a far version, `<id>-far.glb` (about 6,000 triangles and 200 KB: every part simplified hard,
no brows or lashes, textures at 256 px), loaded with it. The rig puts both in a `THREE.LOD` and three draws
the far one past `FIGURE_FAR_DISTANCE` (28 m), with a little hysteresis so a figure on the line does not
flicker. A model without a far file is drawn near at every range.

## Light

Everything drawn for a model is marked `userData.lookFigure`. The district look's patch
(`createNightExposure`) gives those materials the night exposure, sky light, bounce, fog and grade, but none
of the surface variation made for walls and ground (wall panels, edge highlights, streaks, blotches) and no
darker foot of a wall up their legs; they compile to programs of their own (`|figure` in the cache key).
Built box figures keep the full look.

## Not yet

Faction silhouettes (the forces' bedroll and gaiters; Black Kite's collar, face wrap, shoulder
guards and kite mast) and a model for the first-person body.
