# Little India: the Serangoon plan, as built

Little India was rebuilt in December 2026 from the `serangoon` plan (`src/plans/little-india-serangoon.ts`). The owner
said on 2026-12-16 to build it end to end without a verdict on each level, and that ground used by the old arena may be
overwritten. It was built in stages that each play. The game reads `src/game/little-india-layout.ts`, never the plan.

Nothing here was drawn from a reference image: the layout and every building are from general knowledge of the area,
and `scene.userData.referenceFeatures` stays empty. Temple and mosque ornament is abstract. The older summary of the
district is in [HERITAGE-DISTRICTS.md](HERITAGE-DISTRICTS.md).

## The place

Serangoon Road runs on the slant from the south-west corner to the north-east, bending as it goes, as the real road
does. Before the rebuild the district was a grid of straight roads in a ring road, with one building in the middle of
each lawn, and its places were on the wrong sides of each other.

West of the road, from the south: **Tekka Centre**, which stands exactly where it did, with a forecourt of garland
stalls on the road and vegetable stalls along **Buffalo Road**; **Kerbau Road**, a walking street with the painted
villa on it; **Belilios Road**; the **temple** in a walled court with its gate tower on Serangoon Road; and **Race
Course Road** running behind all of it, with **Farrer Park field** beyond.

East of the road: the **Little India Arcade** opposite Tekka, two rows of shops across a roofed passage; **Campbell
Lane**, a walking street of flower stalls that ends at the **Indian Heritage Centre**; **Dunlop Street** with a mosque
in a walled court; **Kampong Kapor** church and its green, which keeps the practice range; **Rowell Road**'s back
lanes; and **Mustafa** on Syed Alwi Road, two blocks with a passage between them. **Clive Street** and **Jalan Besar**
run parallel to Serangoon Road, and **Sungei Road** closes the south with a planted verge where the canal is.

Every street has a row of two-storey shophouses down each side. Each house is a painted front between party walls
under a tiled roof, with a name board, shuttered windows upstairs and a shop window behind the five-foot way: the
ground floor is set back behind piers, so the front of every row is a covered walk. Plain rear blocks stand behind
the rows where there is room, and what is left between them is the back lanes.

## Stages

| Stage | What it covers | State |
|---|---|---|
| 1 | The streets, the ground, the shophouse rows, and the landmarks that moved | Built 2026-12-16 |
| 2 | Mustafa, the mosque, the church, the field, the arcade's passage, stalls, arches and trees | Built 2026-12-16 |
| 3 | Three 4 v 4 arenas and one 8 v 8 arena drawn from the place | Built 2026-12-16 |

### Stage 1: streets, rows and the landmarks that moved

The ring road and the grid are gone. Nineteen streets are laid as bent ribbons from the layout, with pavements, and
forty-seven rows of shophouses follow them. Tekka Centre stands where it did. The villa moved from beside Tekka to Kerbau
Road. The temple stayed in the north-west and turned to face Serangoon Road; it is a walled court now, where it was a
hall with a gateway in front. The heritage centre and Campbell Lane moved east of the road, and the arcade moved to
stand opposite Tekka. The spawn, the stamps (thirteen now), the sectors (twelve), the encounter spawns, the practice
range, the street props and both checkpoints moved with the ground: the Orchard checkpoint is at the west end of
Sungei Road and the Kampong Glam one at its east end.

### Stage 2: the new places and what stands in them

Mustafa, the Dunlop Street mosque, Kampong Kapor church, Farrer Park field with its pavilion, pitch and floodlights,
the arcade's glazed roof, its stalls and its shop windows, the garland sellers at Tekka and the temple, the flower
stalls and bunting of Campbell Lane, three festival arches over Serangoon Road, and the trees: rain trees round the
field, along the canal verge and by the temple, yellow rain trees round the green, tembusu by the heritage centre and
the church, and a verge of grass under street trees on Sungei Road, Jalan Besar and Race Course Road. All planting
is from the species kits. Paving is marked so that grass grows on the lawns and nowhere else.

### Where the build departs from the drawing

