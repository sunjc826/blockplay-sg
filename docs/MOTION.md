# Recorded movement

The figure (`src/game/character-rig.ts`) is posed by formulas. It can also play a **clip** cut from motion capture,
which is where the named bots' walks on and gestures in their intros come from. The body is still the one the code
builds: a clip only replaces how it moves.

## What a clip is

A clip (`src/game/motion-clip.ts`, files in `src/game/motion/`) is not the capture's joint angles. Each frame holds
what the rig's formulas would otherwise make up: where the hips are, how the trunk and head are turned, where each
hand and foot goes, which way the elbows and knees bend. The rig's own limb solvers do the rest, so a clip fits any
build and kit, and a figure holding a weapon keeps its hands on it while the trunk and legs follow the clip.

A caller plays one with `drive.motion = { clip, time }`. The rig keeps the figure over its own root whatever the clip
does; a clip that travels is carried by whoever owns the root, with `motionClipTravel`. Clips are fetched one file at
a time (`loadMotionClip`), about 10 to 25 KB each.

Only the intros use clips so far (`BOT_MOVES` in `src/game/bot-intro.ts`): each opens on the end of a recorded walk
on. The recorded gestures (wave, bow, shrug, greet, point) are cut and ship as files but nothing plays them now that
the intros hold a keyed pose instead. Nothing in a match uses a clip.

## Keyed poses

A pose a player strikes for a card is not worth capturing: it is one position, held. Those are keyed by hand in
`src/game/motion-poses.ts`, in the terms a person would say them in (lean, turn and tilt in degrees; where each wrist
is from the chest, which way the elbow sticks out, the fingers point and the palm faces), and baked into the same
kind of clip the first time one is asked for. `strike('name')` makes the usual motion: a beat of wind-up, the move
with a little overshoot, then the hold, breathing. A keyed pose turns the hands; a recording does not.

The interview in an intro is three more of these, already sat (`sit-talk`, `sit-forward`, `sit-closed`): the hips at
the height of the stool the stage builds, the feet on its ring. Move the stool (`STOOL` in `bot-stage.ts`) and `SEAT`
and `PERCH` in `motion-poses.ts` move with it by hand.

The shot of a bot at work has five more (`job-carry` and so on), each already in the middle of it: `working(pose,
glance)` holds the pose, looks up once and goes back. What is in the hands (a box, a microphone) is part of the set
(`src/game/bot-sets.ts`) and stands where the pose puts the hands, so the two are changed together.

`motion-library.ts` finds either kind by name. A caller that plays a pose on an armed figure passes
`motion.hands`, and the weapon hangs on its sling.

To add one: write the pose, add it to `KEYED_MOTIONS`, and look at it from three sides with
`scripts/motion/sheet.sh 'motion-sheet.html?clips=pose-folded&times=0.14,0.4,0.6,2.5&far=3.3&aim=1.25&yaws=0.3,1.57,-1.2' out.png`.
The poses came from looking at how teams shoot their own player cards; nothing was traced from footage.

## Making one

The captures are not in the repository. They are the BVH conversion of the Carnegie Mellon set, fetched a file at a
time from `github.com/una-dinosauria/cmu-mocap` (`data/091/91_33.bvh` and so on; `cmu-mocap-index-text.txt` there says
what each file is) into `~/Documents/mocap-cmu/bvh`, or wherever `MOCAP_DIR` points. Blender does the reading, so
anything it imports as an armature could be made to work; the joint names in the script are the CMU set's.

1. Look at a whole file on the game's figure: `scripts/motion/survey.sh 91_33` writes `.cache/motion/91_33.json` and a
   sheet of moments beside it. `python3 scripts/motion/profile.py .cache/motion/91_33.json` prints speed, heading and
   hand heights by the half second, which is how to find where a walk stops or an arm goes up.
2. Add the cut to `scripts/motion/clips.json`: the source file, `from` and `to` in seconds, and for a walk
   `"origin": "end", "face": "end"` so that it finishes on the mark facing ahead. `mirror` swaps left and right.
3. `node scripts/motion/build.mjs [name]` writes `src/game/motion/<name>.json`.
4. Look at it: `scripts/fixtures/motion-sheet.html?clip=<name>` (add `&play=1` to watch it run, `&clips=a,b,c` for
   several in rows), and for an intro `scripts/fixtures/intro-sheet.html?name=Badang&at=0.5,2,3.5`, or
   `intro-lineup.html?names=Badang,Naga&at=4` for several bots on one moment.
   `node scripts/motion/shot.mjs <url> <out.png>` screenshots either, given Vite and a Chrome with remote debugging
   on port 9477.

The walk captures have no clean stop: the performer walks out and turns straight round. The walks on are cut to end
with that turn, which is why a bot comes on past the camera with its back to it.

## Limits

- A recording does not turn the hands, and fingers do not exist, so a point is an arm and a finger to the lips is a hand.
- The shoulders are fixed on the rig. A shrug shows in the hands and elbows more than the shoulders.
- The arms of the rig are longer for its legs than a person's, and hands are scaled by arm length, so a hand that
  touched the body in the capture may not quite.

## Credit

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF
EIA-0196217. CMU's terms, read on 2026-12-18: the data may be included in commercially sold products, and may not be
resold directly, even in converted form. The BVH conversion is Bruce Hahne's (cgspeed.com, 2010).
