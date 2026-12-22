# First person body

Looking down while on foot shows the local player's uniform, articulated legs,
boots, carrying rig and equipped inserts. The body follows world position and
yaw; walking, turning, crouching, jumping and crawling use the existing character
rig. First person weapons and supply hands retain their handling animations.
The local head and duplicate arms are hidden. Vehicles and defeat hide this body.

Resolved loadouts retain `rigId` and `plateId`. Changing either rebuilds worn
equipment. Insert color, thickness and fruit spikes follow the equipped catalog
item; depleting protection does not remove the worn inserts.

Carrying rigs have six base pouches plus one per 30 additional reserve rounds:
ILBV has **6**, Enhanced **8**, Sentinel **9**. Inserts do not add carrying capacity.
Pouches fill from live reserves, so pickups, ammo supplies, reloads and reset
change their contents. Loaded rounds remain on the weapon. A partial reserve
magazine occupies one slot; a shared calibre is counted once. Different carried
calibres share the visible slots in round-robin order. Shared calibres use the
active matching weapon’s capacity and feed type, falling back to the first carried
weapon. Pistol magazines are smaller, drum-fed weapons show cylindrical drums,
and belt-fed MGs show ammunition boxes with lids, latches, carry handles and a
short visible linked belt. Pouches expand in depth for drums and boxes. These are a visual summary, not additional inventory
limits: overflow ammunition remains available under the existing ammo rules.

The body draws with world depth and lighting, and is excluded from gameplay rays.
Its resources are released on teardown and equipment replacement.

## Hands and arms

The hands are one modelled left hand, `public/models/hands/glove.glb`, mirrored for the right: a glove skinned to
three joints a finger, and a sleeve in the player's jungle pixel print. `scripts/characters/hands.py` builds it in
headless Blender from the same MakeHuman man as the soldiers (CC0): it lays his hand and arm out flat in the game's
own frame, thickens the skin into a glove, lays the knuckle caps, finger plates, palm grips and wrist strap on it, and
bakes seams, ribbing, leather grain and shading into its textures.

`src/game/hand-model.ts` draws it and poses nothing. The plain hands in `fps-viewmodel.ts` (on the gun) and
`fps-viewmodel-hand.ts` (everything else) are still what the animation moves and what tests measure; a `HandModel` in
each copies their joints' angles as its matrices update, and hides them. So a new pose is made on the plain hand and
the model follows. The match waits for the file before it builds any hand; if it cannot be had the plain hands show.

- The finger lengths in `hands.py` (`SEGMENTS`) are those of the gun hands, so a grip closes where it was posed.
- The thumb is the one joint that is not copied straight: the plain one swings about a single point. The shares in
  `HandModel.pose` were solved so that a pinch brings its pad onto the first finger's.
- One set of geometry and materials serves every hand and every match. Its meshes carry `userData.sharedAsset`, which
  `disposeModel` and the engine's `disposeAssets` leave alone; without it a finished match would close the textures.
- To look at them: `scripts/fixtures/hand-models.html` (`&plain=1` for the plain hands) and `hands-film.html`.

Validation:

- `pnpm test -- src/game/fps-body.test.ts` covers capacity, live reserves, shared
  calibres, equipment replacement, spent inserts, poses and disposal.
- With Vite and isolated Chrome running, `node scripts/fps-body-smoke.mjs` checks
  equipment variants, ammo resupply/reload/reset and crouch/prone in the engine.
  Set `FPS_APP_ORIGIN` and `FPS_CHROME_ORIGIN` for different ports (defaults 5175
  and 9231). Screenshots and a report go to `.cache/fps-body/`.
- `src/game/hand-model.test.ts` covers the model's joints, the mirror, the pinch, the hand-over from the plain hands
  and that shared parts survive a match.
