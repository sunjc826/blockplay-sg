# Soldier figures

`public/models/people/*.glb` are built here, in Blender, from MakeHuman assets through
MPFB (MakeHuman's Blender add-on). The game loads them in `src/game/character-models.ts`
and draws them on the rig's own joints (`createCharacterRig`, `look.figure`). See
[docs/CHARACTER-MODELS.md](../../docs/CHARACTER-MODELS.md).

## Setting up

Nothing here is committed but the scripts and the output. On a fresh machine:

1. Make a folder outside the repo, e.g. `~/Documents/makehuman-assets`, with a `zips/` inside.
2. Download into `zips/`:
   - `add-on-mpfb-v2.0.18.zip` from extensions.blender.org (GPL; a build tool only, never shipped);
   - from https://static.makehumancommunity.org/assets/assetpacks.html:
     `makehuman_system_assets_cc0.zip`, `skins01_cc0.zip`, `skins02_cc0.zip` (CC0),
     `equipment03_cc-by.zip` (Mindfront's tactical vests, CC BY) and `hats03_cc-by.zip`
     (Mindfront's patrol cap and fishing hat, CC BY).
3. Install the add-on into a profile of its own, so your Blender settings are untouched:

   ```sh
   export BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile
   /Applications/Blender.app/Contents/MacOS/Blender --factory-startup --command extension install-file -r user_default --enable ~/Documents/makehuman-assets/zips/add-on-mpfb-v2.0.18.zip
   ```

4. Unzip the CC0 packs, and only `clothes/mindfront_tactical_vest_male`,
   `clothes/mindfront_tactical_vest_female`, `clothes/mindfront_patrol_cap` and `clothes/mindfront_fishing_hat_01` from the CC BY packs, into `$BLENDER_USER_RESOURCES/extensions/.user/user_default/mpfb/data`.

## Building

```sh
BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/characters/generate.py -- scripts/characters/soldiers.json /tmp/people game
BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/characters/generate.py -- scripts/characters/named.json /tmp/people game
BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/characters/generate.py -- scripts/characters/proxies.json /tmp/people game
cp /tmp/people/*.glb public/models/people/
# The first-person hands (docs/FIRST-PERSON-BODY.md), about a minute.
BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/characters/hands.py -- public/models/hands/glove.glb
```

`soldiers.json` is each side's models by headwear; `named.json` the twelve named bots, matched by hand to
their `BOT_STYLES` (build, hair, headwear, short sleeves; `"headscarf": "bawal" | "sport"` drapes a
tudung over the head and neck, see below; `"helmet": "round" | "slab"` models a combat
helmet with its role band, see below; `"shorts": <metres>` cuts the trousers off at that height;
`"vest": "load"` models the forces' load-bearing vest, see below; `"mask": "goggles" | "visor"` covers the
face, and `"optics": true` folds twin night-vision tubes on a high-cut helmet's mount). `proxies.json` is
the two proxy cells' models. `kites.json` is Black Kite's own people, the four operators and the two commanders to come;
`scripts/fixtures/kite-cast.html` stands them side by side.

Helmets are modelled here, not downloaded: an ellipsoid sized from the cranium with room for padding,
widest at the ears, its rim on the helmet's line (over the brows, over the ears, down to the nape) with a
brim deeper at the front, and a band strip lifted 5 mm off the shell that the game colours with the role
accent. `round` is the forces' covered helmet; `slab` Black Kite's, narrower, flat-sided and taller, its
ridge added in the game. Hair under the shell is trimmed to what shows below its line. Each export stores its skin texture's median colour
on the body (`figureSkinMean`), which the game tints a named bot's skin from.

The forces' load-bearing vest is modelled here too: the body's own torso cut along straight hems into
front and back panels, shoulder straps and a belt (open under the arms), lifted clear of the shirt and
given thickness; the shirt beneath is pressed to 11 mm off the skin wherever the vest covers it, so its
folds never show through. Its pouches (`load_vest_pouches`) follow the nearest point of the vest. Both
have "vest" in their names, so the game recolours them and sews badges onto them.

Headscarves (`headscarf.py`) are a sheet of cloth pinned round the face. It is pulled taut over the skull (ears
pressed flat, a bun behind) and down to the vest's neckline, which is traced on the model itself, and its hem goes in
under the vest. `sport` stays taut. `bawal` is then cut fuller, gathered to a pin under the chin and dropped, so its
folds are the cloth's own; its peak stands over the brow. The skin and the shirt's collar beneath are taken away, so
nothing shows through. About half a minute a scarf, and the same result every run.

Masks: the balaclava is the model's own head and neck, down into the shirt's open front, lifted 7 mm and
smoothed like cloth over the features (then pushed back out wherever it sank under the skin); the skin
beneath is masked out of the body (`Delete.balaclava`), so nothing pokes through, and the eyes, brows and
lashes are removed. Goggles, strap, visor and jaw guard are smooth bands round the face, measured from the
head's sections at each height. Build them with
`... generate.py -- scripts/characters/proxies.json /tmp/people game`.

Every game build also writes `<name>-far.glb`, the far model: each part decimated hard from the full mesh
(`far_ratios`), brows and lashes left out, textures at most 256 px. Copy both.

Each prints `LOWEST`, the soles' height after fitting the rig (about 0.01 m is right). Keep
`detailed_helpers` on: MPFB fits the skeleton to each body from its joint helper groups, and
without them every skeleton lands on the default body's joints.
