# Roads into the next district

Districts used to be joined by checkpoints: press T and you were somewhere else, often on a side that made no sense. The
owner asked on 2026-12-24 for links one can walk or drive through. Since 2026-12-25 every link but the Ubin ferry is one. What was decided:

- How a link is made follows how far apart the two places are: neighbours share a road, places further apart a tunnel, a
  train or a boat. A good share of them are open to the sky.
- Links that make no sense may be removed or moved to another district.
- Enemies do not follow through a passage.
- New passages are built straight into the game and the owner reviews them there, not on the review board.

| Link | How it is crossed |
| --- | --- |
| HarbourFront and Sentosa | The boardwalk, on foot, by car or by helicopter |
| Bukit Timah and Toa Payoh | A planted road with a bend on each side of the border: Rifle Range Road becomes Jalan Toa Payoh |
| HarbourFront and Queenstown | A planted road: Mount Faber Road runs north over the hill's shoulder and becomes Strathmore Avenue, past Mei Ling Street |
| Toa Payoh and Bishan | A planted road: Toa Payoh Lorong 4 becomes Toa Payoh Rise and ends at Braddell Road |
| Upper Thomson and Bishan | A planted road: Bright Hill Drive becomes Sin Ming Avenue |
| Upper Thomson and Yishun | A planted road: Upper Thomson Road becomes Khatib's road |
| Upper Thomson and Woodlands | A planted road: Old Upper Thomson Road becomes Woodlands Square |
| Upper Thomson and Punggol | A planted road: Sin Ming Avenue becomes Edgefield Plains |
| Woodlands and Yishun | A planted road: Woodlands Avenue 3 becomes Gambas Avenue and ends at Yishun's ring road |
| Punggol and Woodlands | A planted road: Punggol Central becomes Woodlands Avenue 5 |
| Jurong Lake and Tuas | A planted road: Boon Lay Way becomes Pioneer Road |
| Punggol and Changi | A planted road: Punggol Central becomes Loyang Way, which joins Loyang Avenue |
| Tampines and Changi | A planted road: Tampines Street 82 becomes Loyang Avenue |
| Geylang and Tampines | A planted road: Sims Avenue becomes Tampines Street 82 |
| Geylang and Changi | A planted road: Geylang Road becomes Upper Changi Road and ends at the airport's cargo road |
| Geylang and Katong | Joo Chiat Road runs on, between shophouses, with a short bank on each side |
| Katong and Changi | A planted road: East Coast Road becomes Xilin Avenue |
| Little India and Kampong Glam | A planted road: Sungei Road becomes North Bridge Road |
| Kampong Glam and Geylang | North Bridge Road becomes Geylang Road on its bridge over the Kallang River |
| Kampong Glam and Chinatown | A planted road: Middle Road becomes Chinatown's South Bridge Road |
| Orchard and Little India | A planted road: Selegie Road becomes Sungei Road |
| Orchard and Chinatown | A planted road: Bras Basah Road becomes New Bridge Road |
| Orchard and Toa Payoh | A planted road: Scotts Road's street becomes Toa Payoh Lorong 4 |
| Orchard and Botanic Gardens | A planted road: Orchard Boulevard becomes Nassim Road and ends at Cluny Road |
| Bukit Timah and Botanic Gardens | A planted road: Sixth Avenue becomes Adam Road and ends at Bukit Timah Road |
| Bukit Timah and Queenstown | A planted road: Jalan Anak Bukit becomes Margaret Drive, 6 m up Queenstown's hill |
| Jurong Lake and Queenstown | A planted road: Jurong Gateway Road becomes Commonwealth Drive, 9.6 m up the hill |
| Queenstown and Raffles Place | A planted road: Alexandra Road becomes Chulia Street |
| Raffles Place and Chinatown | South Bridge Road runs on |
| Raffles Place and Marina Bay | A planted road: Marina Boulevard leaves Shenton Way past the park and ends at Marina's ring road |
| Changi and Pulau Ubin | The bumboat, with T: it is an island |

The road between Bukit Timah and Toa Payoh is authored for the game. The two districts do not touch in Singapore and no
such road exists. The one between HarbourFront and Queenstown is authored too: Mount Faber Road and Strathmore Avenue are
real names, placed loosely, and do not meet.

Every link leaves over one side and arrives on the opposite one: out of the east, in from the west. On 2026-12-24 the
eight that did not were moved, still as checkpoints: Botanic Gardens to Bukit Timah and to Orchard, Changi to Geylang and
to Katong, HarbourFront to Queenstown, Marina Bay to Raffles Place, Orchard to Toa Payoh, and Punggol to Upper Thomson.
Kampong Glam to Changi was taken out because the two are nowhere near each other, and Orchard to Upper Thomson because
Toa Payoh lies between them. `world-zones.test.ts` holds every later link to it.

## How a road crosses

