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
hair and complexion, their caps, boonies, short sleeves, or a headscarf made from the model's head and
shoulders. `namedBotLook` sets `figureSkin`, so their skin is tinted towards the look's complexion from
the texture's median colour stored at export.

## How it is drawn

`character-models.ts` loads a model once and makes a template: each part's geometry turned to
face -z, MakeHuman's bones summed onto the rig's seventeen joints (fingers on the hand, the
mid-back half on spine and half on chest), and the measurements the rig needs.

`createCharacterRig` with `skinned` and a loaded `look.figure`:

- binds every part to the rig's joints at rest, so all of the rig's poses drive it;
- prints the uniform from the look: its camouflage over the cloth's own shading (texture
  luminance), shirt above the waist and trousers below; vest, helmet and boots recoloured;
- sews the badges and identification marks (`sew`) onto the model's vest and sleeves at the
  measured surfaces; the helmet's own band strip takes the role accent, and Black Kite's helmet gets its
  ridge along the measured crest; Black Kite, kitted like naval special operators, wear comms headsets
  (modelled with the figure) and knee pads (fitted at the measured knee);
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

The weapon is the rig's own. The arena starts loading the models when it starts, and a figure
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
