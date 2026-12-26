# World events and Singapore weather

Open **World conditions** below the walk/drive scene, or inside the FPS/expedition
start and pause menus. Pick weather and a celebration independently, or leave
both on automatic. Preferences persist locally and survive district travel.

The shared atmosphere runs in all 19 authored walk/drive districts, range,
solo arena, LAN arena and expedition. It does not alter Street View photographs,
the legacy reconstructed panorama, or the generic Joyride scene.

## Celebrations

| Event | Automatic window, Singapore time | Appearance |
| --- | --- | --- |
| Christmas | December 1–30 | Red/gold light strings and hanging stars |
| New Year | December 31–January 2 | Gold/cyan lights and aerial firework particles |
| Lunar New Year | First 15 days, dates supplied for 2025–2034 | Red/gold lights and lanterns |
| National Day | August 1–9 | Red/white lights and aerial firework particles |

These are game event windows, not public-holiday claims or real event schedules.
Decorations hang around up to eight existing landmark/stamp anchors per district.
They are visual only: no collision, rewards, modified loot or vendor prices.
Every district has a Christmas of its own (`christmas-lights.ts`, `CHRISTMAS_LAYOUTS`), which goes up in place of
those strings. Orchard Road's follows photographs of the street's 2026 light-up: vines and stars over the road, a tree of light
on each post, fairy lights round the rain trees (read off the bark in the scene), a gold arch at the ION end and a big tree by
Ngee Ann City. It has no colliders, so whatever stands at a player's height is open wire that nobody would take for cover. Its
warm pools on the ground are baked into the night light map with the street lamps' (`scene.userData.festiveLamps`), and baked
again if the celebration is changed. No sponsor, event or mall mascot is copied.

Only Orchard's follows photographs. The rest are made up in the same manner: a big tree of light at the landmark and garlands
of bulbs over a street in the city, the old town and by the sea; a tree at the town centre and residents' paper chains, stars
and a thin tree under a few blocks in the estates; and one small tree in Tuas, Bukit Timah and on Pulau Ubin. A garland is hung
only where both its posts can stand clear of a road, a crossing and a wall. Pass `groundHeight` to the atmosphere, or a tree on
a slope sinks into it.

Chinatown has a Lunar New Year of its own (`lunar-lights.ts`, `LUNAR_LAYOUTS`); every other district keeps the strings and
lanterns. After photographs of the 2024 and 2026 light-ups: red beams with flowers and pale cube lanterns over New Bridge
Road, a lit red column at each end of them, curtains of fairy lights over the stall streets, and the year's animal as one great
lantern in Kreta Ayer square. Made up: the goat's own design (`lunar-goat.ts`; 2027 is the Year of the Goat), the lantern strings on
South Bridge Road and where each thing stands. The red lanterns the streets have all year are lit too
(`scene.userData.lanterns`). The same rules hold as for Christmas: no colliders, and nothing within reach that would pass for
cover, which is why the goat stands on thin legs. The goat is always the goat: 2028 needs a monkey.

Christmas does not produce snow. “No celebration” disables decorations.

Lunar start dates come from [Hong Kong Observatory Table 1](https://www.hko.gov.hk/en/Observatorys-Blog/109092/).
The explicit UTC+8 date table avoids an observed ICU Chinese-calendar discrepancy
on 6 February 2027. Extend `LUNAR_NEW_YEAR_STARTS` for years after 2034; unlisted
years have no automatic lunar event, but the manual selection always works.

## Weather

Sunny/humid, overcast, passing showers, afternoon thunderstorm, monsoon rain,
Sumatra squall and haze change sky/fog colour, visibility, sunlight and rain.
Squalls have stronger slanted rain. Thunderstorms add a gentle cloud-light glow.
Weather is a game simulation; it makes no forecast, Google, or air-quality API
requests. There is no simulated snow, cyclone, flood, heat damage or PSI reading.

Automatic mode chooses deterministic ten-minute UTC slots with game-tuned
season/time weights: more monsoon rain November–January, afternoon storms,
early-day squalls April–November, and occasional July–October haze. These weights
are atmosphere choices, not calibrated meteorology or predictions. Transitions
blend over several seconds. Calendar events use Singapore dates regardless of
the device timezone. Both systems continue while a menu is open.

LAN always uses automatic conditions and ignores private overrides, so presets
cannot be changed independently during a match. Devices need reasonably correct
system clocks; there is no host clock synchronization in this version. Reduced
effects remain a local accessibility option. Bot perception, damage, movement,
water shaders and sound are unchanged; fog affects rendered visibility only.

## Rendering and extension

`world-events.ts` owns catalogs, calendar and automatic selection;
`environment-settings.ts` owns validated saved preferences;
`world-atmosphere.ts` owns the scene effect and disposal;
`EnvironmentControls.tsx` is shared by the walk/drive and FPS menus.

Rain is one line draw capped at 900 drops. A spatial grid of the district's
static collider footprints provides approximate shelter (12 m fallback roof
height where absent); this is not an indoor or architectural roof solver.
Festival bulbs use two instanced draws, fireworks one fixed 120-point pool.
All effect objects are explicitly excluded from raycasts, including host bot
sight lines. Disposal restores the original sky, fog and light intensities.

Reduced effects and the system reduced-motion preference cut rain to 225 drops
and disable fireworks and lightning. Steady decorations and visibility remain.
Add a catalog entry plus its calendar rule/visual style to extend events;
add a weather profile and automatic weighting to extend weather.

Regression coverage: Singapore midnight/year boundaries, lunar boundaries,
manual/off overrides, corrupt saves, deterministic slots, all weather presets,
fixed pools, shelter, non-collision, LAN override isolation, reduced effects,
and exact restoration on disposal.
