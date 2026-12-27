# Holographic reticle appearance

The fitted holographic sights use an EOTECH-style single-dot pattern. This is
a visual approximation for a monitor, not a complete optical simulation.

| Physical property | Rendering |
| --- | --- |
| A 68 MOA ring, 1 MOA center dot and four quadrant ticks | Preserved angular dimensions; soft antialiased strokes and a tiny, saturated red dot. |
| A distant virtual image rather than markings painted on the window | Eye translation moves the aperture around the reticle. Nothing holds the reticle inside the glass or fades it off-axis. The window can reveal only part of the ring. |
| Fine granular appearance from the illuminated hologram | Stable, smoothly interpolated angular texture. Unresolved grain fades to its average brightness to reduce shimmer. |
| Illumination can appear fuzzy when too bright or viewed with the wrong focus | Restrained scatter follows the ring, ticks and dot. Removed broad center haze and the orange hot center. This represents a target-focused view at a moderate brightness. |
| Apparent angular size stays steady as eye relief changes | Ring size comes from the eye ray, independently of window UVs and eye distance. Camera zoom increases its pixel size. |

At 800 pixels high and the 60° aimed world field of view, 68 MOA spans approximately
13.7 pixels. A 1 MOA dot is only about 0.2 pixels, so the renderer deliberately
uses a small pixel-sized footprint for readability. Laser grain is mostly
unresolved at this scale; it becomes visible in a zoomed inspection. The
lens shader works in the world picture's angles (`viewScale`, set each frame from
the two cameras), so the 54° weapon camera changes neither the reticle's size nor
how far it moves over the world when the sight turns.

Real HWS optics minimize parallax at a finite focus distance. The game uses
infinite collimation and does not model residual near-range parallax, pupil
diffraction, accommodation, individual eyesight or a brightness dial. The glow
and pixel floor are display choices rather than measured photometry.

## All 1× sights

LED reflex dots share this lens and the same rules (27 December 2026):

- **Moving** the eye or the sight without turning either leaves the reticle where
  it is. The dot used to be held inside the glass off-axis so that it arrived
  early in the raise; it now arrives when the glass reaches the aiming ray.
- **Turning** the sight turns the reticle by the same angle over the world, roll
  included.
- **The glass clips it.** Its light, bloom included, never leaves the window.
- **It is light.** The core is added to the scene, but over a finished 8-bit
  picture light added to a white sky leaves no mark, so part of the scene behind
  the strokes gives way (`RETICLE_COVER`). Bloom is purely additive.

Sources: [EOTECH reticle index](https://www.eotechinc.com/pages/hws-reticle-index),
[HWS technology](https://www.eotechinc.com/pages/eotech-holographic-sights-learn),
[558 operator's manual, reticle troubleshooting](https://www.eotechinc.com/media/documents/operator_manuals/EOTECH_HWS_Manual_558_N1981_RevC.pdf),
[parallax guidance](https://www.eotechinc.com/pages/help-center).

Verification: `node scripts/fps-holo-reticle-smoke.mjs` with Vite on port 5175
and an isolated Chrome debugging endpoint on port 9228 (override with
`FPS_APP_ORIGIN` / `FPS_CHROME_ORIGIN`). It measures actual WebGL pixels for
angular size, center visibility, lateral and vertical eye translation, eye
relief, aperture clipping, repeat-frame stability, camera zoom and high DPI,
and checks browser/shader errors. Captures go to `.cache/holo-reticle/`.
The existing `weapon-optics` and `weapon-accessories` tests cover fitting,
geometry, disposal, blending and the shared LED reflex path. LED dots are measured
by `scripts/fps-reflex-render-smoke.mjs`.