- **The canal is a planted verge with a low wall**, as drawn. There is no water in the district.
- **The lane behind the temple is wider than drawn.** The rear blocks of the Race Course Road row behind it were left
  out, so the lane has room for a Hardpoint ring.
- **The temple has four doors, not three.** A north door was added so that two teams starting north and south of the
  court each have a way in.
- **The arcade is two rows with a roofed passage and a cross passage**, as drawn, but its four quarters are the same
  shophouse as every other row, with shop windows in their back walls. It is not modelled on the real arcade's plan.
- **Mustafa is two plain blocks** with bands of blue glass, a covered walk on the street and a glazed bridge over the
  passage. It has no interior.
- **The mosque and the church are compressed stand-ins**: one hall each. The mosque has a gate between two small
  towers on Dunlop Street and a door to Dickson Road's back lane.
- **Kerbau Road's south side is one short row.** Buffalo Road's rows took the rest of the block between them.
- **Row ends are plain.** A row that stops at a side street shows a party wall there with two shuttered windows
  and a painted dado, not a shopfront. Rear blocks have doors, windows and the odd air-conditioner, and nothing else.
- **Sketch team starts are not wired to anything.** The sketch marks Tekka and Mustafa as starts; the district spawn
  is on Serangoon Road between Tekka and the arcade, and each arena has its own starts.
- **The two walks across the field and the green are paint on the grass**, with nothing along them.

### Not checked

Rendered from above and at eye level in a software renderer, by day, with shadows off. Not played, not seen at night,
not seen on a phone-sized screen, and the frame cost was not measured. Cars and bots have not been watched on the new
streets; the tests check that every street's centre line can be driven and that every stamp, anchor and checkpoint
can be reached from the spawn. Stages 1 and 2 were each checked with the district's own tests before they were
committed; the whole suite was run on stage 3.

## Arenas

Four, all fought through the place with no match-only cover (LEVEL-DESIGN principle 33). The old Campbell crossing
arena, six slabs between the heritage centre and the villa, is redrawn on the new ground under the same id.

- **Campbell Lane and the arcade** (`little-india-lanes`, 4 v 4). Three ways across between Serangoon Road and Clive
  Street: Campbell Lane with its flower stalls, two of them across the lane so it is walked as a weave; the arcade's
  roofed passage, with stalls down both walls and two kiosks in the middle; and Hastings Road. The cross passage
  through the arcade joins all three. One team starts on Serangoon Road, the other on Clive Street. The substation in
  the passage's east mouth fails at half time. Stations: the arcade's crossing, Campbell Lane, Hastings Road.
- **Temple court** (`little-india-temple`, 4 v 4). The walled court with a door in every side, the hall on pillars
  and the shrine inside it; the forecourt on Serangoon Road between the chariot house and the garland sellers'
  shelter; and the lane behind, with crates stacked either side of the back door. One team starts north of the
  court, the other south of it, each with a door of its own. The garland sellers' shelter comes down. Stations: the
  hall, the forecourt, the back lane, all three on the line from the gate to the back door.
- **Tekka Centre** (`little-india-tekka`, 4 v 4). Down the market hall from Buffalo Road to the apron under the
  gallery. Two cooked-food islands stand in the aisle and a kiosk closes the middle gap in each line of stalls, so
  the hall is crossed by its corners; the garland stalls on Serangoon Road are one flank and the west aisle the
  other. One team starts on Buffalo Road, the other on the apron. The taxi shelter on the apron comes down.
  Stations: the aisle between the islands, the Buffalo Road end, the gallery end.
- **Serangoon Road** (`little-india-serangoon`, 8 v 8). Tekka Centre and the arcade with the road between them. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

What was added to the district for them stands in the open world too: the kiosks and tables in the arcade, the two
stalls across Campbell Lane, the temple's north door, chariot house, shelter and crates, Tekka's islands, kiosks and
drinks stalls, the lock-up shops under its gallery, the taxi shelter, two vans on the apron and two lorries backed
across Serangoon Road.

### What the bots' matches showed

Bots' Hardpoint matches, six from slightly shifted starts and six more with the two teams' starts swapped:

| Arena | As drawn | Starts swapped |
|---|---|---|
| Campbell Lane and the arcade | Bravo 6, Alpha 0 | Bravo 4, Alpha 2 |
| Temple court | Bravo 6, Alpha 0 | Bravo 6, Alpha 0 |
| Tekka Centre | Bravo 3, Alpha 2, one drawn | Bravo 5, Alpha 1 |
| Serangoon Road | 3 each | 3 each |

Bots' Bravo team wins most matches on the three small arenas whichever end it starts from, as it does on two of
Yishun's. So the numbers say neither end of any of them is the winning end, and they say nothing about whether the
two ends are fair for people. The large arena split evenly both ways.

A ring was held for about half of its two minutes on most of them. The weakest are Hastings Road in the first arena
(about a third), the aisle between Tekka's islands (a quarter to a third) and the ring on Serangoon Road in the large
arena (about a quarter): that one is on an open road between two lorries, and bots trade shots across it more than
they stand in it. Bots-only Team Deathmatch, first two minutes: eight to fourteen kills on the small arenas, with
the first between fifteen and forty seconds in; eighteen to twenty-six on the large one, the first inside half a
minute.

What the matches changed:

- **Tekka ran east to west at first**, with all three rings the same distance from both teams. The rings stood empty
  most of the time: both teams reached each one together across an open hall and traded shots. It runs north to
  south now, the islands and kiosks went in, and each team has a ring nearer to it.
- **The large arena had its teams at the two ends at first**, on Race Course Road's side of Tekka and on Clive
  Street. After two minutes the team from Tekka's side had not scored and up to six bots had not fired. The teams
  start along its two long sides now and meet all the way across.
- **The temple's starts moved four metres towards the court**: from where they were first drawn, one team had no
  kill after two minutes in the match the tests play.
- **The lorries on Serangoon Road are backed across it**, one from each kerb. Parked along the kerb they hid nothing.

### Not checked

Nobody has played any of them by hand. The automated checks pass for all four: every ring is clear, every start is
clear and can reach every ring, each event resolves against the scene, and bots play whole matches on each. They
have not been rendered with their stations in place, and the gallery over Tekka's apron was not looked at as a
firing position.

## What the build taught

- **Two pieces of different paint that overlap must not share a top or a bottom.** Where a row bends, the last house
  of one stretch runs into the first of the next. With every house the same height, `surface-ownership` cut each of
  them, and each rear block, out of its batch: sixty draws. House heights now step fourteen centimetres from one to
  the next, and rear blocks twelve.
- **A gap behind a bend is closed with a turned box, not an extruded wedge.** A wedge is a mesh of its own; a box in
  the party walls' paint joins their batch.
- **A row laid by rule needs its corners checked by hand.** The rows were set out by walking each street and keeping
  whatever length of frontage was clear of the other streets, the landmarks and the rows already placed. That fills
  blocks well and leaves the awkward ground at junctions empty.

## Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Serangoon Road, the busy main road, has grey kerbs
and a granite footway in front of its five-foot ways, as do Dunlop Street and Dickson Road. Race Course Road and
Jalan Besar have grey kerbs and concrete, and keep their grass verges and trees beside Tekka and the green. Sungei
Road, Syed Alwi Road, Clive Street, Buffalo Road, Belilios Road, Hastings Road and the two Weld Roads have painted
kerbs and plain concrete. No street has a hedge: the five-foot ways come out close to the kerb.

Kerbau Road, Campbell Lane, Rotan Lane, Rowell Road and the park's paths are walks and stay at pavement level. Eight
zebras with dropped kerbs: two on Serangoon Road (between Tekka and the arcade, and where Rotan Lane comes out), Kerbau
Road and Rotan Lane onto Race Course Road, Campbell Lane onto Clive Street by the heritage centre, Rowell Road onto
Clive Street and Jalan Besar, and Syed Alwi Road at Mustafa. Hastings Road's east end now meets Clive Street three
metres further south, so the arcade's five-foot way no longer runs out over it. The two lorries on Serangoon Road
stand on the sunken road. A control point needs level ground round it and a few metres either side, which a street
a kerb down cannot give: the Serangoon Road control point moved onto Tekka's forecourt beside the road, and Hastings
Road's onto the pavement on the arcade's side.
