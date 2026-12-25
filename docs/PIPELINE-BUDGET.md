# The pipeline budget

Found on 2026-12-15, while looking for why Marina Bay ran at 50 fps looking across the water and 60 looking away.
It was not draw calls, triangles or pixels. It was the number of *different shaders* in the frame.

## What the limit is

On Apple devices Chrome draws WebGL through ANGLE's Metal backend; Safari's WebGL goes through ANGLE on Metal as
well. Metal needs a compiled *render pipeline* for every combination of

- shader program,
- kind of target drawn into (colour format, depth format, samples per pixel),
- vertex layout, and
- blend state and colour mask.

ANGLE keeps these in a cache that it cuts back to the 64 most recently used whenever it reaches 96
(`src/libANGLE/renderer/metal/mtl_pipeline_cache.h`: `kMaxPipelines = 128`, `kGCLimit = 32`; `TrimCache` in
`SizedMRUCache.h` trims at `128 / 2 + 32` down to `128 / 2`). Read from ANGLE's main branch on the day; a browser
may ship a different number.

So a frame falls into one of three states:

| Pipelines the frame needs | What happens |
|---|---|
| 64 or fewer | Nothing. A trim never removes one the frame is using. |
| 65 to 95 | Fine until the cache fills with pipelines from earlier views; then one trim, and the frame's own evicted pipelines are built again: an occasional hitch. |
| 96 or more | Every frame trims and rebuilds thirty or more pipelines. |

The third state is a cliff, not a slope. On the development VM it added 7 to 10 ms to every frame, and it did not
matter how far over the frame was. Halving the resolution does nothing, and neither does removing draw calls that
share a shader. What the same overrun costs on a real Mac or iPhone has not been measured.

## How it was found

With bloom on, the view across the bay took 14 ms a frame; with bloom off, 6.5 ms, for the same draw calls. Bloom's
own passes took 0.2 ms each. Reusing one blur shader for bloom's fifth level removed the cost; so did nothing else
about bloom. Then, with bloom off, drawing a few one-pixel points with brand-new shader programs brought the same
cost back at a fixed total, in every direction.

None of this shows with the browser's frame-rate limit on: it reads as "50 fps where there is more to draw".
Measure with `--disable-frame-rate-limit --disable-gpu-vsync` and compare milliseconds.

## Counting

`PIPELINES=1 node scripts/profile-training-draws.mjs label` prints an estimate per heading
(`scripts/pipeline-count.page.js`); `PIPELINES=targets` splits it by kind of target. The estimate reads a few short
of ANGLE's own count: frames began to stall at about 90 on it.

Marina Bay, range spawn, facing across the bay:

| | Before | Now |
|---|---|---|
| High | 92 | 88 |
| Ultra | 137 | 95 to 100 |

High is under the cliff with little room. Ultra is still over it in three headings of four.

## What was done

- **Targets of one kind.** The water's mirror and the sight's reflection drew the scenery into targets with one
  sample per pixel while the main view used four, so every scenery shader needed a second pipeline. They now share
  `SCENE_SAMPLES` (`src/game/scene-target.ts`). This took about forty pipelines off Ultra.
- **One blur shader for bloom.** three compiles one per blur level. All five now use the widest level's loop, with
  zero weights on the taps a narrower level does not have.
- **Trim width as a uniform.** `filterThinDetail` wrote the width and backing colour into the shader source: a
  program per width.

## Rules that follow

- A new render target that scenery is drawn into uses the scene target's formats and `SCENE_SAMPLES`.
- A number that differs between materials goes in a uniform, not into the shader text or a `#define`, unless
  leaving it out of the shader saves real work.
- A new `onBeforeCompile` patch is one more program for every combination of defines it meets (instanced or not,
  flat, double-sided, transparent). Count before and after.

- A two-sided material splits the shadow pass's program in two unless its `shadowSide` is what a one-sided one casts.

## Since then

Counted again on 2026-12-25 at the same spot on High: 95 or 96, so Marina Bay has no room left. The light on the water
beds (`bed-light.ts`) added one, after its beds were made one kind of material; its first version added three to five and
cost 5 to 8% of the frame rate there.

## What is left

Where the scene's programs come from at Marina Bay (High, 61 pipelines on the scene target):

- The standard material in sixteen combinations of instancing, flat shading, side, map and transparency.
- Lit windows: five programs, each pruned to the rooms and shops one wall can show (`world-night-lights`). They are
  pruned on purpose, to keep each shader small.
- Scenery the look patch skips because it is marked `fpsEffect` (the boundary aprons and barricades, set pieces,
  the fountain, roof parapets): six programs that would otherwise share the patched ones.
- Transparent double-sided glass, which three draws as back faces then front faces with two programs: four.
- Grass in three programs, trees in four, soil and round bars two each.

The rest of the frame: ten pipelines on the canvas (the weapon and hands), eight in the shadow pass, about
fifteen in the effects chain.
