# Volumetric smoke and light

Graphics → Volumetric smoke and light: Off, Smoke, or Smoke and light. High uses Smoke, Ultra uses Smoke and light, the
rest are off. In the console it is `r_volumetrics off|smoke|full`.

## What was there before

- **Fog** (`THREE.Fog`, and the height haze of a district look) is not volumetric. It tints each surface by how far away it
  is and knows nothing of what lies between, so it can have no shadows, beams or edges in it. It stays: it is what makes
  distance read, and it costs nothing.
- **God rays** (`SUN-RAYS.md`) smear the bright sky across the picture. They need the sun in view or near it.
- **Smoke** was fourteen see-through balls to a grenade and flat puffs to an event. At night they shone white, and ambient
  occlusion drew the corners behind a cloud on the face of it, so you could make out what it hid.

## How it works

`src/game/volumetrics.ts` steps along each pixel's line of sight at half resolution, as far as the scenery it ends on.

- **Clouds** come from `smoke-volumes.ts`. Whoever owns one lists it there each frame (`grenade-visuals.ts`,
  `combat-event-visuals.ts`). They are lit by the sun or moon through its shadow map, by the sky, and by the six nearest
  street lamps, and shade themselves.
- **Light in the air** (Smoke and light only) is sunlight or moonlight seen through the same shadow map, and a cone under
  each lamp. There is more with a low sun and in haze, none under rain cloud or with reduced effects.
- **Shafts under trees** (`shaftScatter`, `shaftAt`, `canopy-map.ts`). Air thick enough for beams, laid everywhere, is a
  white veil over every open street, so two things have to hold. The point is a gap in the shade: four places 2.5 m round it
  are asked whether the sun reaches them. And it is among leaves: a map of the district, made once from its trees in a few
  milliseconds, says what share of the ground within 9 m has leaves over it. A lone street tree scores 0.15 to 0.27, an
  avenue about 0.5, a wood 0.6 and up; shafts begin at `LEAFY[0]` and are full at `LEAFY[1]`. The owner found the version
  without the map too much in open space: one tree, or the edge of a building, breaks the light as a forest does.
  Faint light is held down, since a beam is contrast, and so is the most a view can gather, so that nobody can hide in it. It
  fades out from 14 to 40 m. Nothing is added against the sky: it is near white there already.
  Grain in the shafts came from too few steps, not from the half resolution: a step every 3.5 m, where a gap between leaves is
  a hand wide. They now have 32 steps of their own within the 40 m, the points asked are the same for every pixel, and they
  come out of the pass separately (`shafts`) so that the contrast is put on after the pattern is averaged and not before.
  Softening the shadow by more than a hand's width hides grain too, and the fine shafts with it.

The drawn cloud must hide what the rules say it hides: `smokeBetween` in `arena-rules.ts` blocks sight through an upright
cylinder. The cloud is drawn a tenth wider, so its ragged edge lies outside that, and a test holds the two together.
A change to one needs a change to the other.

Order of drawing, when smoke is in view:

1. Solid scenery. The clouds are worked out against its depth.
2. See-through scenery: glass, water, painted lines.
3. The smoke, over all of that. Where it is thick it leaves its own depth.
4. Effects (`fpsEffect`), tested against that depth pixel by pixel. A tracer in front of a cloud shows and one behind does
   not. Sorting whole objects could not do this: tracers share one mesh, and so does most glass. Something tagged
   `fpsEffect` that is never nearer than smoke, such as lightning, also takes `userData.scenery`.

The old balls and puffs are still built, as stand-ins. They show wherever the volume pass does not run: the lighter presets,
software renderers, thermal sights, the view from overhead, and reflections. Night vision gets smoke without beams.

The start of each pixel's steps follows a 4 x 4 pattern that is averaged away afterwards. Anything else that reads the pass
must average it too (`SMOKE_LEFT_GLSL`), or a weave shows.

## Cost

On the Mac virtual machine, median frame at 1280 x 720 in the review page: about 0.4 ms for smoke filling the view, and 0.5
to 1.5 ms for smoke and light. In training at Marina Bay on Ultra, light added 0 to 2.5 ms, about the spread between runs.
On High with no smoke in view there is no extra pass and the count of Metal pipelines is unchanged. Not timed on Windows.

High leaves the light out because Marina Bay is already at the edge of what Metal can hold (`PIPELINE-BUDGET.md`). On
Windows that limit does not apply.

## Limits

- Sixteen clouds in one view; the farthest are left out past that.
- In a scope the smoke goes over tracers in front of it as well.
- Blasts, burning wrecks, dust and the Merlion's mist are still sprites.

## Looking at it

`scripts/fixtures/volumetrics.html?district=toa-payoh&time=night`, then in the console `view({mode:'full',clouds:[[13,0]]})`,
`trees()` for standing places under trees with the sun behind them (judge any change to the light at those, and at an open
street with a low sun),
`search()` for places where sunbeams show, and `time()` to compare the settings. It needs a real GPU.
