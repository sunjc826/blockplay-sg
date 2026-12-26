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
| New Year | December 31–January 2 | Gold/cyan lights, and fireworks after dark |
| Lunar New Year | First 15 days, dates supplied for 2025–2034 | Red/gold lights and lanterns |
| Hari Raya Puasa | February 21–March 24, 2027; later years once announced | Green/gold lights |
| National Day | August; fireworks to the 9th | Red/white lights, flags, and fireworks after dark |
| Deepavali | September 23–October 28, 2027 (to November 11 in Little India); later years once announced | Orange/purple lights |
| Halloween | October 24–November 1; October 29–November 7 in 2027, after Deepavali | Orange/violet lights, pumpkins and webs |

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

Every district has a Lunar New Year of its own too: `lunar-pieces.ts` is what there is to put up, `lunar-layouts.ts` says who puts
up what and where, and `lunar-lights.ts` builds it. How much depends on the kind of district, which the owner agreed: one big
showpiece each at Marina Bay, Orchard, Sentosa, HarbourFront and Changi; words of light and a lion dance on poles in Raffles
Place; red cloth over the shop doors in Geylang and Katong; a lantern at the town centre and residents' displays under the
blocks in the HDB towns, homemade in the older ones; a string or two in the private suburbs, Kampong Glam, Little India, the
Gardens, Ubin and Tuas. Nothing goes up at a mosque, a temple or Geylang Serai market. Chinatown's stays the largest.

After photographs: Chinatown's beams, columns, curtains and square; the void decks' lanterns, couplets and paper diamonds; and
Raffles Place's rings with a word in each. The rest is made up in the same manner, and so is where each thing stands. The red
lanterns some streets have all year are lit too (`scene.userData.lanterns`). The same rules hold as for Christmas: no colliders,
and nothing within reach that would pass for cover, which is why the animal stands on thin legs.

The animal follows the lunar year (`lunarYear`, `zodiacOf`); everything else stays the same from year to year. Only 2027's goat
is made. A year whose animal is missing gets a tower of lanterns in its place, never the wrong animal. To add one, write its
builder beside `lunar-goat.ts` and list it in `LUNAR_ANIMALS` (`lunar-animals.ts`, which gives the size it has to keep to).
2028 is the monkey.

Hari Raya Puasa (`raya-lights.ts`, `raya-pieces.ts`) is a big show in Geylang Serai, a quieter one in Kampong Glam, and ribbon
ketupat and small lights under a few blocks in the eight HDB towns, by the owner's choice. The towns keep the plain strings as
well (`beside`), and so does everywhere else. Nothing is put on the mosque.

After photographs of 2025 and 2026: Geylang Serai's garlands with a gold crescent, the lit ovals on their posts, the curtains of
fairy lights and the bazaar's coloured bulbs and lanterns; and the warm bulbs over Kampong Glam's bazaar. Made up: the ketupat in
the strings, the lights over Bussorah Street, the palms wound with lights, the great crescent, the oil lamps in the Malay village,
the void decks, and where each thing stands.

It starts the day after Lunar New Year ends, though the real lights are up sooner, because the game shows one celebration at a
time. It ends a fortnight after the holiday. The date depends on the moon: add each year to `HARI_RAYA_PUASA` from the Ministry of
Manpower's list once it is out. If a later year's fasting month begins before Lunar New Year ends, Lunar New Year wins.

National Day (`national-lights.ts`, `national-pieces.ts`) is a big show at Marina Bay, and flags on the blocks and a few decorated
void decks in the eight HDB towns, by the owner's choice. Everywhere else has the plain red and white strings.

After photographs: City Hall's swags, pennants and orchid-wrapped columns (the 2000 parade); the lighting towers round the Padang
(2023); the rings of light on the bay and the flag thrown on a building by the water, which was the Fullerton (2025); flags along the
corridors (2009); and the void decks' paper balls and bunting (Sengkang, 2025). Made up: the red and white floodlights, the orchid
banners and bunting over two of Marina Bay's roads, and where each thing stands.

