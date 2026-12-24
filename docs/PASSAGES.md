# Roads into the next district

Most districts are joined by checkpoints: press T and you are somewhere else, often on a side that makes no sense. The
owner asked on 2026-12-24 for links one can walk or drive through. What was decided:

- How a link is made follows how far apart the two places are: neighbours share a road, places further apart a tunnel, a
  train or a boat. A good share of them are open to the sky.
- Links that make no sense may be removed or moved to another district.
- Enemies do not follow through a passage.
- New passages are built straight into the game and the owner reviews them there, not on the review board.

| Link | How it is crossed |
| --- | --- |
| HarbourFront and Sentosa | The boardwalk, on foot, by car or by helicopter |
| Bukit Timah and Toa Payoh | A planted road with a bend on each side of the border: Rifle Range Road becomes Jalan Toa Payoh |
| Everything else | Still a checkpoint |

The road between Bukit Timah and Toa Payoh is authored for the game. The two districts do not touch in Singapore and no
such road exists.

Every link leaves over one side and arrives on the opposite one: out of the east, in from the west. On 2026-12-24 the
eight that did not were moved, still as checkpoints: Botanic Gardens to Bukit Timah and to Orchard, Changi to Geylang and
to Katong, HarbourFront to Queenstown, Marina Bay to Raffles Place, Orchard to Toa Payoh, and Punggol to Upper Thomson.
Kampong Glam to Changi was taken out because the two are nowhere near each other, and Orchard to Upper Thomson because
Toa Payoh lies between them. `world-zones.test.ts` holds every later link to it.

## How a road crosses

The next district is built and waiting before the border is reached ([PROJECT-GUIDE.md](PROJECT-GUIDE.md), "Walking into
the next district"). What is left is that the picture must not change at the crossing:

- **One road.** Both districts' streets have the same width, verge, footway and kerb there, and run straight over the
  border for a few metres. Their broken white lines are in step.
- **A bend on each side**, between planted banks with trees on them, so that neither district is seen from inside the
  other.
- **Each side draws the other.** Past its edge a district draws the first 72 m of the neighbour's real road, from the
  neighbour's own street data, with its banks, its sign, the trees behind them and plain blocks where its tall buildings
  stand. `src/game/district-passages.ts` makes both halves with the same code, so they agree. Nobody can walk on the far
  half before crossing, and it takes no part in shots or cover.
- The district's own ground and its edge scenery stop where the passage begins.

## Adding one

1. In both layouts, run a street out over the border along the x or the z axis: the same width and finish, straight for
   about 7 m either side, a bend of more than 4 m within its banks, and on to 285 m or so past the edge. Its points are
   counted from its start, so shift the start until the dashes meet (`passages.test.ts` says by how much they miss).
2. In `world-zones.ts`, give both gateways a `border` 3 m inside the edge, with arrivals just inside it, and call them
   "Road to ...".
3. In `passages.ts`, add an end for each: the street, where the banks run on each side (a gap for a side road), the tall
   things seen over them and the trees near the far end. Add the district to `DISTRICTS` if it is new there.
4. Keep the scene's own trees and furniture off the banks with `clearOfPassages`.
5. Give both scene builders steps (`regions.ts`, `steps`), or the game stops for a moment while the far side is made.
6. Look from the border both ways, from both districts, and compare. `passages.test.ts`, `world-border.test.ts` and
   `vehicle-crossing.test.ts` cover every border by themselves.

What does not match yet: lamps and small street furniture past the border appear only once it is crossed, and the far
blocks are plain shapes.