The next district is built and waiting before the border is reached ([PROJECT-GUIDE.md](PROJECT-GUIDE.md), "Walking into
the next district"). What is left is that the picture must not change at the crossing:

- **One road.** Both districts' streets are as wide as each other at the border and run straight over it for a few metres.
  Each comes from its own width to the agreed one between 34 and 10 m from the border (`roads-out.ts`, `halfWidth`). Their
  broken white lines are counted from the border, so they are in step (`centreDashes`). The kerb's paint, the verge and the
  footway may change there, as they do in life where one road becomes another.
- **A bend on each side**, or a street across the road's end, between planted banks with trees on them, so that neither
  district is seen from inside the other.
- **Each side draws the other.** Past its edge a district draws the first 72 m of the neighbour's real road, from the
  neighbour's own street data, with its banks, its sign, its trees near the road where they stand and plain blocks for its
  tall buildings. The trees and blocks are read off the built district into `passage-views.ts` by
  `node scripts/passage-views.mjs`. `src/game/district-passages.ts` makes both halves with the same code, so they agree. Nobody can walk on the far
  half before crossing, and it takes no part in shots or cover.
- **Two roads out of the same side** share the view beyond it: a building or tree of a neighbour is drawn only where it is
  closer to that neighbour's border than to the other's, or it would stand on the other road.
- The district's own ground and its edge scenery stop where the passage begins.

## On a hillside

A border may have a `level`: how high the ground is there in that district (`world-zones.ts`). Queenstown's two northern
borders are 6 and 9.6 m up its hill, while the districts beyond are flat. Whoever crosses, on foot, in a car or in the
air, is moved up or down by the difference (`borderRise`), so they stand on the same road; the banks, the sign and the far
half are drawn at the near side's level. The hill itself is levelled for a stretch across the road (`WAYS_OUT`,
`queenstown-terrain.ts`), or the road would tilt at the border.

## Over a river

Geylang's edge lies in the Kallang River, so its end has a `bridge` in place of banks: the far half then has the river's
water and the bridge's two parapets. The shophouses and a short bank in Kampong Glam hide what lies beyond.

## The shore across the water

From Sentosa's boardwalk and beaches one sees HarbourFront as it stands, and from HarbourFront the island: `far-shore.ts`
draws a still copy of the neighbour where it really lies. It stops nothing, throws no shadow and is not there for the match
host. Whoever and whatever is in it stands still; the cable cabins and Sentosa's train, which move, are left out.

The copy is baked from the district as built, with what no lookout can see left out (`far-shores.ts` lists the lookouts and
what is cut away), into a file for each side in `src/game/far-shores/`, about 100 KB and 200 KB. A district fetches the one
it looks at before it is built, and is built without it when it cannot be had. Boxes and faces of one plain finish are one
draw; a building keeps its own so that its windows light at night. Phones get a third of its trees.

**When it is baked again.** Each file holds a fingerprint of the district it came from: its shapes to the centimetre, their
finishes, its signs and where its trees stand, and how it is looked at and stored. `pnpm build` builds each district,
compares, and bakes only what differs. An unchanged district takes about 2 seconds, one baked again 10 to 13. What a build
bakes has to be committed, or every later build does it again; `pnpm bake:far-shores` does the same by hand, and `--all`
bakes everything. A change behind another building counts too, since only the slow looking could tell that it is hidden.

**By shape or by name.** Buildings and ground are stored by shape: the copy is as old as its bake. Trees are stored by name:
which species, where and how tall, and the game plants its present model there, so that a redrawn tree needs no bake and
shows at once. Benches, bins, lamps, posts and street signs are not stored at all. From over the water they were about one
part in a hundred of the copy, and a common prop would otherwise have every shore baked again whenever it was redrawn. Where
a neighbour is seen close to, as down a road, they would be missed: store them by name there, as the trees are, with the
prop's kind, place and turn, and draw them from the kit that district uses (`createStreetPropKit`, `buildStreetFixtures`).
The owner likes this way of keeping props up to date (2026-12-24).

What spans the water belongs to neither side: `strait-links.ts` holds the cable car's line and the Sentosa Express's beam,
and both districts draw them whole from there. Before 2026-12-24 the two beams were 70 m apart and at different heights.

## Adding one

1. In `world-zones.ts`, give both gateways a `border` 3 m inside the edge, with arrivals just inside it, and call them
   "Road to ...". In `roads-out.ts`, give the pair a width between the two streets' own.
2. In both layouts, run a street out over the border along the x or the z axis, straight for about 7 m either side, with a
   bend of more than 4 m within its banks, and on some 30 m past the edge. Give its finish `outs: [roadOut('<gateway>')]`.
3. In `passages.ts`, add an end for each: the street and where the banks run on each side, with a gap for a side road. Add
   the district's streets and colours to `DISTRICTS` if it is new there.
   Where the ground is not at 0, give the border its `level`.
4. Keep the scene's own trees and furniture off the banks with `clearOfPassages`.
5. Give both scene builders steps (`regions.ts`, `steps`), or the game stops for a moment while the far side is made.
6. Run `node scripts/passage-views.mjs` for what is seen over the banks, and again whenever a district changes near its road.
7. Look from the border both ways, from both districts, and compare. `passages.test.ts`, `world-border.test.ts` and
   `vehicle-crossing.test.ts` cover every border by themselves.
8. The banks may cover a supply spot, a parking place or the practice helicopter: run `zone-sectors.test.ts`,
   `range-field.test.ts` and `fps-districts.test.ts`, move what they name, then `node scripts/cast-map-index.mjs`.

What does not match yet: lamps and small street furniture past the border appear only once it is crossed, and the far
blocks are plain shapes.