The flag is held to the National Heritage Board's rules: true colours, three by two, whole, upright and flat on a wall, with nothing
over it, and never on a gun skin. It may be used as decoration without asking only from July to September (`flagSeason`). If someone
picks National Day by hand in another month, pleated red and white fans and plain bars hang in its place. Whether the rules reach a
game at all is not something we know, so this is the cautious reading. `national-lights.test.ts` checks that every town's flags lie on
a wall and are not covered.

The lights are up all of August; the last fireworks are on the 9th, unless National Day was picked by hand, when there are always some.

Deepavali (`deepavali-lights.ts`, `deepavali-pieces.ts`) is a big show in Little India, and a few decorated void decks in the eight HDB
towns, by the owner's choice. Everywhere else has plain orange and purple strings.

After photographs of Serangoon Road in 2026: the frames over the road (an oil lamp in a ring of gold petals, elephants, paisley curls) and
the lamps on their posts. The peacock and the kolam follow one resident's handmade ones. Made up: the gateway's design, the garlands strung
over Campbell Lane and Kerbau Road (the photographs show them only on the stalls), the lights along the district's own three arches, and
where each thing stands. The real gateways carry figures of Krishna; those are left out, and there is no writing.

It runs from five weeks before Deepavali, as the 2026 lights did, to a fortnight after, unless Halloween follows it (below). The date is in `DEEPAVALI`, from the Ministry of
Manpower's list: add each year once it is out. It has no fireworks. `deepavali-lights.test.ts` checks that no frame runs through anything
and that every kolam lies on level ground.

Halloween (`halloween-lights.ts`) is the one festival that need not be likely: the owner calls it the fantastical one. It is still
decorations only, also by the owner's choice: no ghosts, and nothing that moves about. Only candles, bulbs and lit windows flicker. Four
districts have something far too big to be there: a skeleton standing in the reservoir behind Upper Thomson, a spider's web between the
towers at Raffles Place, tentacles out of Marina Bay, and a block in Yishun whose lit windows make a grinning face. Round them are carved
pumpkins, strings of paper bats and pumpkin lanterns, and webs on Upper Thomson's houses, after photographs of the gates at Woodgrove.
The other seven HDB towns have a few decorated void decks and the plain strings; everywhere else has plain orange and violet strings. An
orange moon rises over the dressed districts at night only (`halloween-lanterns.ts`).

It runs from 24 October to 1 November. If Deepavali falls in that week, as in 2027, Halloween waits until the day after it and runs for ten
days, and Deepavali comes down everywhere but in Little India, which keeps its own lights for the full fortnight and has no Halloween.
`seasonalCelebration` takes the district for that. `halloween-lights.test.ts` checks that no pumpkin on the ground is tall enough to hide
behind, that strings and webs run through nothing, and that the giants stand clear of anywhere to walk.

These festivals are put up with `light-up-kit.ts`, which the next ones should use too.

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
effects remain a local accessibility option. Night, haze and rain also shorten how
far bots see, and rain how far they hear, by what the host's screen shows
([Night, weather and night vision](BOT-AI-PLAN.md#night-weather-and-night-vision)).
Damage, movement and water shaders are unchanged by weather.

## Rendering and extension

`world-events.ts` owns catalogs, calendar and automatic selection;
`environment-settings.ts` owns validated saved preferences;
`world-atmosphere.ts` owns the scene effect and disposal;
`EnvironmentControls.tsx` is shared by the walk/drive and FPS menus.

Rain is one line draw capped at 900 drops. A spatial grid of the district's
static collider footprints provides approximate shelter (12 m fallback roof
height where absent); this is not an indoor or architectural roof solver.
Festival bulbs use two instanced draws. Fireworks (`fireworks.ts`, for National Day and New Year, in every district) are one draw
of up to seven shells, moved entirely in the shader; they show only after dark.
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
