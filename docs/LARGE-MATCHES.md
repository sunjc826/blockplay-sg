# Large matches: 8 v 8

Status: **the first arena is built** (2026-12-14). The owner chose eight a side
over the ten this design first proposed, asked for the Marina Bay arena first so
it could be played, and agreed to cap people and fill with bots. The design
below is kept as first written, with ten a side; [What is built](#what-is-built)
is what the game does today.

## What is built

**Marina Bay · Bayfront** (`marina-bayfront`): Sands forecourt and Garden
pavilions joined by the promenade between them, x -88 to 103, z -61 to 117. The
bay lies in its north-west quarter and there are two ways round it: the
sheltered one through the Sands strip, and the open one over the Helix Bridge
and down Raffles Quay (see "The west quay" below). One team starts at
the museum end, the other at the gardens' west edge. Choose it in the menu under
Marina Bay, on the district's map, where it is the dashed outline round the two
small arenas.

| | Small | Large, as built |
| --- | --- | --- |
| Team Deathmatch | 4 v 4, first to 30, 5 minutes | 8 v 8, first to 75, 8 minutes |
| Free for All | first to 15, 3 minutes | 16 players, first to 25, 5 minutes |
| Hardpoint | 4 v 4, one station, first to 200, 6 minutes | 8 v 8, **otherwise unchanged**: one station live, three in the rotation |

- An arena marked `size: 'large'` gets these from `matchRules` in
  `arena-match.ts`; the simulation, the snapshot check, the announcer, the HUD
  and the menu all ask it. Every other arena plays as before.
- Both of the district's events run here: the rain tree at 40% of the match and
  the cannonball at 60%.
- Bots fill every seat a person does not take. Nothing new limits people: the
  rooms' existing limit of four still applies, which is under the agreed eight.
- Free for All (and the weapon ladder) starts with fifteen bots beside a lone
  player, and in a room with one fewer for each other person already in it
  (`startingBots`). Until 2026-12-27 the host stopped at six whatever the menu said.

Not built from the design: two live Hardpoint stations, squads, start areas
and a forward start (each team has eight fixed starts), the map marking recent
shots, and a large arena in any district but Marina Bay, Orchard, Raffles Place, Queenstown, Chinatown and Yishun.

**Orchard · Mall belt** (`orchard-belt`, 2026-12-15): ION Orchard and Wisma
Atria with Orchard Link between them, the boulevard along their fronts and the
yards behind, x -162 to 62, z -30 to 108. Both malls are open on the ground
with two gallery floors each, and a bridge joins the galleries over the lane.
One team starts on Paterson Road, the other in the service lane east of Wisma.
The Wisma crossing arena is its east end, and the boulevard floods at half
time as it does there. Bots have played it in tests; nobody has by hand, and
its ends have not been judged for fairness.

**Raffles Place · Riverfront** (`raffles-riverfront`, 2026-12-15): from the river
landing and the quay, through the square and its lawns, to Market Street and
the station, between Cecil Street's kerb and Battery Road, x -64 to 96, z -104
to 64. One team starts on the quay, the other on Market Street. The Exchange
square arena is its middle, and the square's rain tree falls at half time as
it does there. The automated checks pass (clear rings, safe connected starts,
the event) and bots play a whole Free for All match on it in tests; no team
match has been run on it by bots or by hand, and its ends have not been judged
for fairness.

**Queenstown · Stirling and town centre** (`queenstown-stirling`, 2026-12-15):
the two Stirling slab blocks on their terraces, Margaret Drive, the community
garden and the town centre, x -116 to 137, z -116 to 5. The blocks' void decks
and their two access galleries are open, with stairs at each end, and the
terraces stand three and six metres up the hill. One team starts at the west
end of the terraces, the other under the cinema's colonnade on Queen's
Crescent. The Town centre arena is its east end, and the rain tree by the
ball court comes down at half time as it does there. Bots have played it in
tests; nobody has by hand. Each team's nearest station is the one it holds
most (the void deck for the west, the ball court for the east), as on the
other large arenas.

**Chinatown · Pagoda to Sago** (`chinatown-lanes`, 2026-12-15): from Pagoda
Street to Sago Street and from Trengganu Street to South Bridge Road, x -66 to
142, z -31 to 122, the box the Chinatown ground plan session first suggested.
Smith Street is its south-west quarter and Sri Mariamman its north-east; Temple
Street, the back lane and the east end of the food street, now with stalls
and tables, run between them. One team starts on Trengganu Street, the other
on South Bridge Road. Both of the district's arena events run here: the food
street's roof comes down at 40% of the match and the tree across Pagoda Street
at 60%. Bots have played it in tests; nobody has by hand. Its first ring is on
Temple Street a little west of the back lane: with it on the back lane itself,
the team from South Bridge Road won every bots' Hardpoint match; here the two
teams split six matches three each.

**Yishun · Town centre** (`yishun-town`, 2026-12-15): from the west end of
Northpoint's forecourt to the apron east of the bus interchange, with Ring
Road down its south side, x -129 to 99.5, z -112 to -34. The Northpoint night
market arena is its west end and the Bus interchange arena its east; Avenue 2,
the covered walk and the station yard lie between. One team starts at the
forecourt's west end, the other on the apron. Both of those arenas' events run
here: the night market's food tent comes down at 40% of the match and the
rain tree across Avenue 2 at 60%. Bots have played it in tests; nobody has by
hand. In six bots' Hardpoint matches the east won four and the west two;
each team holds the ring at its own end and the one on Avenue 2, an open road,
stands empty most of its minute.

**Little India · Serangoon Road** (`little-india-serangoon`, 2026-12-16): Tekka
Centre and the Little India Arcade with Serangoon Road between them, x -220 to
12, z 40 to 150. The Tekka Centre arena is its west end and the Campbell Lane
and arcade arena its east. Unlike the others, the teams start along its two
long sides, one on Buffalo Road and Campbell Lane and the other on the apron
and Hastings Road: with a team at each end, the bots from Tekka's side had not
scored after two minutes and several had not fired. Both of the small arenas'
events run here: the substation in the arcade's passage fails at 40% of the
match and the taxi shelter on Tekka's apron comes down at 60%. Bots have
played it in tests; nobody has by hand. In twelve bots' Hardpoint matches, six
with the starts swapped, the teams won three each both ways. The ring on
Serangoon Road, between two lorries backed across it, is held about a quarter
of its two minutes; the rings in Tekka's aisle and at the arcade's crossing
are held well over half.

**Geylang · Geylang Road** (`geylang-road`, 2026-12-16): Geylang Road from
Lorong 14 to Lorong 24A with the shophouses' five-foot ways down both sides,
the mosque's forecourt and court, the kopitiam on the Aljunied Road corner and
the temple's forecourt and court, x -100 to 97, z -24 to 102. The teams start
at the two ends of the road. The rings are in the kopitiam, in the temple's
forecourt and in the mosque's, so each team has one at its own end. It has
two events of its own: the awning in front of the kopitiam comes down at 40%
of the match and a rain tree by the temple's wall falls across the road at
60%. Bots have played it in tests; nobody has by hand. In eight bots'
Hardpoint matches, four with the starts swapped, the bots' Bravo team won all
four as drawn and two of four swapped. The team whose own ring comes up
second in the order wins more: with the mosque's ring second the team at
the mosque's end won fourteen of sixteen
([GEYLANG.md](GEYLANG.md), "What the bots' matches showed"). The end rings are
held well over half their two minutes, by the team whose end it is, and the
kopitiam's a third. Its patrol points keep to the road and the forecourts.

**Tampines · Town centre** (`tampines-central`, 2026-12-16): the town centre
between Avenue 4 and Central 1, x -12 to 190, z 10 to 116: Century Square and
the way through it, the bus interchange, the town square, Tampines Mall and the
station's concourse under the viaduct. The teams start along the two long
sides, as on Serangoon Road: one on the Hub's side of Avenue 5, the other on
the walk south of the station. They come in through the bus bays, the gaps
beside the malls and under the viaduct. The rings are in the middle of the
square between the hoarding and the kiosks, at the square's east end by
Tampines Mall's door, and at its west end by Century Square's glass drum. It
has two events of its own: the event tent on the square comes down at 40% of
the match and a rain tree by the mall's door falls across the square at 60%.
Bots have played it in tests; nobody has by hand. In twelve bots' Hardpoint
matches, six with the starts swapped, the team from the avenue won eight and
the bots' Bravo team ten ([TAMPINES.md](TAMPINES.md#arenas)). Each ring is held
for a third to two thirds of its two minutes. It was first drawn with a team
at each end, behind the two malls: the team behind Tampines Mall stood against
its wall, which has no way through, and up to six of its bots never fired.

**Bishan · River park** (`bishan-river`, 2026-12-19): Bishan-Ang Mo Kio Park
between Marymount Road and Bishan Road, x -128 to 128, z -106 to 14: both
banks, with the river bending down the arena's length. The river is a valley
you walk down into and wade anywhere, and it is crossed dry by two footbridges
and two lines of stepping stones. The oval pavilion, the peninsula's shelter,
the playground, the café and its terrace, the riverside steps, boulders on the
banks and the park's trees are the cover. One team starts on the north bank at
each end, by the pavilion and by Bishan Road. The rings are in the middle, the
same distance from both: at the bend, where the park connector is squeezed
between the river and Avenue 1, on the peninsula inside the bend, and on the
playground lawn. It has two events of its own: a rain tree falls across the
connector at the bend at 40% of the match and the shelter on the playground
lawn comes down at 60%. Bots have played it in tests; nobody has by hand. In
six bots' Hardpoint matches, three with the starts swapped, Bravo won five
([BISHAN.md](BISHAN.md#arenas)), which is the factions' weapons; the bend's
ring was held two fifths of its two minutes, the peninsula's three fifths and
the playground lawn's seven tenths. Cover put on one side of the bend only made
the other side's team win every match, so it is the same on both sides now.
Trees are kept off the two lawns where the teams start.

**Punggol · Waterway** (`punggol-waterway`, 2026-12-19): My Waterway between
Punggol Road and the LRT, x -104 to 110, z -124 to 34: both banks, with
Waterway Point and the town square on the south one. Nobody goes into the
water. Three footways cross it inside the arena: the Kelong Bridge with its
hut, the Adventure Bridge off the town square and the deck under the viaduct.
The mall is two galleries round a court with two ways through at the ground,
and steps up from the square and the court. SAFRA, the station, a block of
flats on the north bank, the promenades' shelters and benches and the trees
are the rest of the cover. Both teams start on the south bank, one on the
lawn north of SAFRA by the Kelong Bridge's landing and one between Punggol
Walk and the viaduct by the deck under it, so each has a way over at hand and
the Adventure Bridge is between them. The rings are in the middle, about the
same distance from both: on the town square, in front of the pavilion at the
Adventure Bridge's north landing, and in the mall's court. It has two events
of its own: a rain tree falls across the north promenade at 40% of the match
and the event tent in the mall's court comes down at 60%. Bots have played it
in tests; nobody has by hand. In six bots' Hardpoint matches, three with the starts swapped, Bravo won four
and Alpha two ([PUNGGOL.md](PUNGGOL.md#arenas)); the town square's ring was
held three fifths to seven tenths of its two minutes, the mall's court three
fifths to two thirds and the north bank's two fifths. The first starts were
by Punggol Road and beyond the station, over a hundred metres from every
ring, and matches ran out of time with the rings mostly empty. The north
bank's ring was first on open lawn and held a fifth of the time; a pavilion
and two seat walls at the bridge's landing doubled that, and it is still the
weakest, because either team has to cross a bridge to reach it. Trees are
kept off the two strips where the teams start.

**HarbourFront · VivoCity** (`harbourfront-vivocity`, 2026-12-22): the mall
and the ground round it, x -10 to 122, z -2 to 136. VivoCity is two galleries
of shops round an open court, with a way through at the ground on all four
sides, a stair up from the court, a flight across it to the second gallery
and another to the Sky Park on the roof. Steps go up from the promenade to
the waterfront balcony, and a long stair climbs the east face from the taxi
stand to the roof. The court's planters, kiosk, cart, seat walls and palms,
the two cars and the posts under the drop-off's roof, the taxi stand's
shelter, queue rail and taxis, the station's entrance, the colonnade and the
café tables under the pergola are the rest of the cover. One team starts on
the mall's forecourt on Telok Blangah Road and the other on the promenade
under the pergola, about fifty-five metres from the line of rings. The rings
are in a row half way between them: under the drop-off on HarbourFront Place,
in the mall's court and at the taxi stand. It has two events of its own, both on the
line of rings: the awning beside the taxi stand comes down at 40% of the
match and the event tent in the court at 60%. Bots have
played it in tests; nobody has by hand. Results are in
[HARBOURFRONT.md](HARBOURFRONT.md#arenas). Trees are kept off the strips
where the teams start.

**Changi · Jewel** (`changi-jewel`, 2026-12-22): Jewel and its plazas, x -146
to 4, z 6 to 150. Under the dome is the forest valley: four planted terraces
between the four approaches, the stepped basin under the Rain Vortex in the
middle, kiosks by each door, and two galleries round the valley with a stair
up from its floor on the west and the east and a flight across it between
the galleries each way. Outside the west and east doors are the plazas under
the link bridges and the Skytrain's beam, and outside the south door the
control tower's court with its planters, seat walls and flags. One team
starts on the west plaza and the other on the east, sixty to a hundred
metres from the rings. The rings are in a row half way between them: under
the north gallery, in the valley south of the basin and on the tower's court.
It has two events of its own: the event tent inside the north door comes
down at 40% of the match and the shelter on the tower's court at 60%. The
link bridges run on past the arena's edge to the terminals. Bots have played
it in tests; nobody has by hand. Results are in
[CHANGI.md](CHANGI.md#arenas). Trees are kept off the strips where the teams
start.

**Changi · Airport station** (`changi-station`, 2026-12-26): the station
under the ground and the court over it, x -138 to -2, z 146 to 212. It is
fought on three floors: the glass hall and the tower's forecourt on the
street, the two ticket halls with the bridge and the gallery between them,
and the platform with a train to walk through on one side and a shut track on
the other ([CHANGI.md](CHANGI.md#the-station)). The two halves mirror each
other, so each side has the same ways down. One team starts in the west
ticket hall and the other in the east. The rings are one to a floor: on the
bridge, on the platform under it and on the forecourt. The two shelters on
the forecourt come down, at 40% and 60% of the match. Bots have played it in
tests; nobody has by hand.

**Upper Thomson · Thomson Plaza** (`thomson-plaza`, 2026-12-22): Thomson Plaza
and Shunfu Mart, x 40 to 160, z -94 to 74. The plaza is four blocks of shops
with two arcades through it at the ground that cross in an atrium under a
glass lantern; a kiosk, an escalator's foot and planters stand in the atrium
and a shop kiosk in each arm, off its middle. West of it is the forecourt on
Upper Thomson Road, with the station's entrance, the taxi shelter and trees in
planters; east of it the loading bay, with a dock under a canopy, two lorries
and bins. The south door has a canopy and raised planters, and across Bright
Hill Drive is the hawker centre: one roof on columns, stalls along the north
side and across both ends, tables either side of an aisle. One team starts
along Upper Thomson Road's side and the other along Sin Ming Road's, fifty to
a hundred metres from the rings. The rings are in a row half way between
them: in the atrium, at the south door and in the hawker hall's aisle. It has
two events of its own: the event tent on the south forecourt comes down at
40% of the match and a rain tree by the south door at 60%. The plaza's upper
floors are not entered. Bots have played it in tests; nobody has by hand.
Results are in [UPPER-THOMSON.md](UPPER-THOMSON.md#arenas). Trees are kept off
the strips where the teams start.

**Bukit Timah · The hill** (`timah-hill`, 2026-12-22): Bukit Timah Hill on its
own ground, x -14 to 134, z -192 to -42. The summit is thirty-four metres over
the town; the teams start about fourteen metres up, one on Summit Road by its
first shelter and the other on the Cave Path by its own, about fifty metres
either side of the summit. Summit Road winds up to it and the summit steps go
straight; the Cave Path, the South View Path and the Jungle Fall Path come in
from the east, the south and the north, and four more paths go round the hill
half way up between the two starts and a clearing on each shoulder. The rings
are in a row across the hill: on the summit's clearing, which has the summit
stone, the trig pillar and a steel shelter, and on the two clearings. Off the
paths it is forest: trunks stop a round and nobody sees far. Its event is the
summit's shelter, which comes down half way through the match. Bots find their
way by the points along the paths, since a straight walk through the trees
meets a trunk. Bots have played it in tests; nobody has by hand. Results are in
[BUKIT-TIMAH.md](BUKIT-TIMAH.md#arenas). Trees are kept off the clearings and
the stretches of path where the teams start.

**Sentosa · Imbiah** (`sentosa-imbiah`, 2026-12-23): Imbiah's wooded hill, x
-136 to 24, z -98 to 58, twenty-six metres over the beach at its summit. The
rings are in a row across it: under the cable car station's open platform on
the north-east shoulder, on the summit's clearing beside the lookout deck, and
at the luge's start on the south-west shoulder. One team starts by the nature
trail's shelter on the west and the other on the terrace over the beach on the
east, each about fifty-five metres from the summit. The nature trail, the
hilltop walk, Imbiah Road, the steps, the beach trail and the Dragon Trail join
them. Off the paths it is forest, and trunks stop a round. The station's
pillars and hut, the lookout's posts, the shelters, the luge carts and
the planters are the rest of the cover. Its event is a steel shade on the
summit, which comes down a little after half way. Bots have played it in tests;
nobody has by hand. Results are in [SENTOSA.md](SENTOSA.md#arenas).

**Tuas · Shipyard** (`tuas-shipyard`, 2026-12-23): the shipyard round the dry
dock, x 82 to 250, z 57 to 193. The rings are in a row down its middle: in the
plate yard north of the dock, on the dock's floor under the ship, and on the
floor beyond her bow. The docksides stand four metres over the floor on both
sides, with stairs from the yard and down to the floor at each end, a way
through under them amidships, and gangways across to the ship's deck. One team
starts by the slipway and the other east of the fabrication hall, each about
seventy metres from the ship. Plate and pipe in racks, loose boxes, the keel
blocks, the staging and the hall's half-built sections are the cover. The awning
at the dock's mouth comes down first and the welders' shelter at its far end
later. It is the large arena the pilot table below had down for the container
yard and the quay: the yard stays a small arena. Bots have played it in tests;
nobody has by hand. Results are in [TUAS.md](TUAS.md#arenas).

**Botanic Gardens · Palm Valley** (`gardens-palm-valley`, 2026-12-23): the
valley from the Orchid Garden's lowest terrace to the edge of the rain forest,
x -92 to 132, z -126 to 32. The rings are in a row across its middle: the Orchid
Garden's court, the lawn among the palm beds, and a glade under the first big
trees. One team starts on Orchid Plaza at the head of the valley and the other at
the top of Symphony Lawn, each about sixty metres from that row and strung out
across the width. Stone beds of palms, the low wall along the valley's step,
outcrops, folds in the lawn, the terraces' parapets and screens and the forest's
trunks are the cover. Burkill Hall's hill looks down on one end and the canopy
walk's lookout on the other. The shelter on the east lawn comes down a little
after half way. Bots have played it in tests; nobody has by hand. Results are in
[BOTANIC-GARDENS.md](BOTANIC-GARDENS.md#arenas).

**Pulau Ubin · Kampong lanes** (`ubin-kampong`, 2026-12-23): the kampong
between Pekan Quarry and the old plantation, x -104 to 112, z -40 to 84. The
rings are one behind another up its middle: at the well among the houses, on
the path through the fruit trees above it, and in the clearing under Puaka
Hill. One team starts over the small quarry and the other in the durian trees by
the field, each about eighty metres from that line and strung out along it. The
houses can be walked through, in at the verandah and out at the back, the
ground rises and dips by three metres, and the lanes bend round it. Zinc and
paling fences, hedges, bean rows, firewood, wells and the houses' stilts are the
cover. The fruit shed on the orchard path comes down a little after half way.
Bots have played it in tests; nobody has by hand. Results are in
[PULAU-UBIN.md](PULAU-UBIN.md#arenas).

**Woodlands · Town centre** (`woodlands-centre`, 2026-12-22): the town centre
round Woodlands station, x -50 to 108, z 4 to 124. Causeway Point is two
galleries of shops round an open court, with a way through at the ground on
all four sides, a stair up from the court and a flight across it between the
galleries. A link bridge joins its first gallery over the station's plaza to
the Civic Centre and runs on to the station's concourse under the tracks,
which has a stair down towards the bus interchange, and two flights of steps
go up to the bridge from the plaza. The mall's kiosk, cart and planters, the
plaza's trees, kiosk and planters, the civic square's seat walls, fountain
and flags, the taxi stand's shelter, queue rail and taxis, and the viaduct's
piers are the rest of the cover. One team starts under the viaduct's north
side by the bus interchange and Woods Square and the other on the lawn across
Woodlands Avenue 5, a little over fifty metres from the line of rings. The
rings are in a row half way between them: in the plaza, in the mall's court
and at the taxi stand on Avenue 7's side. It has two events of its own: a
rain tree on the mall's forecourt falls across the plaza's south mouth at 40%
of the match and the event tent in the plaza comes down at 60%. Bots have
played it in tests; nobody has by hand. In six bots' Hardpoint matches, three
with the starts swapped, Bravo won all six
([WOODLANDS.md](WOODLANDS.md#arenas)), as it does on the small arenas from
either end; the plaza's ring was held two fifths of its two minutes, the
court's three quarters and the taxi stand's nearly all of it. Trees are kept
off the strips where the teams start.

**Jurong Lake · Jurong Gateway** (`jurong-gateway`, 2026-12-21): the town
centre round Jurong East station, x 60 to 208, z -152 to -12. Westgate and Jem
stand either side of the station's plaza: each is two galleries of shops round
an open court, with a way through at the ground on all four sides, a stair up
from the court and a flight across it between the galleries. A link bridge
joins the two first galleries over the plaza and runs on to the station's
concourse under the tracks, which has a stair down towards Boon Lay Way, and
two flights of steps go up to the bridge from the plaza. The malls' kiosks,
carts and planters, the plaza's trees and kiosk, the viaduct's piers and the
forecourts on Jurong Gateway Road are the rest of the cover. One team starts
under the viaduct's north side by Boon Lay Way and the other across Jurong
Gateway Road in front of the bus interchange, about sixty metres from every
ring. The rings are in a line half way between them: in the plaza, in
Westgate's court and in Jem's. It has two events of its own: a rain tree on
Westgate's forecourt falls across the plaza's south mouth at 40% of the match
and the event tent in the plaza comes down at 60%. Bots have played it in
tests; nobody has by hand. In six bots' Hardpoint matches, three with the
starts swapped, Bravo won all six ([JURONG-LAKE.md](JURONG-LAKE.md#arenas)),
as it does on the small arenas from either end; the plaza's ring was held
three fifths of its two minutes, Westgate's court about four fifths and Jem's
a half to three fifths. The malls were first drawn closed on the side towards
the tracks, which left the northern team nearly twice as far from both courts;
they are open on all four sides now. Trees are kept off the strips where the
teams start.

**Toa Payoh · The old blocks** (`toa-payoh-blocks`, 2026-12-19): the Lorong 5
blocks and the dragon court, x -132 to 110, z -122 to 22: four blocks round a
court with a covered walk through them, Lorong 4, and the dragon in its sand
pit between two blocks with galleries. The teams start along the two long
sides, as in Tampines: one on the lawn by Lorong 6, the other on the lawn by
Jalan Toa Payoh. They come in under the void decks, round the ends of the
blocks and up the galleries' stairs. The rings are on the middle line: by the
covered walk west of the Lorong 5 court, and in the west and the east of the
dragon court. It has two events of its own: a rain tree on Lorong 4's verge
falls across the road at 40% of the match and the water main floods the dragon
court at 60%. Bots have played it in tests; nobody has by hand. In six bots'
Hardpoint matches, three with the starts swapped, Alpha won two of three each
way ([TOA-PAYOH.md](TOA-PAYOH.md#arenas)), and each ring was held for a half
to three quarters of its two minutes. Trees are kept off the two lawns where
the teams start.

**Katong · East Coast Road** (`katong-east-coast`, 2026-12-16): East Coast
Road at the Joo Chiat junction, x -196 to 30, z 64 to 192: the back lane behind
the north rows, the laksa corner, Kim Choo and Rumah Bebe with the passage
beside them, the temple's gate tower on Ceylon Road, and across the road Katong
Square (the station's forecourt and archway, its courtyard and wing) and i12
Katong with the court through it. The teams start along the two long sides, as
on Serangoon Road: one in the back lane, the other on Katong Square's west lawn
and on Joo Chiat Road behind the mall. The rings are on Joo Chiat Road just
south of the junction, between four parked vehicles, on the station's
forecourt, and in i12's court between its two counters. It has two events of
its own: the awning in front of the laksa corner comes down at 40% of the match
and a rain tree on the south pavement falls across East Coast Road at 60%. Bots
have played it in tests; nobody has by hand. In eight bots' Hardpoint matches,
four with the starts swapped, the bots' Bravo team won seven, from either side
([KATONG-JOO-CHIAT.md](KATONG-JOO-CHIAT.md), "What the bots' matches showed").
Each ring is held for a fifth to two fifths of its two minutes; the station's
forecourt is the weakest. An earlier drawing with the junction's ring on East
Coast Road itself and the third on i12's pavement went to the team from the
back lane five times in six, and one with both moved thirty metres south went
to the other team eight times in eight.

**Kampong Glam · Sultan Mosque** (`kampong-mosque`, 2026-12-16): the mosque
in its walled court, the Bussorah Street mall and Muscat Street, from Kandahar
Street to Arab Street and from Baghdad Street to North Bridge Road, x -64 to
82, z -132 to 72. The teams start along its two long sides, one on Kandahar
Street and the other on Arab Street, as in Little India. The three rings lie
down the middle, the same distance from both: among the stalls on the mall, in
front of the mosque's door and behind the mosque. It has two events of its
own: the awning by Muscat Street's east arch comes down at 40% of the match
and a tree behind the mosque at 60%. Bots have played it in tests; nobody has
by hand. In twelve bots' Hardpoint matches, six with the starts swapped, the
bots' Bravo team won five of six as drawn and three of six swapped; that is
eight of twelve for Bravo and eight of twelve for the team on Arab Street, so
the numbers do not separate the roster's lean from the ground's
([KAMPONG-GLAM.md](KAMPONG-GLAM.md), "What the bots' matches showed"). The ring
on the mall is held under a fifth of its two minutes, the one in front of the
mosque about a third and the one behind it about a quarter: the mall is long
and open, and bots trade shots down it from its two ends more than they stand
in the ring. Its patrol points keep to the mall, Muscat Street and Baghdad
Street: a bot wandering between points behind the mosque stood there for a
whole Free for All match.

Known and unsettled:

- **The two ends are not alike.** The cannonball floods the end one team starts
  nearer to, and the tree falls at the other. Not judged for fairness.
- **The bay.** Bots treat it as a wall. A player can swim it; nothing was done
  for or against that.
- **The west quay.** Until 2026-12-19 the west edge ran along the water (x -57),
  so the Helix Bridge came down a few steps from the edge and led nowhere, and
  the Sands strip was the only way between the two ends. The owner agreed on
  the board to move the edge to the far pavement of Raffles Quay (x -88).
  Nothing in the district changed: the street, the quay and the bridge were
  there. Six points on the quay were added for bots to head for. Museum start
  to garden start is 225 m through Sands and 242 m by the bridge and the quay
  (`large-matches.test.ts`). In bot matches of five minutes, Team Deathmatch
  saw none to two bridge crossings and about 1% of live time on the quay;
  Hardpoint saw none, since all three stations are east and south of the bay.
  Not looked at: how much cover the quay has, and what it does to the garden
  team that the quay comes out beside their start. Nobody has played it.
- **Cost.** A full Hardpoint match of sixteen bots simulates in about 18 s on
  the development Mac, so it runs well ahead of real time, but frame rate with
  sixteen soldiers on screen has not been measured.
- **Not played by hand.** Bots have played full matches of all three modes on
  it in tests. Nobody has yet.

[Back to README](../README.md) · related: [arenas](TEAM-ARENAS.md),
[Team Deathmatch](TEAM-DEATHMATCH.md), [Hardpoint](HARDPOINT.md),
[Levolution](LEVOLUTION.md), [district battles](BATTLEFIELD.md)

Team Deathmatch and Hardpoint are 4 v 4 and Free for All is six alone, on
arenas of about a hundred metres a side. This adds a large size of each: ten a
side, or twenty alone, on arenas about twice as long each way. It is a second
size of the same three modes, not a fourth mode: same weapons, same rewards,
same screens.

## How big a large arena is

Today's arenas run from 6,800 m² (Garden pavilions) to 20,000 m² (Geylang),
most near 10,000 m², for eight players. That is roughly 1,250 m² a head. Twenty
players at the same room want about 25,000 m²; a little tighter is better,
because a large match should feel busier, not emptier. The target is **20,000 to
30,000 m², with no side under 120 m**. A district is about 160,000 m², so a
large arena is a sixth of one: a quarter, not a slice.

A large arena is drawn round the district's existing arena, so the small one is
its middle or one end, and whatever has been checked there (starts, cover, the
event) still stands.

| Pilot | Large arena | Roughly | Why this one |
| --- | --- | --- | --- |
| Marina Bay | **Bayfront**: Sands forecourt and Garden pavilions joined by the promenade between them | 160 × 178 m, 28,000 m² | Both small arenas and both events sit inside it already; the cannonball floods one end and the tree falls at the other |
| Geylang | **Lorongs**, as it is | 182 × 110 m, 20,000 m² | Already the right size, so the mode can be tried before any arena is drawn. (The district was rebuilt on 2026-12-16: the lorongs arena is a small one now and the large one is Geylang Road, above.) |
| Tuas | **Container yard and the quay** beyond its north apron | about 144 × 170 m | Long lanes and tall stacks suit ten a side; both gantries are already in it. (Drawn round the shipyard instead when the district was rebuilt on 2026-12-23, above.) |

The other districts follow one at a time, each drawn on the review board first.
Five of today's arenas are over 12,000 m² and may only need their edges moved.

## What changes in each mode

| | Today | Large |
| --- | --- | --- |
| **Team Deathmatch** | 4 v 4, first to 30, 5 minutes | 10 v 10, first to 75, 8 minutes |
| **Hardpoint** | 4 v 4, one station, moves every 60 s, first to 200, 6 minutes | 10 v 10, five stations, **two live at once**, first to 300, 8 minutes |
| **Free for All** | 6 players, first to 15, 3 minutes | 20 players, first to 25, 5 minutes |

- **Team Deathmatch.** A longer match to a higher limit. Nothing else changes.
- **Hardpoint.** One ring for twenty people is a scrum. Two live rings split
  each team, and a team holding both scores double. Each ring moves on its own
  minute, half a minute apart, so something is always about to move.
- **Free for All.** Twenty alone needs more places to appear than a team game:
  about forty spawn points, spread so nobody appears in anyone's sight.

## What ten a side needs that four did not

- **Squads.** Each team is two squads of five. Bots move as squads, and a
  squad is what the scoreboard and the map group by. Nothing is locked: it is a
  way of reading twenty names.
- **Where people come back.** Six fixed starts a team are not enough and are
  easy to camp. Each team gets three start areas along its edge and one forward
  area that opens while the team holds the middle; a player returns at the area
  furthest from enemy eyes. Respawn stays 3 s.
- **Finding the fight.** On a 170 m map eight people can lose each other; the
  map marks where the last shots were, as the district battles' map does.
- **Events.** A large arena that contains two small ones contains their events.
  Levolution allows two a map, which is what Bayfront has. Both run on the
  clock, one at 40% and one at 60%.
- **Rewards.** Streaks cost the same. With twenty players more of them are in
  the air at once; the cap on live streak effects a team may need lowering.
  Not known until played.

## What it asks of the code

| Piece | Today | Change |
| --- | --- | --- |
| Match | `ArenaMatch` is a mode and an arena | add `size: 'large'`; routes and the saved preference carry it |
| Team size | `TDM_RULES.teamSize` is 4, and the snapshot check requires exactly eight actors | rules per size; the check reads the size from the environment |
| Arenas | `TeamDeathmatchArea` has six starts a team | a large arena has start areas, forty neutral points for Free for All and five stations |
| Hardpoint | `controlAt` gives one live station | a second rotation, offset; the snapshot carries two |
| Catalogue | one entry an arena | large arenas are entries of their own, marked `large`, so the menu and rooms can tell |
| Menu | district, then arena | the arena step already draws each arena on the district's map; a large arena is one more, larger, rectangle there, labelled `10 v 10` |
| Bots | eight in a match | twenty. The district battles already run thirty-two, so the count itself is proven; the arena bots are costlier each and have not been measured at twenty |
| Network | host sends every actor to every guest | twenty actors instead of eight in each snapshot. How many of the twenty can be people has not been measured; the first build should cap people at eight and fill with bots |

## Order of work

1. **Rules by size, on Geylang.** 10 v 10 Team Deathmatch against bots on the
   arena that is already big enough. This is the cheap test of whether the size
   is fun and what it costs to simulate.
2. Free for All at twenty there.
3. Hardpoint with two live stations.
4. Bayfront drawn on the board, then built; then Tuas.
5. More than eight people in one match, once the snapshot cost is measured.
6. The other districts, one at a time.

## Not decided, not measured

- Whether ten is the right number. Eight a side would need less of everything
  and still be double today's.
- Simulation cost of twenty arena bots, and frame rate with twenty rigs on
  screen on a phone.
- How many human players a hosted match can carry.
- Whether a team holding both stations should score double or only deny.
- Whether large arenas should allow vehicles. This design says no: with
  vehicles it becomes the district battle.
