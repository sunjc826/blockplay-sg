import type { TeamDeathmatchArea } from './arena-match';
import type { ControlSite } from './hardpoint';

/** Fixed district slices, checked against physical scene geometry. Coordinates are game-world units. */
export const DISTRICT_TEAM_ARENAS = [
  {
    id:"marina-gardens",
    region:"marina-bay",
    name:"Marina Bay · Garden pavilions",
    description:"Pavilions and garden walls split the waterfront approach into short duels and wide flanks.",
    bounds:{"minX":-57,"maxX":58,"minZ":58,"maxZ":117},
    spawns:{"alpha":[{"x":-50,"z":66},{"x":-50,"z":74},{"x":-50,"z":84},{"x":-50,"z":92},{"x":-50,"z":100},{"x":-50,"z":108}],"bravo":[{"x":50,"z":72},{"x":44,"z":68},{"x":50,"z":94},{"x":50,"z":100},{"x":50,"z":106},{"x":46,"z":110}]},
    patrols:[{"x":0,"z":82},{"x":-26,"z":96},{"x":34,"z":84},{"x":-7,"z":82},{"x":7,"z":82},{"x":-33,"z":96},{"x":-19,"z":96},{"x":27,"z":84},{"x":41,"z":84}],
    cover:[{"x":-14,"z":103,"width":2.5,"depth":7,"height":2.5,"color":"#8c8170"}],
    sites:[{"x":0,"z":82,"y":0,"id":"garden-crossing","name":"Garden crossing","radius":4},{"x":-23,"z":91,"y":0,"id":"west-pavilion","name":"West pavilion","radius":4},{"x":34,"z":84,"y":0,"id":"east-pavilion","name":"East pavilion","radius":4}],
  },
  {
    // Under Marina Bay Sands: the promenade, the Shoppes' street and squares, and the hotel's ground floor. It stops at the
    // hotel's garden wall: bots could not be relied on to find their way round outside it.
    // The two teams start at the ends, the same distance from everything, because the pool on the roof floods the middle
    // (marina-cannonball): no start and no Hardpoint ring stands where the water goes over the knee.
    id:"sands-forecourt",
    region:"marina-bay",
    name:"Marina Bay · Sands forecourt",
    description:"A covered shopping street, two open squares and the hotel's long ground floor, side by side. Watch the pool on the roof.",
    bounds:{"minX":44,"maxX":103,"minZ":-61,"maxZ":63},
    spawns:{"alpha":[{"x":46,"z":-58},{"x":50,"z":-58},{"x":54,"z":-58},{"x":58,"z":-58},{"x":62,"z":-58},{"x":66,"z":-58}],"bravo":[{"x":46,"z":60},{"x":50,"z":60},{"x":54,"z":60},{"x":58,"z":60},{"x":62,"z":60},{"x":66,"z":60}]},
    patrols:[{"x":72,"z":-49},{"x":92,"z":4},{"x":72,"z":53},{"x":53,"z":-24},{"x":53,"z":28},{"x":65,"z":-28},{"x":65,"z":32},{"x":92,"z":-22},{"x":97,"z":28},{"x":92,"z":-44}],
    sites:[{"x":92,"z":4,"y":0,"id":"hotel-floor","name":"Hotel ground floor","radius":4},{"x":72,"z":-49,"y":0,"id":"museum-end","name":"Museum end","radius":4},{"x":74.5,"z":53,"y":0,"id":"entrance-canopy","name":"Entrance canopy","radius":4}],
  },
  {
    // The large Marina arena (docs/LARGE-MATCHES.md): Sands forecourt and Garden pavilions joined by the promenade
    // between them, eight a side. The bay lies in its north-west quarter, and there are two ways round it: the sheltered
    // one through the Sands strip, and the open one over the Helix Bridge and down Raffles Quay. Its west edge is the
    // far pavement of that street, so the bridge's west stair leads somewhere (agreed on the board, 2026-12-19).
    // One team starts at the museum end, the other at the gardens' west edge, a diagonal apart.
    id:"marina-bayfront",
    region:"marina-bay",
    name:"Marina Bay · Bayfront",
    size:"large",
    description:"Eight a side round the bay: the hotel's street and squares at one end, the garden pavilions at the other, the promenade between.",
    bounds:{"minX":-88,"maxX":103,"minZ":-61,"maxZ":117},
    spawns:{"alpha":[{"x":42,"z":-58},{"x":46,"z":-58},{"x":50,"z":-58},{"x":54,"z":-58},{"x":58,"z":-58},{"x":62,"z":-58},{"x":66,"z":-58},{"x":60,"z":-53}],"bravo":[{"x":-50,"z":66},{"x":-50,"z":74},{"x":-50,"z":84},{"x":-50,"z":92},{"x":-50,"z":100},{"x":-50,"z":108},{"x":-50,"z":114},{"x":-44,"z":97}]},
    patrols:[{"x":72,"z":53},{"x":92,"z":4},{"x":0,"z":82},{"x":72,"z":-49},{"x":53,"z":-24},{"x":53,"z":28},{"x":65,"z":-28},{"x":65,"z":32},{"x":92,"z":-22},{"x":97,"z":28},{"x":92,"z":-44},{"x":50,"z":55},{"x":20,"z":55},{"x":-20,"z":55},{"x":80,"z":95},{"x":80,"z":75},{"x":-26,"z":96},{"x":34,"z":84},{"x":41,"z":98},{"x":-19,"z":110},{"x":20,"z":110},{"x":-54,"z":-18},{"x":-60,"z":1},{"x":-56,"z":24},{"x":-76,"z":-10},{"x":-74,"z":20},{"x":-60,"z":46}],
    sites:[{"x":74.5,"z":53,"y":0,"id":"entrance-canopy","name":"Entrance canopy","radius":4},{"x":92,"z":4,"y":0,"id":"hotel-floor","name":"Hotel ground floor","radius":4},{"x":0,"z":82,"y":0,"id":"garden-crossing","name":"Garden crossing","radius":4}],
  },
  {
    id:"raffles-square",
    region:"raffles-place",
    name:"Raffles Place · Exchange square",
    description:"Circle the planted square or push its central spine beneath the office towers.",
    bounds:{"minX":-64,"maxX":64,"minZ":-73,"maxZ":39},
    spawns:{"alpha":[{"x":-57,"z":-65},{"x":-33,"z":-65},{"x":-11,"z":-65},{"x":11,"z":-65},{"x":31,"z":-65},{"x":57,"z":-39}],"bravo":[{"x":-57,"z":31},{"x":-33,"z":31},{"x":-11,"z":31},{"x":11,"z":31},{"x":33,"z":31},{"x":55,"z":31}]},
    patrols:[{"x":-1,"z":-31},{"x":-49,"z":-1},{"x":47,"z":-55},{"x":-8,"z":-31},{"x":6,"z":-31},{"x":-56,"z":-1},{"x":-42,"z":-1},{"x":40,"z":-55},{"x":54,"z":-55}],
    cover:[{"x":11,"z":-24,"width":7,"depth":2.5,"height":2.5,"color":"#8c8170"},{"x":-37,"z":6,"width":7,"depth":2.5,"height":2.5,"color":"#687e73"}],
    sites:[{"x":-1,"z":-31,"y":0,"id":"square-spine","name":"Square spine","radius":4},{"x":-49,"z":-1,"y":0,"id":"west-arcade","name":"West arcade","radius":4},{"x":47,"z":-55,"y":0,"id":"quay-approach","name":"Quay approach","radius":4}],
  },
  {
    // Boat Quay (docs/RAFFLES-PLACE.md): the curved quay, the bent lanes through its shophouse rows, and Circular Road
    // behind them. One team starts at the quay's west end, the other by the bank tower at its east end. The quay is
    // the covered way round, under the five-foot ways; the rings stand on the back street, where there is room for one.
    // Its cover is the place itself (raffles-scene.ts): there are no match-only slabs.
    id:"raffles-boat-quay",
    region:"raffles-place",
    name:"Raffles Place · Boat Quay",
    description:"A curved quay of shophouses with bent lanes through them and a back street behind. Hold Circular Road, or go round by the river under the five-foot ways.",
    bounds:{"minX":-278,"maxX":-150,"minZ":-106,"maxZ":-28},
    spawns:{"alpha":[{"x":-276,"z":-96},{"x":-276,"z":-90},{"x":-274,"z":-66},{"x":-274,"z":-62},{"x":-270,"z":-60},{"x":-270,"z":-66}],"bravo":[{"x":-153,"z":-32},{"x":-153,"z":-38},{"x":-153,"z":-44},{"x":-153,"z":-56},{"x":-152,"z":-85},{"x":-156,"z":-85}]},
    patrols:[{"x":-252,"z":-72},{"x":-212,"z":-62},{"x":-176,"z":-52},{"x":-270,"z":-72},{"x":-201,"z":-80},{"x":-171,"z":-70},{"x":-262,"z":-100},{"x":-210,"z":-88},{"x":-186,"z":-84},{"x":-166,"z":-36},{"x":-190,"z":-58},{"x":-238,"z":-67}],
    cover:[],
    sites:[{"x":-252,"z":-72,"y":0,"id":"circular-west","name":"Circular Road west","radius":4},{"x":-212,"z":-62,"y":0,"id":"circular-road","name":"Circular Road","radius":4},{"x":-176,"z":-52,"y":0,"id":"bank-court","name":"Bank court","radius":4}],
  },
  {
    // Change Alley: the roofed passage between two shop rows, the back lane on each side of them, Flint Street across
    // the middle and the open stretch by the Ocean tower. One team starts on Battery Road, the other on the quay
    // road, looking at each other down the passage. Its cover is the rows' posts, the benches and the planters.
    id:"raffles-change-alley",
    region:"raffles-place",
    name:"Raffles Place · Change Alley",
    description:"A roofed passage of shops from Battery Road to the quay, with a back lane down each side. Push the passage, or take a lane and come in through Flint Street.",
    bounds:{"minX":82,"maxX":246,"minZ":-8,"maxZ":66},
    spawns:{"alpha":[{"x":86,"z":10},{"x":86,"z":18},{"x":86,"z":26},{"x":86,"z":34},{"x":86,"z":42},{"x":86,"z":50}],"bravo":[{"x":242,"z":14},{"x":242,"z":20},{"x":242,"z":26},{"x":242,"z":34},{"x":242,"z":40},{"x":242,"z":46}]},
    patrols:[{"x":129,"z":30},{"x":162,"z":1},{"x":204,"z":30},{"x":100,"z":30},{"x":150,"z":30},{"x":123,"z":1},{"x":123,"z":62},{"x":161,"z":48},{"x":180,"z":30},{"x":198,"z":6},{"x":228,"z":30},{"x":161,"z":30}],
    cover:[],
    sites:[{"x":129,"z":30,"y":0,"id":"roofed-passage","name":"Roofed passage","radius":4},{"x":162,"z":1,"y":0,"id":"flint-street","name":"Flint Street","radius":4},{"x":204,"z":30,"y":0,"id":"ocean-court","name":"Ocean court","radius":4}],
  },
  {
    // The large Raffles arena (docs/LARGE-MATCHES.md): from the river landing and the quay, through the square, to
    // Market Street and the station, with Cecil Street's kerb on one side and Battery Road on the other, eight a side.
    // One team starts on the quay, the other on Market Street. The Exchange square arena is its middle.
    id:"raffles-riverfront",
    region:"raffles-place",
    name:"Raffles Place · Riverfront",
    size:"large",
    description:"Eight a side from the river to Market Street: the quay and its landing at one end, the station at the other, the square and its lawns between.",
    bounds:{"minX":-64,"maxX":96,"minZ":-104,"maxZ":64},
    spawns:{"alpha":[{"x":-50,"z":-99},{"x":-36,"z":-99},{"x":-8,"z":-99},{"x":6,"z":-99},{"x":20,"z":-99},{"x":34,"z":-99},{"x":48,"z":-99},{"x":60,"z":-99}],"bravo":[{"x":-56,"z":60},{"x":-40,"z":60},{"x":-24,"z":60},{"x":-8,"z":60},{"x":8,"z":60},{"x":24,"z":60},{"x":40,"z":60},{"x":56,"z":60}]},
    patrols:[{"x":0,"z":-66},{"x":-1,"z":-31},{"x":0,"z":22},{"x":-49,"z":-1},{"x":47,"z":-55},{"x":-8,"z":-31},{"x":6,"z":-31},{"x":-56,"z":-1},{"x":-42,"z":-1},{"x":40,"z":-55},{"x":54,"z":-55},{"x":-56,"z":-84},{"x":56,"z":-84},{"x":86,"z":-40},{"x":86,"z":10},{"x":70,"z":46},{"x":-28,"z":-84},{"x":0,"z":44}],
    cover:[],
    sites:[{"x":0,"z":-66,"y":0,"id":"north-plaza","name":"North plaza","radius":4},{"x":-1,"z":-31,"y":0,"id":"square-spine","name":"Square spine","radius":4},{"x":0,"z":22,"y":0,"id":"station-forecourt","name":"Station forecourt","radius":4}],
  },
  {
    id:"queenstown-green",
    region:"queenstown",
    name:"Queenstown · Tanglin Halt market",
    description:"A market hall, two shop rows and the old railway line between its banks. Hold the stalls, or go round by the low way.",
    bounds:{"minX":-250,"maxX":-146,"minZ":36,"maxZ":122},
    spawns:{"alpha":[{"x":-248,"z":69.5},{"x":-243,"z":70.5},{"x":-238,"z":69.5},{"x":-233,"z":70.5},{"x":-236,"z":73.5},{"x":-240,"z":73}],"bravo":[{"x":-170,"z":92},{"x":-164,"z":92},{"x":-158,"z":93},{"x":-152,"z":93},{"x":-168,"z":95.5},{"x":-156,"z":95.5}]},
    patrols:[{"x":-192,"z":74},{"x":-162,"z":57},{"x":-225,"z":58},{"x":-214,"z":110},{"x":-196,"z":72},{"x":-210,"z":80},{"x":-162,"z":69},{"x":-162,"z":84},{"x":-228,"z":72},{"x":-190,"z":96}],
    // Its cover is the market itself (queenstown-scene.ts): stalls, columns, the rows' walls and the cutting's banks.
    cover:[],
    sites:[{"x":-162,"z":56,"y":0,"id":"market-hall","name":"Market hall","radius":4},{"x":-192,"z":74,"y":0,"id":"market-square","name":"Market square","radius":4},{"x":-225,"z":58,"y":0,"id":"west-row","name":"West row","radius":4}],
  },
  {
    // The town centre on the hill north of the station: the hawker centre, the ball court, the square between them and
    // the back of the market row, with the old cinema's colonnade down the east side. Each stands on its own level, so
    // the fight goes up and down between them. Its cover is the place (queenstown-scene.ts): stall counters, fixed
    // tables, the hawker centre's back wall, the court's posts, the square's planters, the shops and the cinema. No
    // match-only slabs. A rain tree at the court's corner comes down across its south end at half time.
    // One team starts on the lawn behind the hawker centre and the court, the other behind the market row. The arena
    // stops at the back of the row: bots that went round to its front camped in the colonnade. Starts on the low
    // corner by the cinema, or west of the hawker centre, lost nearly every bots' Hardpoint match; these two split them.
    // The town square was levelled for its ring (queenstown-terrain.ts).
    id:"queenstown-town-centre",
    region:"queenstown",
    name:"Queenstown · Town centre",
    description:"A hawker centre, a ball court and the square between them, the back of the shops along the bottom and the old cinema up the side. Hold the aisle between the tables, or go round by the cinema.",
    bounds:{"minX":26,"maxX":137,"minZ":-90,"maxZ":-7},
    spawns:{"alpha":[{"x":46,"z":-22},{"x":56,"z":-22},{"x":66,"z":-22},{"x":76,"z":-22},{"x":86,"z":-22},{"x":96,"z":-22}],"bravo":[{"x":66,"z":-86},{"x":72,"z":-86},{"x":78,"z":-87},{"x":84,"z":-87},{"x":90,"z":-87},{"x":60,"z":-87}]},
    patrols:[{"x":47,"z":-65.25},{"x":85,"z":-53},{"x":48,"z":-38},{"x":134,"z":-55},{"x":120,"z":-27},{"x":120,"z":-82},{"x":47,"z":-87},{"x":30,"z":-60},{"x":107,"z":-55},{"x":72,"z":-24},{"x":64,"z":-80}],
    cover:[],
    sites:[{"x":85,"z":-53,"y":2.4,"id":"ball-court","name":"Ball court","radius":4},{"x":48,"z":-38,"y":1.8,"id":"town-square","name":"Town square","radius":4},{"x":47,"z":-65.25,"y":3.1,"id":"hawker-centre","name":"Hawker centre","radius":4}],
  },
  {
    // Strathmore, east of Mei Ling Street: the HDB block and the Dawson block, slab blocks on columns with their void
    // decks open underneath, and the multi-storey car park between them, two open decks and a roof garden over a ground
    // floor of columns, with a stair stack at each end. One team starts under the covered walkway along the north,
    // the other on the lawn south of Dawson. The rings are in the lane in front of the HDB block, on the car park's
    // ground floor and in the lane in front of Dawson. A rain tree at the east end of the Dawson lane comes down along it.
    // Cars are parked on the car park's ground floor to break the long view under the decks; even so, bots trade shots
    // down it more than they close in.
    // Its cover is the place (queenstown-scene.ts): piers, lobbies, deck tables, barriers and the car park's stairs.
    id:"queenstown-strathmore",
    region:"queenstown",
    name:"Queenstown · Strathmore car park",
    description:"Two slab blocks on columns and the car park between them: three floors and a roof garden, stairs at both ends. Hold the floor under the decks, or go round by the void decks.",
    bounds:{"minX":36,"maxX":124,"minZ":46,"maxZ":176},
    spawns:{"alpha":[{"x":50,"z":57},{"x":60,"z":57},{"x":70,"z":57},{"x":80,"z":57},{"x":90,"z":57},{"x":100,"z":57}],"bravo":[{"x":50,"z":170},{"x":60,"z":170},{"x":70,"z":170},{"x":80,"z":170},{"x":90,"z":170},{"x":100,"z":170}]},
    patrols:[{"x":78,"z":93},{"x":80,"z":114},{"x":80,"z":135},{"x":52,"z":88},{"x":104,"z":88},{"x":52,"z":163},{"x":104,"z":163},{"x":60,"z":114},{"x":100,"z":114},{"x":71.5,"z":79},{"x":71.5,"z":154},{"x":115,"z":114},{"x":45,"z":114}],
    cover:[],
    sites:[{"x":80,"z":114,"y":0,"id":"car-park-floor","name":"Car park floor","radius":4},{"x":78,"z":93,"y":0,"id":"block-lane","name":"HDB block lane","radius":4},{"x":80,"z":135,"y":0,"id":"dawson-lane","name":"Dawson lane","radius":4}],
  },
  {
    // The large Queenstown arena (docs/LARGE-MATCHES.md): from the two Stirling slab blocks on their terraces, across
    // Margaret Drive and the community garden, to the town centre, eight a side. The blocks' void decks and their two
    // access galleries are open, with stairs at each end. One team starts at the west end of the terraces, the other
    // under the cinema's colonnade on Queen's Crescent. The town centre arena is its east end, and the court's rain tree
    // comes down at half time as it does there.
    id:"queenstown-stirling",
    region:"queenstown",
    name:"Queenstown · Stirling and town centre",
    size:"large",
    description:"Eight a side from two slab blocks on the hill to the town centre: void decks and galleries at one end, the hawker centre and the ball court at the other, Margaret Drive between.",
    bounds:{"minX":-116,"maxX":137,"minZ":-116,"maxZ":5},
    spawns:{"alpha":[{"x":-113,"z":-95},{"x":-113,"z":-86},{"x":-113,"z":-76},{"x":-113,"z":-66},{"x":-113,"z":-58},{"x":-113,"z":-52},{"x":-113,"z":-30},{"x":-113,"z":-24}],"bravo":[{"x":133,"z":-70},{"x":133,"z":-64},{"x":133,"z":-58},{"x":133,"z":-52},{"x":133,"z":-46},{"x":133,"z":-40},{"x":120,"z":-86},{"x":120,"z":-28}]},
    patrols:[{"x":15,"z":-58},{"x":-79.5,"z":-44},{"x":85,"z":-53},{"x":-65,"z":-63},{"x":-73,"z":-26},{"x":-73,"z":-96},{"x":-55,"z":-12},{"x":-12,"z":-60},{"x":-4,"z":-95},{"x":15.5,"z":-89},{"x":47,"z":-65.25},{"x":48,"z":-38},{"x":72,"z":-2},{"x":134,"z":-55},{"x":115,"z":-84},{"x":107,"z":-55},{"x":0,"z":-30}],
    cover:[],
    sites:[{"x":-79.5,"z":-44,"y":3.6,"id":"estate-void-deck","name":"Estate void deck","radius":4},{"x":15,"z":-58,"y":2.8,"id":"community-garden","name":"Community garden","radius":4},{"x":85,"z":-53,"y":2.4,"id":"ball-court","name":"Ball court","radius":4}],
  },
  {
    // Chinatown Complex and the streets round it (chinatown-scene.ts): the market hall, open on every side, with its
    // dining floor in a ring overhead and stairs up from the middle; Trengganu Street's stalls on the east, the
    // covered walk along New Bridge Road on the west, Mosque Street and the station entrance on the north and Temple
    // Street's stalls on the south. One team starts on New Bridge Road, the other on Trengganu Street, the hall
    // between them. The market's shutters come down along Temple Street at half time, so the south ring can only be
    // reached round the sides. Its cover is the place: stall counters, tables, columns, the dining floor's rails, the
    // stairs and the stalls outside. No match-only slabs. The rings stand a little west of the hall's middle, clear of
    // the west stair's foot. In bots' Hardpoint matches Bravo won most whichever side it started on, so that lean is
    // not the starts'.
    id:"chinatown-complex",
    region:"chinatown",
    name:"Chinatown · Complex market",
    description:"A market hall with its dining floor overhead, stalls down Trengganu Street and along Temple Street, the station on Mosque Street. Hold the floor under the dining ring, or go round before the shutters come down.",
    bounds:{"minX":-173,"maxX":-57,"minZ":-64,"maxZ":42},
    spawns:{"alpha":[{"x":-168,"z":-52},{"x":-168,"z":-36},{"x":-168,"z":-14},{"x":-168,"z":-6},{"x":-168,"z":8},{"x":-168,"z":20}],"bravo":[{"x":-69,"z":-52},{"x":-69,"z":-38},{"x":-69,"z":-26},{"x":-69,"z":-16},{"x":-69,"z":0},{"x":-69,"z":16}]},
    patrols:[{"x":-122,"z":-18},{"x":-122,"z":-50.9},{"x":-122,"z":26},{"x":-153,"z":-10},{"x":-87,"z":-10},{"x":-140,"z":-54},{"x":-100,"z":-54},{"x":-140,"z":29},{"x":-100,"z":29},{"x":-70,"z":-20},{"x":-167,"z":-30},{"x":-167,"z":12}],
    cover:[],
    sites:[{"x":-122,"z":-18,"y":0,"id":"market-hall","name":"Market hall","radius":4},{"x":-122,"z":-50.9,"y":0,"id":"mosque-street","name":"Mosque Street","radius":4},{"x":-122,"z":26,"y":0,"id":"temple-street","name":"Temple Street","radius":4}],
  },
  {
    // Sri Mariamman and Pagoda Street's east end (chinatown-scene.ts): the temple's walled court, entered under the gate
    // tower from South Bridge Road, by a side door from Pagoda Street or a back door from the back lane, with the shrine
    // in the middle and a hall on pillars inside the gate; Pagoda Street between the temple and the mosque, with flower
    // stalls down both walls; and Temple Street's stalls behind. One team starts in the back lane, the other on South
    // Bridge Road. A rain tree at the mosque's corner comes down across Pagoda Street at half time. Its cover is the
    // place: the court's walls and shrines, the pillars, the flagstaff and the stalls. No match-only slabs.
    id:"chinatown-temple",
    region:"chinatown",
    name:"Chinatown · Sri Mariamman",
    description:"A temple's walled court between Pagoda Street and Temple Street, with the gate tower on the big road. Go through the court, or round it by either street.",
    bounds:{"minX":30,"maxX":142,"minZ":-31,"maxZ":40.2},
    spawns:{"alpha":[{"x":40,"z":-24},{"x":40,"z":-14},{"x":40,"z":-4},{"x":40,"z":8},{"x":40,"z":20},{"x":40,"z":32}],"bravo":[{"x":137,"z":-26},{"x":137,"z":-18},{"x":137,"z":-8},{"x":137,"z":0},{"x":137,"z":26},{"x":137,"z":34}]},
    patrols:[{"x":88,"z":-8},{"x":107,"z":12.5},{"x":64,"z":31},{"x":62,"z":12.5},{"x":83,"z":4},{"x":83,"z":21},{"x":124,"z":12.5},{"x":50,"z":-16},{"x":128,"z":-16},{"x":100,"z":31},{"x":130,"z":30},{"x":46,"z":12.5}],
    cover:[],
    sites:[{"x":88,"z":-8,"y":0,"id":"pagoda-street","name":"Pagoda Street","radius":4},{"x":107,"z":12.5,"y":0,"id":"temple-court","name":"Temple court","radius":4},{"x":64,"z":31,"y":0,"id":"temple-street","name":"Temple Street","radius":4}],
  },
  {
    // The large Chinatown arena (docs/LARGE-MATCHES.md): from Pagoda Street to Sago Street, Trengganu Street to South
    // Bridge Road, eight a side. Smith Street is its south-west quarter and Sri Mariamman its north-east; between them
    // run Temple Street, the back lane and the east end of the food street, with its tables down the middle. One team
    // starts on Trengganu Street, the other on South Bridge Road. Both of the arenas' events run here: the food
    // street's roof comes down first, then the tree across Pagoda Street. The first ring stands on Temple Street a
    // little west of the back lane: on the back lane itself, the team from South Bridge Road always got there first
    // and won every bots' Hardpoint match; here six matches split three each.
    id:"chinatown-lanes",
    region:"chinatown",
    name:"Chinatown · Pagoda to Sago",
    size:"large",
    description:"Eight a side through the old lanes: the food street and its shophouses at one end, the temple's court at the other, Temple Street and the back lane between.",
    bounds:{"minX":-66,"maxX":142,"minZ":-31,"maxZ":122},
    spawns:{"alpha":[{"x":-62,"z":-12},{"x":-62,"z":4},{"x":-62,"z":24},{"x":-62,"z":36},{"x":-61,"z":50},{"x":-61,"z":75},{"x":-61,"z":100},{"x":-61,"z":112}],"bravo":[{"x":139,"z":-24},{"x":139,"z":-12},{"x":139,"z":0},{"x":138,"z":26},{"x":138,"z":34},{"x":131,"z":72},{"x":130,"z":88},{"x":129,"z":110}]},
    patrols:[{"x":22,"z":30},{"x":89,"z":-16},{"x":-20,"z":80},{"x":107,"z":12.5},{"x":64,"z":31},{"x":84,"z":80},{"x":-20,"z":-15},{"x":-30,"z":30},{"x":38,"z":80},{"x":38,"z":-16},{"x":62,"z":12.5},{"x":30,"z":116},{"x":90,"z":118},{"x":-40,"z":95},{"x":0,"z":65},{"x":124,"z":12.5},{"x":120,"z":80}],
    cover:[],
    sites:[{"x":22,"z":30,"y":0,"id":"temple-street","name":"Temple Street","radius":4},{"x":89,"z":-16,"y":0,"id":"pagoda-street","name":"Pagoda Street","radius":4},{"x":-20,"z":80,"y":0,"id":"market-crossing","name":"Market crossing","radius":4}],
  },
  {
    // Haji Lane and Bali Lane (docs/KAMPONG-GLAM.md): the south half of three lanes side by side between Arab Street
    // and the lawn on Ophir Road, joined by a cut through the middle and the pavement of North Bridge Road. One team
    // starts on Arab Street and the other on the lawn. Its cover is the place itself (kampong-glam-scene.ts): there
    // are no match-only slabs. It was first drawn north to Bali Lane's corner; bots took too long to meet.
    id:"kampong-courts",
    region:"kampong-glam",
    name:"Kampong Glam · Haji Lane and Bali Lane",
    description:"Three narrow lanes side by side between Arab Street and a cafe lawn, with a painted court where a cut crosses the middle one.",
    bounds:{"minX":62,"maxX":169.8,"minZ":-0.2,"maxZ":68},
    spawns:{"alpha":[{"x":73.2,"z":3},{"x":73.4,"z":8},{"x":73.7,"z":13},{"x":74,"z":18},{"x":74.3,"z":23},{"x":74.6,"z":28}],"bravo":[{"x":157.5,"z":40},{"x":160.5,"z":44},{"x":157.5,"z":48},{"x":160.5,"z":52},{"x":157.5,"z":56},{"x":160,"z":59}]},
    patrols:[{"x":117.4,"z":26},{"x":160,"z":9},{"x":85.1,"z":59.5},{"x":117.6,"z":44},{"x":149.3,"z":34},{"x":150,"z":10},{"x":101,"z":10},{"x":133,"z":44},{"x":92,"z":24.6},{"x":140,"z":27.5},{"x":120,"z":62},{"x":74,"z":10},{"x":100.6,"z":44},{"x":133.6,"z":10}],
    cover:[],
    sites:[{"x":117.4,"z":26,"y":0,"id":"haji-court","name":"Haji Lane court","radius":4},{"x":160,"z":9,"y":0,"id":"cafe-lawn","name":"Cafe lawn","radius":4},{"x":85.1,"z":59.5,"y":0,"id":"arab-street","name":"Arab Street","radius":4}],
  },
  {
    // The Istana (docs/KAMPONG-GLAM.md): the teams start in the lanes either side of the grounds, each beside a door in
    // the wall and a passage out to its street. The first ring is on the south lawn, the same distance from both; each
    // of the others is on the front lawn, nearer one team. The square outside the gate is the way round the north.
    id:"kampong-istana",
    region:"kampong-glam",
    name:"Kampong Glam · Istana grounds",
    description:"The palace in its walled grounds, with a door in every side: the two lawns round the house, the gate on Sultan Gate and the yellow mansion beside it.",
    bounds:{"minX":-188.2,"maxX":-60.2,"minZ":-76.2,"maxZ":62.2},
    spawns:{"alpha":[{"x":-91.6,"z":-6},{"x":-91.6,"z":2},{"x":-91.6,"z":10},{"x":-91.6,"z":18},{"x":-91.6,"z":26},{"x":-91.6,"z":34}],"bravo":[{"x":-160.4,"z":-6},{"x":-160.4,"z":2},{"x":-160.4,"z":10},{"x":-160.4,"z":18},{"x":-160.4,"z":26},{"x":-160.4,"z":34}]},
    patrols:[{"x":-121,"z":33},{"x":-150,"z":-32},{"x":-102,"z":-32},{"x":-92,"z":18},{"x":-160,"z":14.5},{"x":-128.5,"z":-52},{"x":-126,"z":-34},{"x":-94,"z":36},{"x":-158,"z":36},{"x":-126,"z":54},{"x":-72,"z":18.4},{"x":-178,"z":14.6},{"x":-100,"z":-48.5},{"x":-150,"z":-50}],
    cover:[],
    sites:[{"x":-121,"z":33,"y":0,"id":"south-lawn","name":"South lawn","radius":4},{"x":-150,"z":-32,"y":0,"id":"west-lawn","name":"West lawn","radius":4},{"x":-102,"z":-32,"y":0,"id":"east-lawn","name":"East lawn","radius":4}],
  },
  {
    // The bazaar on Ophir field (docs/KAMPONG-GLAM.md): one team starts on Beach Road's pavement and the other at Bali
    // Lane's corner. The rings lie down the aisle between the two lines of stalls, the middle one beside the dining
    // tent; Haji Lane is one flank and Ophir Road's pavement the other.
    id:"kampong-bazaar",
    region:"kampong-glam",
    name:"Kampong Glam · Ophir field bazaar",
    description:"A food bazaar on a field: two lines of stalls with an aisle walked as a weave, a dining tent in the middle, and Haji Lane down one flank.",
    bounds:{"minX":111.8,"maxX":180.2,"minZ":-173.2,"maxZ":-11.8},
    spawns:{"alpha":[{"x":128,"z":-170.4},{"x":136,"z":-170.6},{"x":144,"z":-170.8},{"x":152,"z":-171},{"x":160,"z":-171.4},{"x":168,"z":-171.6}],"bravo":[{"x":134,"z":-25},{"x":140,"z":-27},{"x":146,"z":-25},{"x":152,"z":-27},{"x":158,"z":-25},{"x":164,"z":-27}]},
    patrols:[{"x":154,"z":-88},{"x":154,"z":-134},{"x":152,"z":-58},{"x":120.6,"z":-62},{"x":118,"z":-110},{"x":119.6,"z":-140},{"x":134,"z":-100},{"x":176,"z":-120},{"x":175,"z":-70},{"x":154,"z":-152},{"x":150,"z":-36},{"x":118,"z":-30},{"x":146,"z":-100},{"x":162,"z":-100}],
    cover:[],
    sites:[{"x":154,"z":-88,"y":0,"id":"dining-tent","name":"Dining tent","radius":4},{"x":154,"z":-134,"y":0,"id":"north-aisle","name":"Beach Road end","radius":4},{"x":152,"z":-58,"y":0,"id":"south-aisle","name":"Bali Lane end","radius":4}],
  },
  {
    // The large Kampong Glam arena (docs/LARGE-MATCHES.md): the mosque in its court, the Bussorah Street mall and
    // Muscat Street between them, from Kandahar Street to Arab Street. The teams start along those two streets. The
    // rings lie down the middle, the same distance from both: on the mall, in front of the mosque's door and behind it.
    // The patrol points keep to the mall, Muscat Street and Baghdad Street: a bot wandering between points behind the
    // mosque or in the court's side strips is drawn into the hall's wall and stays there (free-for-all.test.ts).
    id:"kampong-mosque",
    region:"kampong-glam",
    name:"Kampong Glam · Sultan Mosque",
    size:"large",
    description:"Eight a side round the mosque: the palm mall, Muscat Street under its arches and the walled court, from Kandahar Street on one side to Arab Street on the other.",
    bounds:{"minX":-63.8,"maxX":82.2,"minZ":-131.8,"maxZ":72.2},
    spawns:{"alpha":[{"x":-58.2,"z":-100},{"x":-56.4,"z":-84},{"x":-55,"z":-66},{"x":-56.3,"z":-44},{"x":-57.6,"z":-28},{"x":-57.4,"z":-8},{"x":-55.8,"z":8},{"x":-54.1,"z":28}],"bravo":[{"x":76.4,"z":-100},{"x":77.6,"z":-84},{"x":78,"z":-66},{"x":76.9,"z":-44},{"x":75.4,"z":-28},{"x":73.5,"z":-8},{"x":73,"z":8},{"x":74.2,"z":28}]},
    patrols:[{"x":10,"z":-78},{"x":10,"z":-13.5},{"x":10,"z":-28},{"x":10,"z":-125},{"x":-30,"z":-27},{"x":50,"z":-27},{"x":10,"z":-104},{"x":10,"z":-50},{"x":-40,"z":-123},{"x":50,"z":-123},{"x":-48,"z":-27.5},{"x":66,"z":-28}],
    cover:[],
    sites:[{"x":10,"z":-78,"y":0,"id":"bussorah-mall","name":"Bussorah Street","radius":4},{"x":10,"z":-13.5,"y":0,"id":"mosque-forecourt","name":"Mosque forecourt","radius":4},{"x":10,"z":55,"y":0,"id":"back-court","name":"Back of the mosque","radius":4}],
  },
  {
    // The Chinese Garden's island (jurong-lake-scene.ts), redrawn with the district in December 2026: the pagoda's
    // terrace and arcade, the main arch, the tea house, the twin pagodas, the bonsai garden's walled court, the Stone
    // Boat, stone figures, lanterns and clipped shrubs. One team starts on the terrace's north side by the Pagoda
    // Bridge, the other at the head of the Bridge of Double Beauty, and the three rings lie across the island half
    // way between them. Its cover is the place itself: there are no match-only slabs. The same id as before.
    id:"jurong-gardens",
    region:"jurong-lake",
    name:"Jurong Lake · Chinese Garden",
    description:"The pagoda's island. Fight across the middle of the garden, from the twin pagodas past the main arch to the Stone Boat, with the bonsai court and the pagoda's arcade behind.",
    bounds:{"minX":-140,"maxX":-56,"minZ":-88,"maxZ":42},
    spawns:{"alpha":[{"x":-112,"z":-75},{"x":-107,"z":-75.5},{"x":-103,"z":-76},{"x":-97,"z":-76},{"x":-93,"z":-75.5},{"x":-88,"z":-75}],"bravo":[{"x":-114,"z":30},{"x":-110,"z":31},{"x":-106,"z":32},{"x":-101,"z":32},{"x":-96,"z":31.5},{"x":-91,"z":31}]},
    patrols:[{"x":-92,"z":-30},{"x":-125,"z":-18},{"x":-77,"z":-12},{"x":-100,"z":-41},{"x":-114,"z":6},{"x":-83,"z":10},{"x":-127,"z":8},{"x":-70,"z":-34},{"x":-113,"z":-50},{"x":-87,"z":-50},{"x":-92,"z":20},{"x":-104,"z":-28}],
    cover:[],
    sites:[{"x":-92,"z":-30,"y":0,"id":"main-arch","name":"Main arch","radius":4},{"x":-125,"z":-18,"y":0,"id":"twin-pagodas","name":"Twin pagodas","radius":4},{"x":-77,"z":-12,"y":0,"id":"stone-boat","name":"Stone Boat","radius":4}],
  },
  {
    // Terminal 2 (changi-scene.ts): the arrival kerb under the departure viaduct with its trolleys, planters and the
    // link bridge overhead, the hall with its rows of check-in desks and belts, shut at both ends and entered
    // between its columns from the kerb or through two gates in the glass from the apron, and the stand beyond with
    // a wide-body at its jet bridge, containers, a baggage train and steps. Each team starts either side of the hall
    // at one end, so every ring is half way between them. No match-only cover.
    id:"changi-arrival",
    region:"changi",
    name:"Changi · Terminal 2",
    description:"Across Terminal 2. Hold the arrival kerb under the viaduct, the check-in rows in the hall, or the aircraft stand beyond the glass.",
    bounds:{"minX":16,"maxX":148,"minZ":14,"maxZ":134},
    spawns:{"alpha":[{"x":22,"z":16.5},{"x":26,"z":16.5},{"x":30,"z":16.5},{"x":96,"z":16.5},{"x":104,"z":16.5},{"x":112,"z":16.5}],"bravo":[{"x":22,"z":131.5},{"x":26,"z":131.5},{"x":30,"z":131.5},{"x":94,"z":131.5},{"x":98,"z":128},{"x":94,"z":126}]},
    patrols:[{"x":26,"z":74},{"x":70,"z":74},{"x":106,"z":70},{"x":26,"z":40},{"x":26,"z":108},{"x":62,"z":40},{"x":62,"z":110},{"x":100,"z":36},{"x":100,"z":108},{"x":48,"z":56},{"x":76,"z":96}],
    cover:[],
    sites:[{"x":26,"z":74,"y":0,"id":"arrival-kerb","name":"Arrival kerb","radius":4},{"x":70,"z":74,"y":0,"id":"check-in","name":"Check-in hall","radius":4},{"x":106,"z":70,"y":0,"id":"aircraft-stand","name":"Aircraft stand","radius":4}],
  },
  {
    // Changi Village (changi-scene.ts): the lane between the two rows of shops with its kopitiam tables, planters
    // and covered walks, the hawker centre under its one roof with stalls down both sides and tables between, the
    // bus terminal with two buses under its canopy, and the pavement beside Lorong Bekukong. One team starts on the
    // sea's side and the other on Changi Village Road's, and the rings are in a row between them. No match-only cover.
    id:"changi-village",
    region:"changi",
    name:"Changi · Changi Village",
    description:"The village on the point. Go down the lane between the shop rows, through the hawker centre past its stalls and tables, or round by the bus terminal.",
    bounds:{"minX":-118,"maxX":2,"minZ":-200,"maxZ":-128},
    spawns:{"alpha":[{"x":-104,"z":-187},{"x":-96,"z":-187},{"x":-88,"z":-187},{"x":-62,"z":-187},{"x":-18,"z":-183},{"x":-12,"z":-183}],"bravo":[{"x":-104,"z":-131.5},{"x":-96,"z":-131.5},{"x":-88,"z":-131.5},{"x":-62,"z":-131.5},{"x":-18,"z":-131.5},{"x":-14,"z":-131.5}]},
    patrols:[{"x":-88,"z":-158},{"x":-40,"z":-164},{"x":-16,"z":-162},{"x":-62,"z":-158},{"x":-62,"z":-176},{"x":-62,"z":-142},{"x":-114,"z":-158},{"x":-40,"z":-150},{"x":-40,"z":-182},{"x":-16,"z":-146},{"x":-16,"z":-178}],
    cover:[],
    sites:[{"x":-88,"z":-158,"y":0,"id":"village-lane","name":"Village lane","radius":4},{"x":-40,"z":-164,"y":0,"id":"hawker-centre","name":"Hawker centre","radius":4},{"x":-16,"z":-162,"y":0,"id":"bekukong","name":"Lorong Bekukong","radius":4}],
  },
  {
    // The large arena: Jewel (changi-scene.ts). The dome with its forest valley, the basin under the Rain Vortex,
    // the four planted terraces, the kiosks by each door, two galleries and the flights across between them, the
    // plazas outside the west and east doors under the link bridges and the Skytrain, and the control tower's court
    // outside the south door. One team starts on the west plaza and the other on the east; all three rings are on
    // the line half way between: under the north gallery, in the valley south of the basin and on the tower's court.
    // No match-only cover.
    id:"changi-jewel",
    region:"changi",
    name:"Changi · Jewel",
    size:"large",
    description:"Eight a side through Jewel. Hold the north gallery, the forest valley under the Rain Vortex and the tower's court, at the ground or from the galleries.",
    bounds:{"minX":-146,"maxX":4,"minZ":6,"maxZ":150},
    spawns:{"alpha":[{"x":-138,"z":32},{"x":-138,"z":40},{"x":-138,"z":60},{"x":-138,"z":68},{"x":-138,"z":80},{"x":-138,"z":88},{"x":-138,"z":100},{"x":-138,"z":108}],"bravo":[{"x":-2,"z":32},{"x":-2,"z":40},{"x":-2,"z":60},{"x":-2,"z":68},{"x":-2,"z":80},{"x":-2,"z":88},{"x":-2,"z":100},{"x":-2,"z":108}]},
    patrols:[{"x":-72,"z":98},{"x":-72,"z":38},{"x":-73,"z":142},{"x":-72,"z":20},{"x":-112,"z":74},{"x":-28,"z":74},{"x":-104,"z":40},{"x":-36,"z":108},{"x":-104,"z":108},{"x":-36,"z":40},{"x":-120,"z":140},{"x":-20,"z":140},{"x":-70,"z":128}],
    cover:[],
    sites:[{"x":-72,"z":98,"y":0,"id":"forest-valley","name":"Forest valley","radius":4},{"x":-72,"z":38,"y":0,"id":"north-gallery","name":"North gallery","radius":4},{"x":-73,"z":142,"y":0,"id":"tower-court","name":"Tower court","radius":4}],
  },
  {
    // Changi Airport station (changi-station.ts), fought on its own floors: a ticket hall at each end six metres down,
    // the bridge between them with its deck in the middle, the row of shops along the north side, and seven metres
    // under those the platform, the train on the south track, the shut north track and the staff corridor. The glass
    // hall and the tower's forecourt are over it on the street. One team starts at the far end of each ticket hall;
    // the three rings are on the line half way between them, one on each level. No match-only cover.
    id:"changi-station",
    region:"changi",
    name:"Changi · Airport station",
    size:"large",
    description:"Eight a side underground. Hold the bridge between the ticket halls, the platform beside the train, or the tower's forecourt up on the street.",
    bounds:{"minX":-138,"maxX":-2,"minZ":146,"maxZ":212.5},
    spawns:{"alpha":[{"x":-131,"z":176},{"x":-125,"z":176},{"x":-131,"z":180},{"x":-126,"z":180.5},{"x":-131,"z":184},{"x":-128,"z":200},{"x":-124,"z":200},{"x":-128,"z":204}],"bravo":[{"x":-9,"z":176},{"x":-15,"z":176},{"x":-9,"z":180},{"x":-14,"z":180.5},{"x":-9,"z":184},{"x":-12,"z":200},{"x":-16,"z":200},{"x":-12,"z":204}]},
    patrols:[{"x":-70,"z":190},{"x":-85,"z":190.6},{"x":-55,"z":190.6},{"x":-70,"z":173.4},{"x":-96,"z":173.6},{"x":-44,"z":173.6},{"x":-96,"z":203},{"x":-44,"z":203},{"x":-112,"z":190},{"x":-28,"z":190},{"x":-70,"z":197},{"x":-86,"z":196.6},{"x":-54,"z":196.6},{"x":-86,"z":183.4},{"x":-54,"z":183.4},{"x":-82,"z":200},{"x":-58,"z":200},{"x":-80,"z":180},{"x":-60,"z":180}],
    cover:[],
    sites:[{"x":-70,"z":190,"y":-6,"id":"station-bridge","name":"Bridge","radius":4},{"x":-70,"z":192,"y":-13,"id":"station-platform","name":"Platform","radius":4},{"x":-70,"z":172.7,"y":0,"id":"station-forecourt","name":"Tower forecourt","radius":4}],
  },
  {
    // The eating strip (upper-thomson-scene.ts): the parking under the trees with its cars, the five-foot way under
    // the zinc awning with its tables and posts, the roofed lane between the two rows of shophouses, the back lane
    // with its bins behind them, and the coffee shop on the Venus Drive corner. The teams start at the two ends of
    // the strip, so every ring is half way between them on the shop lane's line. No match-only cover.
    id:"thomson-crossing",
    region:"upper-thomson",
    name:"Upper Thomson · Eating strip",
    description:"Along the eating strip. Hold the back lane behind the shophouses, the roofed lane between the two rows, or the parking in front of the five-foot way.",
    bounds:{"minX":-26,"maxX":16,"minZ":-92,"maxZ":-2},
    spawns:{"alpha":[{"x":-22.5,"z":-88.8},{"x":-19.5,"z":-88.8},{"x":-16.5,"z":-88.8},{"x":5,"z":-88.8},{"x":8,"z":-88.8},{"x":11,"z":-88.8}],"bravo":[{"x":-22.5,"z":-4.6},{"x":-19.5,"z":-4.6},{"x":-16.5,"z":-4.6},{"x":7.5,"z":-4.6},{"x":10.5,"z":-4.6},{"x":13.5,"z":-4.6}]},
    patrols:[{"x":-18.5,"z":-47},{"x":-6,"z":-47},{"x":8,"z":-47},{"x":-20,"z":-70},{"x":-20,"z":-26},{"x":5.2,"z":-74},{"x":5.2,"z":-36},{"x":9.2,"z":-61.3},{"x":10,"z":-20},{"x":14.4,"z":-68},{"x":8,"z":-12}],
    cover:[],
    sites:[{"x":-18.5,"z":-47,"y":0,"id":"back-lane","name":"Back lane","radius":4},{"x":-6,"z":-47,"y":0,"id":"shop-lane","name":"Shop lane","radius":4},{"x":8,"z":-47,"y":0,"id":"strip-parking","name":"Strip parking","radius":4}],
  },
  {
    // Windsor Nature Park (upper-thomson-scene.ts): the visitor pavilion on Venus Drive with its map board, racks and
    // sign wall, the forest's trunks, tree ferns and cycads, the junction where the Venus Loop, the Peirce Track and
    // the Hanguana Trail's boardwalk meet, the boardwalk's rail, benches and trail boards. One team starts on the
    // pavilion's side by Venus Drive and the other on the Venus Loop to the west, and the three rings are in a row
    // half way between them down the Peirce Track and the boardwalk. No match-only cover.
    id:"thomson-windsor",
    region:"upper-thomson",
    name:"Upper Thomson · Windsor Nature Park",
    description:"In the forest off Venus Drive. Hold the trail junction, the Peirce Track to the north or the Hanguana boardwalk to the south, among the trunks.",
    bounds:{"minX":-200,"maxX":-122,"minZ":-20,"maxZ":76},
    spawns:{"alpha":[{"x":-126,"z":10},{"x":-126,"z":13},{"x":-126,"z":29.5},{"x":-126,"z":38.5},{"x":-126,"z":41.5},{"x":-126,"z":44.5}],"bravo":[{"x":-196,"z":10},{"x":-196,"z":13},{"x":-196,"z":24},{"x":-196,"z":38.5},{"x":-196,"z":41.5},{"x":-196,"z":44.5}]},
    patrols:[{"x":-161,"z":27},{"x":-161,"z":-8},{"x":-161,"z":62},{"x":-136,"z":36.4},{"x":-178,"z":36},{"x":-145,"z":6},{"x":-178,"z":6},{"x":-145,"z":50},{"x":-178,"z":52},{"x":-161,"z":44},{"x":-166,"z":6}],
    cover:[],
    sites:[{"x":-161,"z":27,"y":0,"id":"trail-junction","name":"Trail junction","radius":4},{"x":-161,"z":-8,"y":0,"id":"peirce-track","name":"Peirce Track","radius":4},{"x":-161,"z":62,"y":0,"id":"hanguana-boardwalk","name":"Hanguana boardwalk","radius":4}],
  },
  {
    // The large arena: Thomson Plaza and Shunfu Mart (upper-thomson-scene.ts). The plaza's two arcades and the atrium
    // where they cross, with its kiosk, escalator, planters and carts; the forecourt on Upper Thomson Road with the
    // station's entrance, the taxi shelter and the planted trees; the loading bay with its lorries, dock and bins;
    // the south door's canopy and raised planters; Bright Hill Drive; and the hawker centre with its stalls and
    // tables under one roof. One team starts along Upper Thomson Road's side and the other along Sin Ming Road's;
    // all three rings are on the line half way between: in the atrium, at the south door and in the hawker hall's
    // aisle. No match-only cover.
    id:"thomson-plaza",
    region:"upper-thomson",
    name:"Upper Thomson · Thomson Plaza",
    size:"large",
    description:"Eight a side through Thomson Plaza and Shunfu Mart. Hold the atrium where the arcades cross, the south door under its canopy and the hawker hall across Bright Hill Drive.",
    bounds:{"minX":40,"maxX":160,"minZ":-94,"maxZ":74},
    spawns:{"alpha":[{"x":44,"z":-68},{"x":44,"z":-64},{"x":44,"z":-60},{"x":44,"z":-56},{"x":44,"z":-28},{"x":44,"z":-24},{"x":45.5,"z":26},{"x":45.5,"z":30}],"bravo":[{"x":156.5,"z":-68},{"x":156.5,"z":-64},{"x":156.5,"z":-60},{"x":156.5,"z":-56},{"x":156.5,"z":-28},{"x":156.5,"z":-24},{"x":158.5,"z":26},{"x":158.5,"z":30}]},
    patrols:[{"x":100,"z":-56},{"x":100,"z":-13},{"x":100,"z":46},{"x":100,"z":-76},{"x":100,"z":-36},{"x":78,"z":-56},{"x":122,"z":-56},{"x":52,"z":-44},{"x":148,"z":-52},{"x":62,"z":-12},{"x":138,"z":-12},{"x":100,"z":13},{"x":84,"z":46},{"x":116,"z":46},{"x":100,"z":68},{"x":62,"z":46},{"x":138,"z":44}],
    cover:[],
    sites:[{"x":100,"z":-56,"y":0,"id":"plaza-atrium","name":"Plaza atrium","radius":4},{"x":100,"z":-13,"y":0,"id":"south-door","name":"South door","radius":4},{"x":100,"z":46,"y":0,"id":"hawker-hall","name":"Hawker hall","radius":4}],
  },
  {
    // The west bank precinct (punggol-scene.ts): two blocks of flats on the lawn between the waterway and Punggol
    // Central, with the promenade and the Jewel Bridge's landing along its north side. One team starts at the west
    // edge, the other by Punggol Road. Its cover is the place itself: the void decks' piers, lobbies and shops, the
    // trees, the promenade's benches and shelters. The same id and name as before the town was rebuilt.
    id:"punggol-green",
    region:"punggol",
    name:"Punggol · Precinct green",
    description:"Two blocks of flats on the lawn beside the waterway. Go through the void decks, along the promenade or down the road side.",
    bounds:{"minX":-246,"maxX":-118,"minZ":-46,"maxZ":36},
    spawns:{"alpha":[{"x":-242,"z":-28},{"x":-242,"z":-18},{"x":-242,"z":-8},{"x":-242,"z":2},{"x":-242,"z":12},{"x":-242,"z":22}],"bravo":[{"x":-121,"z":-12},{"x":-121,"z":-4},{"x":-121,"z":4},{"x":-121,"z":12},{"x":-121,"z":20},{"x":-121,"z":28}]},
    patrols:[{"x":-176,"z":-2},{"x":-190,"z":16},{"x":-172,"z":30},{"x":-226,"z":-20},{"x":-226,"z":24},{"x":-150,"z":-8},{"x":-140,"z":28},{"x":-208,"z":12},{"x":-190,"z":-15},{"x":-203,"z":-5.7}],
    cover:[],
    sites:[{"x":-176,"z":-2,"y":0,"id":"pavilion","name":"Precinct pavilion","radius":4},{"x":-190,"z":16,"y":0,"id":"precinct-lawn","name":"Precinct lawn","radius":4},{"x":-172,"z":30,"y":0,"id":"central-verge","name":"Punggol Central verge","radius":4}],
  },
  {
    // Keppel wharf (harbourfront-scene.ts): the apron under the two gantries with the container ship alongside, the
    // landing lane between the gantries' legs and the container yard behind, its rows stacked one to three high with
    // lanes between and a cross lane through the middle. One team starts inside the gate and the other at the yard's
    // south end, so every ring is about half way between them. No match-only cover.
    id:"harbour-gateway",
    region:"harbourfront",
    name:"HarbourFront · Keppel wharf",
    description:"The container wharf. Go down the apron under the gantries, or through the lanes between the stacks and the cross lane in the middle.",
    bounds:{"minX":160,"maxX":250,"minZ":124,"maxZ":214},
    spawns:{"alpha":[{"x":190,"z":128.5},{"x":198,"z":128.5},{"x":206,"z":128.5},{"x":214,"z":128.5},{"x":222,"z":128.5},{"x":240,"z":128.5}],"bravo":[{"x":198,"z":211},{"x":206,"z":211},{"x":214,"z":211},{"x":222,"z":211},{"x":230,"z":211},{"x":240,"z":211}]},
    patrols:[{"x":180,"z":170},{"x":213.5,"z":170},{"x":234.5,"z":170},{"x":164,"z":150},{"x":164,"z":196},{"x":198,"z":152},{"x":198,"z":190},{"x":209,"z":139},{"x":239,"z":139},{"x":209,"z":206},{"x":239,"z":206}],
    cover:[],
    sites:[{"x":180,"z":170,"y":0,"id":"crane-apron","name":"Crane apron","radius":4},{"x":213.5,"z":170,"y":0,"id":"cross-lane","name":"Cross lane","radius":4},{"x":234.5,"z":170,"y":0,"id":"east-stacks","name":"East stacks","radius":4}],
  },
  {
    // The cruise centre (harbourfront-scene.ts): the forecourt between HarbourFront Centre and the departure hall with
    // its coaches, trolleys and planters, the hall itself, open at the ground, with its check-in desks, belts and
    // seats between the columns, and the cruise quay under the gangways with its bollards, benches and planters. The
    // hall is shut at both ends (the customs block and the baggage hall) and entered from its long sides. One team
    // starts at its west end and the other at its east, so the fight is across the place and every ring is half way
    // between them. No match-only cover.
    id:"harbourfront-cruise",
    region:"harbourfront",
    name:"HarbourFront · Cruise Centre",
    description:"The forecourt, the departure hall and the quay beside the liner. Go between the coaches, through the hall past the check-in desks, or along the quay under the gangways.",
    bounds:{"minX":-118,"maxX":-22,"minZ":62,"maxZ":134},
    spawns:{"alpha":[{"x":-103,"z":65},{"x":-103,"z":72},{"x":-103,"z":79},{"x":-103,"z":116},{"x":-103,"z":122},{"x":-103,"z":128}],"bravo":[{"x":-27,"z":65},{"x":-27,"z":72},{"x":-27,"z":79},{"x":-27,"z":116},{"x":-27,"z":122},{"x":-27,"z":128}]},
    patrols:[{"x":-65,"z":72},{"x":-64,"z":98},{"x":-65,"z":126},{"x":-92,"z":72},{"x":-38,"z":76},{"x":-92,"z":120},{"x":-38,"z":120},{"x":-80,"z":98},{"x":-48,"z":98},{"x":-64,"z":84},{"x":-64,"z":115}],
    cover:[],
    sites:[{"x":-65,"z":72,"y":0,"id":"forecourt","name":"Forecourt","radius":4},{"x":-64,"z":98,"y":0,"id":"departure-hall","name":"Departure hall","radius":4},{"x":-65,"z":126,"y":0,"id":"cruise-quay","name":"Cruise quay","radius":4}],
  },
  {
    // The large arena: VivoCity (harbourfront-scene.ts). The mall's court with its galleries, flights and four ways
    // through, the covered drop-off on HarbourFront Place, the taxi stand under the long stair to the Sentosa Express,
    // the forecourt on Telok Blangah Road and the promenade under the pergola. One team starts on the forecourt and
    // the other on the promenade; all three rings are on the line half way between. No match-only cover.
    id:"harbourfront-vivocity",
    region:"harbourfront",
    name:"HarbourFront · VivoCity",
    size:"large",
    description:"Eight a side through VivoCity. Hold the drop-off, the mall's court and the taxi stand, at the ground or from the galleries and the Sky Park.",
    bounds:{"minX":-10,"maxX":122,"minZ":-2,"maxZ":136},
    spawns:{"alpha":[{"x":8,"z":1},{"x":14,"z":1},{"x":20,"z":1},{"x":26,"z":1},{"x":40,"z":1},{"x":54,"z":1},{"x":84,"z":1},{"x":100,"z":1}],"bravo":[{"x":8,"z":111.6},{"x":14,"z":111.6},{"x":20,"z":111.6},{"x":40,"z":111.6},{"x":52,"z":111.6},{"x":60,"z":111.6},{"x":84,"z":111.6},{"x":96,"z":111.6}]},
    patrols:[{"x":1,"z":56},{"x":56,"z":56},{"x":114,"z":56},{"x":56,"z":17},{"x":56,"z":95},{"x":16,"z":56},{"x":96,"z":56},{"x":0,"z":20},{"x":0,"z":96},{"x":114,"z":20},{"x":114,"z":100},{"x":40,"z":40},{"x":72,"z":72}],
    cover:[],
    sites:[{"x":1,"z":56,"y":0,"id":"drop-off","name":"Mall drop-off","radius":4},{"x":56,"z":56,"y":0,"id":"mall-court","name":"VivoCity court","radius":4},{"x":114,"z":56,"y":0,"id":"taxi-stand","name":"Taxi stand","radius":4}],
  },
  {
    // Palawan Beach from its court under Beach Station to the islet at the far end of the suspension bridge: bars and
    // kiosks behind the promenade, umbrellas, deckchairs, palms and lifeguard posts on the sand, and a lagoon shallow
    // enough to wade. The teams start behind the two headlands. Its cover is the place itself (sentosa-scene.ts).
    id:"sentosa-palms",
    region:"sentosa",
    name:"Sentosa · Palawan Beach",
    description:"Palawan's bay from its court to the islet. Hold the court, the sand by the bridge and the islet across the lagoon, over the bridge or through the shallows.",
    bounds:{"minX":-72,"maxX":72,"minZ":104,"maxZ":204},
    spawns:{"alpha":[{"x":-52,"z":112},{"x":-59,"z":116.6},{"x":-52,"z":119},{"x":-55,"z":122},{"x":-61,"z":113},{"x":-62,"z":119}],"bravo":[{"x":54.6,"z":113},{"x":58,"z":116},{"x":54.4,"z":119},{"x":57,"z":122},{"x":63,"z":114},{"x":64,"z":120}]},
    patrols:[{"x":4,"z":118},{"x":0,"z":134},{"x":0,"z":192},{"x":-30,"z":130},{"x":32,"z":130},{"x":-44,"z":144},{"x":46,"z":143},{"x":-20,"z":112},{"x":24,"z":126}],
    cover:[],
    sites:[{"x":4,"z":117,"y":0,"id":"palawan-court","name":"Palawan court","radius":4},{"x":-9,"z":140,"y":0.33,"id":"bridge-sand","name":"Sand by the bridge","radius":4},{"x":0,"z":190.8,"y":1.33,"id":"palawan-islet","name":"Palawan islet","radius":4}],
  },
  {
    // Fort Siloso's hill (sentosa-scene.ts): three batteries of coastal guns behind low parapets in a row from south to
    // north, the upper one nine metres over the other two, with the drive round its east side, the sea path round its
    // west, steps between them and the tunnel level through the hill under the upper guns. One team starts on the sea
    // path and the other on the slope below the drive. Its cover is the guns, the parapets, the magazines, the shell
    // crates and the trees: there are no match-only slabs.
    id:"sentosa-fort",
    region:"sentosa",
    name:"Sentosa · Fort Siloso",
    description:"Fort Siloso's hill, from the sea path on one side and the drive on the other. Hold the upper battery, the lower guns or the strait guns, over the top or through the tunnel under them.",
    bounds:{"minX":-248,"maxX":-146,"minZ":-182,"maxZ":-62},
    spawns:{"alpha":[{"x":-238,"z":-108},{"x":-239,"z":-114},{"x":-239,"z":-122},{"x":-238,"z":-128},{"x":-236,"z":-134},{"x":-235,"z":-102}],"bravo":[{"x":-158,"z":-108},{"x":-157,"z":-113},{"x":-157,"z":-119},{"x":-158,"z":-125},{"x":-160,"z":-130},{"x":-160,"z":-103}]},
    patrols:[{"x":-204,"z":-112},{"x":-185,"z":-85},{"x":-194,"z":-157},{"x":-206,"z":-104},{"x":-200,"z":-90},{"x":-172,"z":-110},{"x":-168,"z":-130},{"x":-172,"z":-143},{"x":-181,"z":-153},{"x":-205,"z":-153},{"x":-209,"z":-137},{"x":-216,"z":-164},{"x":-229,"z":-155},{"x":-234,"z":-148},{"x":-238,"z":-128},{"x":-237,"z":-109},{"x":-230,"z":-92},{"x":-217,"z":-81},{"x":-201,"z":-79},{"x":-170,"z":-97},{"x":-175,"z":-93},{"x":-164,"z":-118},{"x":-171,"z":-118},{"x":-183,"z":-118},{"x":-204,"z":-118},{"x":-226,"z":-118}],
    cover:[],
    sites:[{"x":-204,"z":-118,"y":17,"id":"upper-battery","name":"Upper battery","radius":4},{"x":-185,"z":-85,"y":7.8,"id":"lower-battery","name":"Lower guns","radius":4},{"x":-194,"z":-157,"y":7.8,"id":"strait-battery","name":"Strait guns","radius":4}],
  },
  {
    // The large arena: Imbiah's hill (sentosa-scene.ts). The cable car station's open hall, the summit's clearing under
    // its lookout deck and the luge's start stand in a row across it, joined by Imbiah Road and the hilltop walk, with
    // the nature trail and the Dragon Trail coming up from the west and the beach trail and the steps from the east.
    // One team starts by the nature trail's shelter and the other on the terrace over the beach. Its cover is the
    // place itself, the forest's trunks among it: there are no match-only slabs.
    id:"sentosa-imbiah",
    region:"sentosa",
    name:"Sentosa · Imbiah",
    description:"Over Imbiah's wooded hill, from the nature trail on one side and the beach trail on the other. Hold the summit, the cable car station or the start of the luge.",
    size:"large",
    bounds:{"minX":-136,"maxX":24,"minZ":-98,"maxZ":58},
    spawns:{"alpha":[{"x":-103,"z":-45.5},{"x":-107,"z":-45},{"x":-100,"z":-43},{"x":-96,"z":-41.6},{"x":-94,"z":-46},{"x":-97,"z":-47.6},{"x":-101,"z":-48.6},{"x":-105,"z":-49}],"bravo":[{"x":-10,"z":22},{"x":-13,"z":20.5},{"x":-8,"z":25},{"x":-4,"z":24},{"x":-6,"z":28.6},{"x":-2,"z":29.4},{"x":-10,"z":18.4},{"x":-15.4,"z":18.4}]},
    patrols:[{"x":-48,"z":-14},{"x":-28.6,"z":-59},{"x":-85,"z":14.4},{"x":-116,"z":-48},{"x":-96,"z":-42},{"x":-82,"z":-36},{"x":-65,"z":-26},{"x":-55,"z":-19},{"x":-92,"z":-58},{"x":-88,"z":-66},{"x":-74,"z":-77},{"x":-58,"z":-80},{"x":-42,"z":-76},{"x":-18,"z":-70},{"x":-48,"z":-52},{"x":-58,"z":-41},{"x":-57,"z":-27},{"x":-59,"z":-5},{"x":-73,"z":5},{"x":-104,"z":6},{"x":-120,"z":8},{"x":-106,"z":44},{"x":-84,"z":50},{"x":-36,"z":0},{"x":-28,"z":8},{"x":-20,"z":14},{"x":-12,"z":19},{"x":-6,"z":24},{"x":0,"z":44},{"x":-28,"z":-18},{"x":-12,"z":-21}],
    cover:[],
    sites:[{"x":-48,"z":-14,"y":26,"id":"summit","name":"Imbiah lookout","radius":4},{"x":-28.6,"z":-59,"y":13,"id":"cable-station","name":"Cable car station","radius":4},{"x":-85,"z":14.4,"y":12.5,"id":"luge-start","name":"Luge start","radius":4}],
  },
  {
    // The block between Tuas Crescent and Pioneer Road (tuas-scene.ts): the machine workshop with its lathes and
    // presses, the steel workshop with its plate racks and welding bays, and the lorry yard between them, side by side
    // and joined by doors in the halls' long walls. One team starts on the crescent's side and the other on the loading
    // units' side; there is a ring in the middle of each. Its cover is the place itself: there are no match-only slabs.
    id:"tuas-workshops",
    region:"tuas",
    name:"Tuas · Workshops",
    description:"Two long workshops with a lorry yard between them. Hold the machine shop, the yard and the steel shop, through the halls or across by their side doors.",
    bounds:{"minX":-1,"maxX":107,"minZ":-95,"maxZ":-16},
    spawns:{"alpha":[{"x":4,"z":-91},{"x":10,"z":-91},{"x":33,"z":-89.6},{"x":72,"z":-91},{"x":96,"z":-89.6},{"x":99,"z":-92.5}],"bravo":[{"x":12,"z":-25},{"x":24,"z":-28},{"x":40,"z":-28},{"x":66,"z":-28},{"x":84,"z":-28},{"x":98,"z":-28}]},
    patrols:[{"x":23,"z":-60},{"x":53,"z":-60},{"x":85.6,"z":-60},{"x":23,"z":-82},{"x":23,"z":-42},{"x":53,"z":-84},{"x":53,"z":-34},{"x":84,"z":-82},{"x":84,"z":-36},{"x":5,"z":-70},{"x":5,"z":-40},{"x":103.6,"z":-60},{"x":48,"z":-60},{"x":70,"z":-59}],
    cover:[],
    sites:[{"x":23,"z":-60,"y":0,"id":"machine-shop","name":"Machine workshop","radius":4},{"x":53,"z":-60,"y":0,"id":"lorry-yard","name":"Lorry yard","radius":4},{"x":85.6,"z":-60,"y":0,"id":"steel-shop","name":"Steel workshop","radius":4}],
  },
  {
    // The large arena: the shipyard round Dry Dock 1 (tuas-scene.ts). The plate yard north of the dock, the dock's floor
    // under the ship on its blocks, and the floor beyond her bow, in a row down the middle. The docksides stand over the
    // floor on both sides with stairs up and down and gangways across to the ship's deck, and a way goes through under
    // them amidships. One team starts by the slipway and the other east of the fabrication hall. Its cover is the yard's
    // own plate, pipe, boxes and keel blocks: there are no match-only slabs.
    id:"tuas-shipyard",
    region:"tuas",
    name:"Tuas · Shipyard",
    description:"Eight a side through the shipyard. Hold the plate yard, the floor under the ship and the end of the dock, by the floor, the docksides or the ship's own deck.",
    size:"large",
    bounds:{"minX":82,"maxX":250,"minZ":57,"maxZ":193},
    spawns:{"alpha":[{"x":100,"z":104},{"x":100,"z":111},{"x":100,"z":118},{"x":100,"z":128},{"x":100,"z":140},{"x":100,"z":154},{"x":100,"z":162},{"x":100,"z":168}],"bravo":[{"x":236.4,"z":100},{"x":236.4,"z":107},{"x":236.4,"z":114},{"x":236.4,"z":126},{"x":236.4,"z":134},{"x":236.4,"z":140},{"x":236.4,"z":153},{"x":236.4,"z":165}]},
    patrols:[{"x":165,"z":76},{"x":165,"z":131},{"x":165,"z":176},{"x":128,"z":74},{"x":202,"z":74},{"x":127,"z":112},{"x":127,"z":150},{"x":203,"z":112},{"x":203,"z":150},{"x":100,"z":140},{"x":236.4,"z":130},{"x":222,"z":178},{"x":108,"z":186},{"x":140,"z":96},{"x":190,"z":96},{"x":219,"z":130},{"x":154,"z":96},{"x":176,"z":152},{"x":154.4,"z":152}],
    cover:[],
    sites:[{"x":165,"z":76,"y":0,"id":"plate-yard","name":"Plate yard","radius":4},{"x":165,"z":131,"y":0,"id":"under-the-ship","name":"Under the ship","radius":4},{"x":165,"z":176,"y":0,"id":"dock-end","name":"Dock end","radius":4}],
  },
  {
    // Lorong 9 and Lorong 15 between Sims Avenue and Geylang Road: two lanes of terrace houses under five-foot ways,
    // the back lane between them, and the yard where Lorong Bachok crosses, with its durian lorry, drinks stall and
    // substation. One team starts on Sims Avenue by Lorong 15 and the other on Geylang Road by Lorong 9. Its cover
    // is the place itself (geylang-scene.ts): there are no match-only slabs.
    id:"geylang-lorongs",
    region:"geylang",
    name:"Geylang · Lorong crossings",
    description:"Two lorongs and the back lane between them, with a yard where Lorong Bachok crosses. Hold the yard and the two lane mouths.",
    bounds:{"minX":-131,"maxX":-43,"minZ":-109,"maxZ":13},
    spawns:{"alpha":[{"x":-90,"z":-97.5},{"x":-82,"z":-96.8},{"x":-74,"z":-98},{"x":-66,"z":-93},{"x":-62,"z":-99.5},{"x":-58,"z":-94}],"bravo":[{"x":-124,"z":6},{"x":-116,"z":3},{"x":-108,"z":6.5},{"x":-100.5,"z":1},{"x":-110,"z":-6},{"x":-91.5,"z":2.5}]},
    patrols:[{"x":-86.5,"z":-44},{"x":-110,"z":-86.5},{"x":-62,"z":-18},{"x":-107,"z":-45},{"x":-63,"z":-42},{"x":-107,"z":-22},{"x":-64,"z":-72},{"x":-107,"z":-66},{"x":-64,"z":-22}],
    cover:[],
    sites:[{"x":-86.5,"z":-44,"y":0,"id":"bachok-yard","name":"Lorong Bachok yard","radius":4},{"x":-110,"z":-86.5,"y":0,"id":"lorong-9","name":"Lorong 9","radius":4},{"x":-62,"z":-18,"y":0,"id":"lorong-15","name":"Lorong 15","radius":4}],
  },
  {
    // Geylang Serai: the market hall with its stall blocks, its two stairs and the food floor overhead, and the
    // bazaar ground on its north side with a line of stalls down each edge, two across the walk and two carts, as far
    // as Wisma Geylang Serai's verandah. One team starts on the Paya Lebar Road side and the other at the east end.
    // Its cover is the place itself (geylang-scene.ts): there are no match-only slabs.
    id:"geylang-serai",
    region:"geylang",
    name:"Geylang · Serai market",
    description:"The market hall and the bazaar beside it. Weave between the stalls, cut through the hall or take its stairs to the food floor.",
    bounds:{"minX":148,"maxX":248,"minZ":-63,"maxZ":20},
    spawns:{"alpha":[{"x":152,"z":-52},{"x":152,"z":-36},{"x":153,"z":-24},{"x":157,"z":-14},{"x":157,"z":4},{"x":157,"z":14}],"bravo":[{"x":245,"z":-52},{"x":245,"z":-36},{"x":244,"z":-24},{"x":242,"z":-14},{"x":242,"z":4},{"x":242,"z":10}]},
    patrols:[{"x":204,"z":-44},{"x":172,"z":-5},{"x":228,"z":-5},{"x":165,"z":-44},{"x":236,"z":-44},{"x":160,"z":-26},{"x":240,"z":-26},{"x":214,"z":-41},{"x":172,"z":-49}],
    cover:[],
    sites:[{"x":204,"z":-44,"y":0,"id":"bazaar","name":"Bazaar walk","radius":4},{"x":172,"z":-5,"y":0,"id":"market-west","name":"Market, west end","radius":4},{"x":228,"z":-5,"y":0,"id":"market-east","name":"Market, east end","radius":4}],
  },
  {
    // The Malay village: six timber houses on stilts that are walked under between their posts, their front steps,
    // coconut palms, a well, the fence and its gaps, the gate on the complex's side, and Joo Chiat Road with its
    // five-foot way down the east. One team starts under Joo Chiat Complex's canopy and the other at the south fence.
    // Its cover is the place itself (geylang-scene.ts): there are no match-only slabs.
    id:"geylang-village",
    region:"geylang",
    name:"Geylang · Malay village",
    description:"Houses on stilts under coconut palms. Fight through the yards between them, under their floors, or round by Joo Chiat Road.",
    bounds:{"minX":148,"maxX":219,"minZ":104,"maxZ":207},
    spawns:{"alpha":[{"x":152.5,"z":105.4},{"x":161,"z":105.4},{"x":167,"z":105.4},{"x":180,"z":105.4},{"x":191,"z":105.4},{"x":200,"z":105.4}],"bravo":[{"x":156,"z":200.3},{"x":164,"z":200.3},{"x":170,"z":200.3},{"x":184,"z":200.3},{"x":192,"z":200.3},{"x":201,"z":200.3}]},
    patrols:[{"x":176,"z":126},{"x":177,"z":152},{"x":181,"z":178},{"x":176,"z":113},{"x":204,"z":135},{"x":204,"z":165},{"x":160,"z":142},{"x":178,"z":165},{"x":178,"z":138}],
    cover:[],
    sites:[{"x":177,"z":152,"y":0,"id":"middle-yard","name":"Middle yard","radius":4},{"x":176,"z":126,"y":0,"id":"north-yard","name":"North yard","radius":4},{"x":181,"z":178,"y":0,"id":"south-yard","name":"South yard","radius":4}],
  },
  {
    // The large Geylang arena (docs/LARGE-MATCHES.md): Geylang Road from Lorong 14 to Lorong 24A, with the mosque's
    // forecourt, the kopitiam on the Aljunied Road corner and the temple's forecourt down its south side and the
    // shophouses' five-foot ways down both. The teams start at the two ends of the road. The patrol points keep to
    // the road and the forecourts, clear of the courts' side strips.
    id:"geylang-road",
    region:"geylang",
    name:"Geylang · Geylang Road",
    size:"large",
    description:"Eight a side down Geylang Road: the mosque's forecourt, the kopitiam corner and the temple's forecourt, with five-foot ways down both sides and the courts behind.",
    bounds:{"minX":-100,"maxX":97,"minZ":-24,"maxZ":102},
    spawns:{"alpha":[{"x":-95,"z":0},{"x":-96,"z":4.5},{"x":-96,"z":8},{"x":-96,"z":12},{"x":-97,"z":16},{"x":-97,"z":20},{"x":-92,"z":26},{"x":-92,"z":34}],"bravo":[{"x":88,"z":0},{"x":88,"z":3.5},{"x":88,"z":7},{"x":88,"z":10.5},{"x":88,"z":14},{"x":86,"z":16.5},{"x":84,"z":0},{"x":84,"z":14}]},
    patrols:[{"x":-56,"z":26},{"x":0,"z":36},{"x":55.5,"z":28.5},{"x":-80,"z":9},{"x":-30,"z":8},{"x":40,"z":7},{"x":78,"z":6},{"x":-70,"z":26},{"x":-42,"z":26},{"x":46,"z":26},{"x":64,"z":25},{"x":-22,"z":44}],
    cover:[],
    sites:[{"x":0,"z":36,"y":0,"id":"kopitiam","name":"Kopitiam corner","radius":4},{"x":55.5,"z":28.5,"y":0,"id":"temple","name":"Temple forecourt","radius":4},{"x":-56,"z":26,"y":0,"id":"masjid","name":"Masjid forecourt","radius":4}],
  },
  {
    // The old railway station on its yard (bukit-timah-scene.ts): the platform and the kept track, the station's two
    // rooms with the open waiting shelter between them that is walked through, the quarters that are now a cafe, the
    // truss's south end and the banks of the yard. One team starts at the foot of the station drive on Sixth Avenue's
    // side and the other on the yard's east side behind the station; the three rings are in a row along the old line.
    // No match-only cover.
    id:"timah-corridor",
    region:"bukit-timah",
    name:"Bukit Timah · Old railway station",
    description:"On the old station's yard. Hold the platform, the truss's end to the north or the end of the kept track to the south.",
    bounds:{"minX":58,"maxX":172,"minZ":124,"maxZ":204},
    spawns:{"alpha":[{"x":68,"z":164},{"x":68,"z":167},{"x":68,"z":170},{"x":72,"z":168.5},{"x":72,"z":165.5},{"x":72,"z":171.5}],"bravo":[{"x":161,"z":146},{"x":161,"z":150},{"x":161,"z":154},{"x":161,"z":162},{"x":161,"z":166},{"x":161,"z":170}]},
    patrols:[{"x":114,"z":158},{"x":110,"z":136},{"x":114,"z":184},{"x":104,"z":146},{"x":104,"z":172},{"x":126,"z":136},{"x":128,"z":158},{"x":140,"z":150},{"x":140,"z":168},{"x":96,"z":166},{"x":80,"z":166},{"x":136,"z":186}],
    cover:[],
    sites:[{"x":114,"z":158,"y":6,"id":"platform","name":"Station platform","radius":4},{"x":110,"z":136,"y":6,"id":"truss-end","name":"Truss end","radius":4},{"x":114,"z":184,"y":6,"id":"track-end","name":"Track end","radius":4}],
  },
  {
    // Beauty World (bukit-timah-scene.ts): Beauty World Centre's arcade with its two kiosks, the passage through the
    // shopping centre's podium, the lane between the two with its vans, bins and crates, and the forecourt at the
    // arcade's east mouth with its planters, the taxi shelter and the station's entrance. One team starts in the yard
    // north of the mall, behind Cheong Chin Nam Road's row, and the other south of Jalan Jurong Kechil by the food
    // centre; the three rings are in a row along the arcade's line, half way between them. No match-only cover.
    id:"timah-beauty-world",
    region:"bukit-timah",
    name:"Bukit Timah · Beauty World",
    description:"Through Beauty World Centre. Hold the arcade, the lane where it crosses to the west or the forecourt at its east mouth.",
    bounds:{"minX":-130,"maxX":-20,"minZ":4,"maxZ":102},
    spawns:{"alpha":[{"x":-85,"z":13.5},{"x":-81,"z":13.5},{"x":-77,"z":13.5},{"x":-85,"z":18.5},{"x":-81,"z":18.5},{"x":-77,"z":18.5}],"bravo":[{"x":-74,"z":95},{"x":-70,"z":98.5},{"x":-66,"z":95},{"x":-62,"z":98.5},{"x":-58,"z":95},{"x":-54,"z":98.5}]},
    patrols:[{"x":-102,"z":57},{"x":-77,"z":57},{"x":-49,"z":57},{"x":-102,"z":43},{"x":-102,"z":74},{"x":-94,"z":57},{"x":-60,"z":57},{"x":-46,"z":42},{"x":-51,"z":74},{"x":-76,"z":30},{"x":-112,"z":57},{"x":-125,"z":57},{"x":-80,"z":78.6},{"x":-62,"z":78.6}],
    cover:[],
    sites:[{"x":-77,"z":57,"y":0,"id":"arcade","name":"Arcade","radius":4},{"x":-102,"z":57,"y":0,"id":"lane","name":"Beauty World lane","radius":4},{"x":-49,"z":57,"y":0,"id":"forecourt","name":"Forecourt","radius":4}],
  },
  {
    // The large arena: Bukit Timah Hill (bukit-timah-scene.ts). The forest on the hill's own ground: Summit Road and
    // its steps, the Cave Path, the South View and Jungle Fall paths and the four paths that go round the hill half
    // way up it, the trunks of the jelutong and the tembusu, tree ferns, rain shelters, rest benches and boards, the
    // summit's clearing with its stone, its pillar and its steel shelter, and a clearing on each shoulder. One team
    // starts on Summit Road by its first shelter and the other on the Cave Path by its own, as high as each other
    // either side of the summit; the summit and the two clearings lie in a row between them. No match-only cover.
    id:"timah-hill",
    region:"bukit-timah",
    name:"Bukit Timah · The hill",
    description:"On Bukit Timah Hill, from Summit Road on one side and the Cave Path on the other. Hold the summit, the South View clearing or the Jungle Fall clearing, among the trees.",
    size:"large",
    bounds:{"minX":-14,"maxX":134,"minZ":-192,"maxZ":-42},
    spawns:{"alpha":[{"x":5.8,"z":-105.2},{"x":10.2,"z":-102.8},{"x":8.2,"z":-109.6},{"x":12.6,"z":-107.2},{"x":10.7,"z":-113.9},{"x":15.1,"z":-111.5},{"x":13.1,"z":-118.3},{"x":17.5,"z":-115.9}],"bravo":[{"x":103,"z":-106},{"x":99,"z":-103},{"x":105.9,"z":-102},{"x":101.9,"z":-99},{"x":108.9,"z":-97.9},{"x":104.9,"z":-94.9},{"x":111.8,"z":-93.9},{"x":107.8,"z":-90.9}]},
    patrols:[{"x":60,"z":-120},{"x":60,"z":-70},{"x":64,"z":-156},{"x":18,"z":-122},{"x":22,"z":-140},{"x":36,"z":-148},{"x":50,"z":-140},{"x":56,"z":-130},{"x":30,"z":-122},{"x":46,"z":-122},{"x":24,"z":-90},{"x":42,"z":-76},{"x":30,"z":-146},{"x":46,"z":-156},{"x":64,"z":-138},{"x":82,"z":-118},{"x":104,"z":-104},{"x":100,"z":-126},{"x":86,"z":-146},{"x":98,"z":-78},{"x":80,"z":-70},{"x":64,"z":-94},{"x":46,"z":-68},{"x":120,"z":-82},{"x":8,"z":-104}],
    cover:[],
    sites:[{"x":60,"z":-120,"y":34,"id":"summit","name":"Summit","radius":4},{"x":60,"z":-70,"y":16.9,"id":"south-clearing","name":"South View clearing","radius":4},{"x":64,"z":-156,"y":22.3,"id":"north-clearing","name":"Jungle Fall clearing","radius":4}],
  },
  {
    // Across the boulevard and into Wisma Atria: the road that floods, the station entrance, the mall's open atrium with
    // its two gallery floors and the bookshop at the back, and Orchard Link down its west side with kiosks and planters.
    // Its cover is the place itself (orchard-scene.ts): there are no match-only slabs.
    id:"orchard-boulevard",
    region:"orchard",
    name:"Orchard · Wisma crossing",
    description:"From the boulevard into Wisma Atria. Cross the road before it floods, take the atrium and its galleries, or go round by Orchard Link.",
    bounds:{"minX":-78,"maxX":40,"minZ":-30,"maxZ":108},
    spawns:{"alpha":[{"x":-52,"z":-25},{"x":-44,"z":-25},{"x":-36,"z":-25},{"x":-28,"z":-25},{"x":-20,"z":-25},{"x":-12,"z":-25}],"bravo":[{"x":-58,"z":106},{"x":-50,"z":106},{"x":-42,"z":106},{"x":14,"z":106},{"x":22,"z":106},{"x":30,"z":106}]},
    patrols:[{"x":-1,"z":-4},{"x":0,"z":70},{"x":-58,"z":40},{"x":-30,"z":8},{"x":20,"z":8},{"x":-58,"z":80},{"x":0,"z":30},{"x":-58,"z":20},{"x":36,"z":20},{"x":-20,"z":104},{"x":-58,"z":100},{"x":0,"z":44}],
    cover:[],
    sites:[{"x":-1,"z":-1,"y":-0.2,"id":"boulevard","name":"Boulevard","radius":4},{"x":0,"z":70,"y":0,"id":"wisma-atrium","name":"Wisma atrium","radius":4},{"x":-58,"z":40,"y":0,"id":"orchard-link","name":"Orchard Link","radius":4}],
  },
  {
    // The foot of Emerald Hill: Peranakan Place, the bent lane between the terrace porches as far as the hill steps, the
    // alley behind the east row and the gardens it opens into. One team starts on the boulevard's footway, the other on
    // the far side of the gardens. Its cover is the terraces, their porch columns, the bar tables and the trees.
    // Starts keep clear of the whole box round a slanted building, not only its walls: that is how a start is judged.
    id:"orchard-emerald",
    region:"orchard",
    name:"Orchard · Emerald Hill",
    description:"A bent lane between terrace porches, an alley behind them and gardens up the side. Take the court at the foot, the garden gate or the gardens.",
    bounds:{"minX":92,"maxX":184,"minZ":-126,"maxZ":-8},
    spawns:{"alpha":[{"x":98,"z":-22},{"x":104,"z":-20},{"x":110,"z":-22},{"x":140,"z":-20},{"x":144,"z":-23},{"x":143,"z":-15}],"bravo":[{"x":180,"z":-90},{"x":176,"z":-94},{"x":180,"z":-98},{"x":172,"z":-88},{"x":168,"z":-92},{"x":176,"z":-86}]},
    patrols:[{"x":128,"z":-31},{"x":150,"z":-86},{"x":168,"z":-112},{"x":142,"z":-66},{"x":116,"z":-64},{"x":114,"z":-92},{"x":160,"z":-100},{"x":166,"z":-100},{"x":138,"z":-40}],
    cover:[],
    sites:[{"x":128,"z":-31,"y":0,"id":"peranakan-court","name":"Peranakan Place","radius":4},{"x":150,"z":-86,"y":0,"id":"garden-gate","name":"Garden gate","radius":4},{"x":168,"z":-112,"y":0,"id":"hill-gardens","name":"Hill gardens","radius":4}],
  },
  {
    // The large Orchard arena (docs/LARGE-MATCHES.md): ION Orchard and Wisma Atria with Orchard Link between them, the
    // boulevard along their fronts and the yards behind, eight a side. Both malls are open on the ground with two
    // gallery floors each, joined by a bridge over the lane. One team starts on Paterson Road, the other in the
    // service lane east of Wisma. The Wisma crossing arena is its east end.
    id:"orchard-belt",
    region:"orchard",
    name:"Orchard · Mall belt",
    size:"large",
    description:"Eight a side through two malls: ION at one end, Wisma Atria at the other, a lane and a gallery bridge between them, the boulevard down one side.",
    bounds:{"minX":-162,"maxX":62,"minZ":-30,"maxZ":108},
    spawns:{"alpha":[{"x":-158,"z":16},{"x":-158,"z":28},{"x":-158,"z":40},{"x":-158,"z":52},{"x":-158,"z":64},{"x":-158,"z":76},{"x":-158,"z":88},{"x":-158,"z":100}],"bravo":[{"x":58,"z":16},{"x":58,"z":28},{"x":58,"z":40},{"x":58,"z":52},{"x":58,"z":64},{"x":58,"z":76},{"x":58,"z":88},{"x":58,"z":100}]},
    patrols:[{"x":-115,"z":65},{"x":-58,"z":80},{"x":0,"z":70},{"x":-115,"z":44},{"x":-30,"z":8},{"x":20,"z":8},{"x":-100,"z":8},{"x":-140,"z":10},{"x":-58,"z":20},{"x":-58,"z":100},{"x":0,"z":30},{"x":36,"z":20},{"x":-20,"z":104},{"x":-100,"z":-20},{"x":-115,"z":104},{"x":0,"z":44},{"x":-58,"z":40}],
    cover:[],
    sites:[{"x":-115,"z":65,"y":0,"id":"ion-atrium","name":"ION atrium","radius":4},{"x":-58,"z":40,"y":0,"id":"orchard-link","name":"Orchard Link","radius":4},{"x":0,"z":70,"y":0,"id":"wisma-atrium","name":"Wisma atrium","radius":4}],
  },
  {
    // The neighbourhood courts (yishun-scene.ts), redrawn for the town plan: the paved court between block 616 and the
    // viaduct, with the street soccer court and its rebound walls at the north end, the precinct pavilion and its stage
    // in the middle and the playground behind its hedge at the south. One team starts on the lawn by the welcome sign,
    // the other on the lawn in front of block 617; each has the ring on its own side and the pavilion is the one in the
    // middle. Block 616's void deck and the community garden are the way round on the west. Its cover is the place:
    // boards, rebound walls, planters, the stage and its wall, bicycle sheds, screens of climbers, the residents' corner
    // and the bin centre, the block's lobby and shop. No match-only slabs. It stops at the paving's east edge: with the
    // viaduct's lawn in it, bots traded shots across the width and left the rings empty.
    id:"yishun-courts",
    region:"yishun",
    name:"Yishun · Neighbourhood courts",
    description:"A soccer court, a pavilion and a playground on the paving between a block of flats and the viaduct. Hold the pavilion, or go round through the void deck.",
    bounds:{"minX":-94,"maxX":16,"minZ":18,"maxZ":120},
    spawns:{"alpha":[{"x":-56,"z":22},{"x":-40,"z":22},{"x":-30,"z":22},{"x":-24,"z":22},{"x":-10,"z":22},{"x":8,"z":22}],"bravo":[{"x":-54,"z":116},{"x":-38,"z":116},{"x":-30,"z":116},{"x":-22,"z":116},{"x":-6,"z":116},{"x":8,"z":116}]},
    patrols:[{"x":-23,"z":69.5},{"x":-34,"z":45},{"x":-30,"z":93},{"x":-84,"z":46.5},{"x":-84,"z":60},{"x":-64,"z":72},{"x":0,"z":60},{"x":-46,"z":72},{"x":6,"z":68},{"x":-84,"z":100},{"x":-2,"z":108},{"x":-6,"z":34}],
    cover:[],
    sites:[{"x":-23,"z":69.5,"y":0,"id":"pavilion","name":"Pavilion","radius":4},{"x":-34,"z":45,"y":0,"id":"soccer-court","name":"Soccer court","radius":4},{"x":-30,"z":93,"y":0,"id":"playground","name":"Playground","radius":4}],
  },
  {
    // Chong Pang market (yishun-scene.ts): the hall with its two banks of stalls, tables and two drink stalls down the
    // middle aisle, the shop row's lane beside it, the delivery yard behind and the hawker square in front, across Ring
    // Road to the lawn before block 600. Alpha starts on the lawn south of the road, Bravo on the lawn north of the
    // yard, the hall between them: each has a ring on its own side and the aisle is the one in the middle. The hall's
    // back wall sends the north team round its ends: without it they reached the aisle first, stood in the open and
    // lost it. In bots' Hardpoint matches Bravo won five of six from the south and three of six from the north, so
    // it has the north. The awning at the shop row's corner of the square comes down at half time. No match-only slabs.
    id:"yishun-chong-pang",
    region:"yishun",
    name:"Yishun · Chong Pang market",
    description:"A market hall between its delivery yard and its hawker square, with Ring Road beyond. Fight through the stalls for the middle aisle.",
    bounds:{"minX":-236,"maxX":-132,"minZ":-210,"maxZ":-66},
    spawns:{"alpha":[{"x":-214,"z":-70.5},{"x":-204,"z":-70.5},{"x":-196,"z":-70.5},{"x":-178,"z":-70.5},{"x":-168,"z":-70.5},{"x":-158,"z":-70.5}],"bravo":[{"x":-222,"z":-203},{"x":-210,"z":-203},{"x":-198,"z":-203},{"x":-186,"z":-203},{"x":-174,"z":-203},{"x":-162,"z":-203}]},
    patrols:[{"x":-194,"z":-145},{"x":-194,"z":-105},{"x":-190,"z":-186},{"x":-226,"z":-145},{"x":-156,"z":-146},{"x":-200,"z":-173},{"x":-200,"z":-116},{"x":-210,"z":-99},{"x":-146,"z":-112},{"x":-176,"z":-88},{"x":-232,"z":-170},{"x":-206,"z":-78}],
    cover:[],
    sites:[{"x":-194,"z":-145,"y":0,"id":"market-aisle","name":"Market aisle","radius":4},{"x":-194,"z":-105,"y":0,"id":"hawker-square","name":"Hawker square","radius":4},{"x":-190,"z":-186,"y":0,"id":"delivery-yard","name":"Delivery yard","radius":4}],
  },
  {
    // The bus interchange and the station yard (yishun-scene.ts): the interchange's hall with two buses in their bays,
    // the railed concourse between them and the ticket office; the yard under the viaduct with the station's stair hall,
    // a taxi stand and a kiosk; Avenue 2 and the covered walk across it. One team starts at the foot of Northpoint's
    // east stair, the other on the apron east of the hall. A rain tree at the corner of Avenue 2 comes down across it at
    // half time. No match-only slabs.
    id:"yishun-interchange",
    region:"yishun",
    name:"Yishun · Bus interchange",
    description:"A bus interchange beside the station: buses in their bays, a railed concourse, the yard under the viaduct and the avenue beyond. Take the yard, or work down the bays.",
    bounds:{"minX":-36,"maxX":99.5,"minZ":-112,"maxZ":-47},
    spawns:{"alpha":[{"x":-31,"z":-108},{"x":-31,"z":-100},{"x":-31,"z":-90},{"x":-31,"z":-80},{"x":-31,"z":-70},{"x":-31,"z":-60}],"bravo":[{"x":96,"z":-106},{"x":96,"z":-96},{"x":96,"z":-86},{"x":96,"z":-76},{"x":96,"z":-66},{"x":96,"z":-58}]},
    patrols:[{"x":31,"z":-88},{"x":64,"z":-85.5},{"x":-8,"z":-72},{"x":14,"z":-100},{"x":20,"z":-60},{"x":58,"z":-107},{"x":66,"z":-62},{"x":92,"z":-86},{"x":44,"z":-86},{"x":80,"z":-96},{"x":-20,"z":-104},{"x":-20,"z":-54},{"x":36,"z":-64}],
    cover:[],
    sites:[{"x":31,"z":-88,"y":0,"id":"station-yard","name":"Station yard","radius":4},{"x":64,"z":-85.5,"y":0,"id":"bus-bays","name":"Bus bays","radius":4},{"x":4,"z":-72,"y":0,"id":"avenue-2","name":"Avenue 2","radius":4}],
  },
  {
    // Northpoint's forecourt (yishun-scene.ts): the night market's two rows of stalls facing each other across a lane,
    // the mall's terrace overhead along its front with a stair at each end, the seats and the food tent on the south side
    // and Ring Road beyond. One team starts at the west end, the other on Avenue 2's kerb. The food tent comes down at
    // half time. Its cover is the stalls' counters and cloth walls, the terrace and its stairs. No match-only slabs.
    id:"yishun-northpoint",
    region:"yishun",
    name:"Yishun · Northpoint night market",
    description:"A night market on a mall's forecourt: two rows of stalls, a terrace overhead and a stair at each end. Hold the lane between the stalls, or go under the terrace.",
    bounds:{"minX":-129,"maxX":-13,"minZ":-112,"maxZ":-34},
    spawns:{"alpha":[{"x":-125.5,"z":-108},{"x":-125.5,"z":-98},{"x":-125.5,"z":-88},{"x":-125.5,"z":-78},{"x":-125.5,"z":-66},{"x":-125.5,"z":-54}],"bravo":[{"x":-17.5,"z":-108},{"x":-17.5,"z":-98},{"x":-17.5,"z":-88},{"x":-17.5,"z":-74},{"x":-17.5,"z":-50},{"x":-17.5,"z":-42}]},
    patrols:[{"x":-70,"z":-85},{"x":-98,"z":-103},{"x":-40,"z":-64},{"x":-70,"z":-70},{"x":-95,"z":-70},{"x":-45,"z":-70},{"x":-70,"z":-104},{"x":-70,"z":-46},{"x":-108,"z":-46},{"x":-32,"z":-46},{"x":-70,"z":-98},{"x":-116,"z":-84}],
    cover:[],
    sites:[{"x":-70,"z":-85,"y":0,"id":"night-market","name":"Night market","radius":4},{"x":-98,"z":-103,"y":0,"id":"mall-terrace","name":"Under the terrace","radius":4},{"x":-40,"z":-64,"y":0,"id":"forecourt-seats","name":"Forecourt seats","radius":4}],
  },
  {
    // The large Yishun arena (docs/LARGE-MATCHES.md): the town centre from Northpoint's forecourt to the bus interchange,
    // eight a side, with Ring Road down its south side. The night market is its west end and the interchange its east;
    // Avenue 2 and the station yard lie between. One team starts at the forecourt's west end, the other on the apron east
    // of the interchange. Both of those arenas' events run here: the food tent comes down first, then the tree across
    // Avenue 2.
    id:"yishun-town",
    region:"yishun",
    name:"Yishun · Town centre",
    size:"large",
    description:"Eight a side through the town centre: a night market under a mall's terrace at one end, the bus interchange at the other, the avenue and the station yard between.",
    bounds:{"minX":-129,"maxX":99.5,"minZ":-112,"maxZ":-34},
    spawns:{"alpha":[{"x":-125.5,"z":-108},{"x":-125.5,"z":-100},{"x":-125.5,"z":-92},{"x":-125.5,"z":-84},{"x":-125.5,"z":-76},{"x":-125.5,"z":-68},{"x":-125.5,"z":-60},{"x":-125.5,"z":-52}],"bravo":[{"x":96,"z":-108},{"x":96,"z":-100},{"x":96,"z":-92},{"x":96,"z":-84},{"x":96,"z":-76},{"x":96,"z":-68},{"x":96,"z":-60},{"x":96,"z":-52}]},
    patrols:[{"x":-8,"z":-72},{"x":-70,"z":-85},{"x":31,"z":-88},{"x":64,"z":-85.5},{"x":-98,"z":-103},{"x":-40,"z":-64},{"x":-70,"z":-70},{"x":-70,"z":-46},{"x":-108,"z":-46},{"x":-32,"z":-46},{"x":14,"z":-100},{"x":20,"z":-60},{"x":58,"z":-107},{"x":66,"z":-62},{"x":44,"z":-86},{"x":-20,"z":-104},{"x":20,"z":-42},{"x":60,"z":-44}],
    cover:[],
    sites:[{"x":4,"z":-72,"y":0,"id":"avenue-2","name":"Avenue 2","radius":4},{"x":-70,"z":-85,"y":0,"id":"night-market","name":"Night market","radius":4},{"x":31,"z":-88,"y":0,"id":"station-yard","name":"Station yard","radius":4}],
  },
  {
    // Campbell Lane and the Little India Arcade (docs/LITTLE-INDIA.md). One team starts on Serangoon Road, the other on
    // Clive Street. Its cover is the place itself (little-india-scene.ts): there are no match-only slabs.
    id:"little-india-lanes",
    region:"little-india",
    name:"Little India · Campbell Lane and the arcade",
    description:"Three ways across: a lane of flower stalls, the arcade's roofed passage and Hastings Road, with a cross passage joining them.",
    bounds:{"minX":-100,"maxX":12,"minZ":40.2,"maxZ":142},
    spawns:{"alpha":[{"x":-95,"z":68},{"x":-95,"z":78},{"x":-95,"z":88},{"x":-95,"z":100},{"x":-95,"z":110},{"x":-95,"z":120}],"bravo":[{"x":-12,"z":68},{"x":-12,"z":78},{"x":-12,"z":88},{"x":-12,"z":100},{"x":-12,"z":110},{"x":-12,"z":120}]},
    patrols:[{"x":-53,"z":94},{"x":-50,"z":57},{"x":-59,"z":128.5},{"x":-80,"z":56},{"x":-22,"z":57},{"x":-80,"z":94},{"x":-28,"z":94},{"x":-53,"z":76},{"x":-53,"z":112},{"x":-84,"z":132},{"x":-26,"z":130},{"x":-92,"z":94},{"x":-14,"z":94}],
    cover:[],
    sites:[{"x":-53,"z":94,"y":0,"id":"arcade-crossing","name":"Arcade crossing","radius":4},{"x":-50,"z":57,"y":0,"id":"campbell-lane","name":"Campbell Lane","radius":4},{"x":-59,"z":128.5,"y":0,"id":"hastings-road","name":"Hastings Road","radius":4}],
  },
  {
    // The temple (docs/LITTLE-INDIA.md): teams start north and south of the walled court, each with a door of its own, and
    // the three rings lie on the line between the gate and the back door, the same distance from both.
    id:"little-india-temple",
    region:"little-india",
    name:"Little India · Temple court",
    description:"A walled temple court with a door in every side: the hall on pillars inside, the forecourt on Serangoon Road and the lane behind.",
    bounds:{"minX":-112,"maxX":12.2,"minZ":-170.2,"maxZ":-78.2},
    spawns:{"alpha":[{"x":-88,"z":-160},{"x":-78,"z":-160},{"x":-68,"z":-160},{"x":-58,"z":-160},{"x":-48,"z":-160},{"x":-38,"z":-160}],"bravo":[{"x":-88,"z":-82},{"x":-78,"z":-82},{"x":-68,"z":-82},{"x":-58,"z":-82},{"x":-48,"z":-82},{"x":-38,"z":-82}]},
    patrols:[{"x":-52,"z":-124},{"x":-21,"z":-124},{"x":-104,"z":-124},{"x":-68,"z":-157},{"x":-68,"z":-91},{"x":-100,"z":-124},{"x":-30,"z":-124},{"x":-45,"z":-142},{"x":-45,"z":-106},{"x":-14,"z":-136},{"x":-12,"z":-112},{"x":-102,"z":-150},{"x":-103,"z":-102},{"x":-80,"z":-144},{"x":-80,"z":-104}],
    cover:[],
    sites:[{"x":-52,"z":-124,"y":0,"id":"temple-hall","name":"Temple hall","radius":4},{"x":-21,"z":-124,"y":0,"id":"temple-forecourt","name":"Temple forecourt","radius":4},{"x":-104,"z":-124,"y":0,"id":"back-lane","name":"Back lane","radius":4}],
  },
  {
    // Tekka Centre (docs/LITTLE-INDIA.md): one team starts on Buffalo Road, the other on the south apron, and the rings
    // lie down the hall's aisle. The middle one stands between the two food islands, the same distance from both.
    id:"little-india-tekka",
    region:"little-india",
    name:"Little India · Tekka Centre",
    description:"Down the market hall from Buffalo Road to the apron under the gallery, round two food islands, with the garland stalls on one flank.",
    bounds:{"minX":-220,"maxX":-119.8,"minZ":38.2,"maxZ":158},
    spawns:{"alpha":[{"x":-202,"z":42},{"x":-192,"z":42},{"x":-176,"z":42},{"x":-164,"z":42},{"x":-146,"z":42},{"x":-138,"z":42}],"bravo":[{"x":-202,"z":154.5},{"x":-192,"z":154.5},{"x":-176,"z":154.5},{"x":-164,"z":154.5},{"x":-146,"z":154.5},{"x":-138,"z":154.5}]},
    patrols:[{"x":-170,"z":96},{"x":-170,"z":70},{"x":-170,"z":126},{"x":-200,"z":96},{"x":-140,"z":96},{"x":-182,"z":84},{"x":-158,"z":108},{"x":-200,"z":60},{"x":-140,"z":60},{"x":-200,"z":132},{"x":-140,"z":132},{"x":-127,"z":96},{"x":-212,"z":96},{"x":-170,"z":141},{"x":-170,"z":50}],
    cover:[],
    sites:[{"x":-170,"z":96,"y":0,"id":"market-aisle","name":"Market aisle","radius":4},{"x":-170,"z":70,"y":0,"id":"north-hall","name":"Buffalo Road end","radius":4},{"x":-170,"z":126,"y":0,"id":"south-hall","name":"Gallery end","radius":4}],
  },
  {
    // The large Little India arena (docs/LARGE-MATCHES.md): Tekka Centre and the arcade, with Serangoon Road between
    // them. Both of those arenas' events run here: the lights first, then the taxi shelter. One team starts along its
    // north side, on Buffalo Road and Campbell Lane, the other along its south, on the apron and Hastings Road: with
    // the teams at its two ends, bots from Tekka's side had not scored after two minutes and several never fired.
    id:"little-india-serangoon",
    region:"little-india",
    name:"Little India · Serangoon Road",
    size:"large",
    description:"Eight a side across Tekka Centre, Serangoon Road and the arcade, from Buffalo Road and Campbell Lane on one side to Hastings Road and the apron on the other.",
    bounds:{"minX":-220,"maxX":12,"minZ":40.2,"maxZ":150.2},
    spawns:{"alpha":[{"x":-200,"z":44},{"x":-176,"z":44},{"x":-150,"z":44},{"x":-126,"z":46},{"x":-84,"z":54.5},{"x":-62,"z":50},{"x":-40,"z":54},{"x":-12,"z":57}],"bravo":[{"x":-200,"z":142},{"x":-176,"z":142},{"x":-150,"z":142},{"x":-126,"z":138},{"x":-90,"z":132},{"x":-62,"z":132},{"x":-40,"z":130},{"x":-16,"z":126}]},
    patrols:[{"x":-120,"z":90.5},{"x":-170,"z":96},{"x":-53,"z":94},{"x":-50,"z":57},{"x":-59,"z":128.5},{"x":-173,"z":47},{"x":-200,"z":96},{"x":-140,"z":96},{"x":-170,"z":70},{"x":-170,"z":122},{"x":-127,"z":96},{"x":-92,"z":94},{"x":-14,"z":94},{"x":-80,"z":56},{"x":-22,"z":57},{"x":-84,"z":132},{"x":-26,"z":130},{"x":-108,"z":60},{"x":-112,"z":128},{"x":-53,"z":76},{"x":-53,"z":112}],
    cover:[],
    sites:[{"x":-120,"z":90.5,"y":0,"id":"serangoon-road","name":"Serangoon Road","radius":4},{"x":-170,"z":96,"y":0,"id":"market-aisle","name":"Market aisle","radius":4},{"x":-53,"z":94,"y":0,"id":"arcade-crossing","name":"Arcade crossing","radius":4}],
  },
  {
    // Koon Seng Road between Joo Chiat Road and Tembeling Road: the two pastel rows behind their garden walls, the
    // pocket garden in the north row with the back lane behind it, the passage through the south row and the yard on
    // the lane behind that. Its cover is the place itself (katong-joo-chiat-scene.ts): there are no match-only slabs.
    id:"katong-court",
    region:"katong-joo-chiat",
    name:"Katong · Koon Seng Road",
    description:"Two pastel rows behind garden walls, a pocket garden on one side and a yard through a passage on the other.",
    bounds:{"minX":-50,"maxX":38.2,"minZ":-93,"maxZ":-3},
    spawns:{"alpha":[{"x":-47,"z":-57.5},{"x":-47,"z":-54.5},{"x":-47,"z":-51.5},{"x":-44,"z":-56},{"x":-44,"z":-53},{"x":-47.5,"z":-48.5}],"bravo":[{"x":31,"z":-55},{"x":31,"z":-52},{"x":31,"z":-49.2},{"x":28,"z":-53.6},{"x":28,"z":-50.6},{"x":34.2,"z":-52.4}]},
    patrols:[{"x":-12,"z":-85.6},{"x":-14.6,"z":-71.5},{"x":-8,"z":-17.6},{"x":-30,"z":-55.5},{"x":31,"z":-52},{"x":-14.6,"z":-88.6},{"x":3,"z":-36},{"x":-36,"z":-8.5},{"x":28,"z":-8.5},{"x":12,"z":-88}],
    cover:[],
    sites:[{"x":-12,"z":-85.6,"y":0,"id":"pastel-rows","name":"Koon Seng back lane","radius":4},{"x":-14.6,"z":-71.5,"y":0,"id":"pocket-garden","name":"Pocket garden","radius":4},{"x":-8,"z":-17.6,"y":0,"id":"yard","name":"Back-lane yard","radius":4}],
  },
  {
    // Dunman Food Centre: the hall with its two lines of stalls out of step, a drinks stall across each end of the
    // aisle and the gallery overhead, the car park beside it with a lorry and a van in its aisle, the green behind
    // and the corner of Onan Road. Its cover is the place itself: there are no match-only slabs.
    id:"katong-food-centre",
    region:"katong-joo-chiat",
    name:"Katong · Dunman Food Centre",
    description:"A hawker centre on two floors between a car park and Onan Road. Hold the aisle under the gallery.",
    bounds:{"minX":-260,"maxX":-143.8,"minZ":-44,"maxZ":33.2},
    spawns:{"alpha":[{"x":-236,"z":-30},{"x":-230,"z":-28},{"x":-218,"z":-28},{"x":-210,"z":-30},{"x":-204,"z":-28.6},{"x":-196,"z":-30.5}],"bravo":[{"x":-236,"z":30},{"x":-230,"z":31},{"x":-218,"z":30.5},{"x":-196,"z":30},{"x":-190,"z":31},{"x":-184,"z":30}]},
    patrols:[{"x":-189,"z":2},{"x":-240,"z":3},{"x":-158.6,"z":-12},{"x":-200,"z":-13.6},{"x":-178,"z":17.4},{"x":-218.6,"z":3},{"x":-158,"z":12},{"x":-230,"z":-32},{"x":-230,"z":30.6},{"x":-197,"z":-31}],
    cover:[],
    sites:[{"x":-189,"z":2,"y":0,"id":"hall-aisle","name":"Hall aisle","radius":4},{"x":-240,"z":3,"y":0,"id":"car-park","name":"Car park","radius":4},{"x":-158.6,"z":-12,"y":0,"id":"onan-corner","name":"Onan Road corner","radius":4}],
  },
  {
    // East Coast Road from Ceylon Road to i12 Katong, with the back lane behind its north rows and Katong Square and
    // the mall behind its south side. The teams start along the two long sides, one in the back lane and one behind
    // the station and the mall, and come out onto the road through Ceylon Road, Joo Chiat Road, the passage beside
    // Rumah Bebe, the station's archway and the mall's passage. Its cover is the place itself.
    id:"katong-east-coast",
    region:"katong-joo-chiat",
    name:"Katong · East Coast Road",
    size:"large",
    description:"Eight a side across East Coast Road at the Joo Chiat junction, from the back lane behind the laksa and kueh shops to the courtyard of Katong Square and the back of i12.",
    bounds:{"minX":-196,"maxX":30.2,"minZ":64.2,"maxZ":192.2},
    spawns:{"alpha":[{"x":-107,"z":73},{"x":-98,"z":72},{"x":-82,"z":72},{"x":-70,"z":73.4},{"x":-46,"z":74},{"x":-33,"z":73},{"x":-21,"z":72},{"x":-8,"z":71}],"bravo":[{"x":-186,"z":170},{"x":-176,"z":170},{"x":-186,"z":156},{"x":-176,"z":156},{"x":-58.5,"z":186},{"x":-55,"z":182},{"x":-51,"z":182},{"x":-47.5,"z":186}]},
    patrols:[{"x":-129,"z":128},{"x":-60,"z":113.4},{"x":-7,"z":120},{"x":-106,"z":91},{"x":-123.4,"z":78},{"x":-58,"z":84},{"x":-16.9,"z":88},{"x":-129,"z":146},{"x":-122,"z":160},{"x":-7,"z":148},{"x":-7,"z":187},{"x":-63.6,"z":128.5},{"x":-84,"z":108.6},{"x":22,"z":110.6},{"x":-40,"z":107.4},{"x":-100,"z":130},{"x":-68,"z":73.6},{"x":-20,"z":72}],
    cover:[],
    sites:[{"x":-63.6,"z":128.5,"y":0,"id":"junction","name":"Joo Chiat junction","radius":4},{"x":-129,"z":128,"y":0,"id":"katong-square","name":"Katong Square","radius":4},{"x":-7,"z":148,"y":0,"id":"i12","name":"i12 court","radius":4}],
  },
  {
    // The Round Market (tampines-scene.ts): the drum of stalls with a way in on each side, the tables in the ring inside
    // and the drinks stalls under the cap; the shop row on the west with a way through it, the coffee shop on the east
    // with a way between its stalls, the shop row on the south and the car park on the north. One team starts behind
    // the west row, the other behind the coffee shop. Its cover is the place itself: there are no match-only slabs.
    id:"tampines-market",
    region:"tampines",
    name:"Tampines · Round Market",
    description:"A round market under one roof with a way in on each side, shop rows on three sides and a car park on the fourth. Go through the drum or round it.",
    bounds:{"minX":-146,"maxX":-22,"minZ":-90,"maxZ":20},
    spawns:{"alpha":[{"x":-140,"z":-46},{"x":-140,"z":-42},{"x":-140,"z":-38},{"x":-140,"z":-34},{"x":-143,"z":-42},{"x":-143,"z":-38}],"bravo":[{"x":-28,"z":-46},{"x":-28,"z":-42},{"x":-28,"z":-38},{"x":-28,"z":-34},{"x":-25,"z":-42},{"x":-25,"z":-38}]},
    patrols:[{"x":-80,"z":-70},{"x":-80,"z":-10},{"x":-80,"z":-29.5},{"x":-108,"z":-40},{"x":-52,"z":-40},{"x":-80,"z":-51},{"x":-118,"z":-70},{"x":-118,"z":-10},{"x":-46,"z":-70},{"x":-46,"z":-10},{"x":-131,"z":-40},{"x":-39,"z":-40},{"x":-96,"z":-40},{"x":-64,"z":-40}],
    cover:[],
    sites:[{"x":-80,"z":-29.5,"y":0,"id":"market-tables","name":"Market tables","radius":4},{"x":-80,"z":-70,"y":0,"id":"car-park-side","name":"Car park side","radius":4},{"x":-80,"z":-10,"y":0,"id":"shop-row-side","name":"Shop row side","radius":4}],
  },
  {
    // The town square (tampines-scene.ts) from Avenue 5 to the walk south of the station: the bus interchange with a
    // clear bay between two buses, its railed concourse, the square with its hoarding, kiosks, planters and pushcarts, and
    // the station's concourse under the viaduct between two stair halls. One team starts on the Hub's side of the avenue,
    // the other on the walk between Tampines 1 and the towers. Its cover is the place itself.
    id:"tampines-square",
    region:"tampines",
    name:"Tampines · Town square",
    description:"From the bus bays through the town square to the station under the viaduct, with the malls for walls. Each end has a ring and the square between them has the third.",
    bounds:{"minX":44,"maxX":136,"minZ":10,"maxZ":142},
    spawns:{"alpha":[{"x":60,"z":12.5},{"x":68,"z":12.5},{"x":76,"z":12.5},{"x":84,"z":12.5},{"x":92,"z":12.5},{"x":100,"z":12.5}],"bravo":[{"x":71,"z":134},{"x":71,"z":138},{"x":74,"z":136},{"x":85,"z":134},{"x":85,"z":138},{"x":88.5,"z":136}]},
    patrols:[{"x":85,"z":44},{"x":90,"z":73},{"x":80,"z":101},{"x":55,"z":50},{"x":129,"z":50},{"x":55,"z":78},{"x":128,"z":78},{"x":70,"z":60},{"x":106,"z":60},{"x":60,"z":100},{"x":100,"z":104},{"x":80,"z":122},{"x":128,"z":112},{"x":80,"z":26},{"x":118,"z":26}],
    cover:[],
    sites:[{"x":90,"z":73,"y":0,"id":"town-square","name":"Town square","radius":4},{"x":85,"z":44,"y":0,"id":"bus-bays","name":"Bus bays","radius":4},{"x":80,"z":101,"y":0,"id":"station","name":"Station concourse","radius":4}],
  },
  {
    // The town centre for eight a side: Century Square and the way through it, the interchange, the town square, the
    // station under the viaduct and Tampines Mall's door, between Avenue 4 and Central 1. The teams start along the two
    // long sides, one on the Hub's side of Avenue 5 and one on the walk south of the station, and come in through the
    // bus bays, the gaps beside the malls and under the viaduct. A team started behind a mall stood against its wall.
    // Its cover is the place itself.
    id:"tampines-central",
    region:"tampines",
    name:"Tampines · Town centre",
    size:"large",
    description:"Eight a side across the town centre, from Century Square through the square and the bus interchange to Tampines Mall, with the station under the viaduct along one side.",
    bounds:{"minX":-12,"maxX":190,"minZ":10,"maxZ":116},
    spawns:{"alpha":[{"x":12,"z":12.5},{"x":44,"z":12.5},{"x":60,"z":12.5},{"x":76,"z":12.5},{"x":92,"z":12.5},{"x":108,"z":12.5},{"x":124,"z":12.5},{"x":150,"z":12.5}],"bravo":[{"x":12,"z":112.5},{"x":32,"z":112.5},{"x":52,"z":112.5},{"x":74,"z":112.5},{"x":100,"z":112.5},{"x":124,"z":112.5},{"x":146,"z":112.5},{"x":166,"z":112.5}]},
    patrols:[{"x":90,"z":73},{"x":70,"z":79},{"x":125,"z":75.5},{"x":20,"z":62},{"x":85,"z":44},{"x":80,"z":101},{"x":55,"z":36},{"x":129,"z":36},{"x":55,"z":88},{"x":129,"z":93},{"x":20,"z":36},{"x":20,"z":88},{"x":158,"z":34},{"x":158,"z":94},{"x":106,"z":60},{"x":70,"z":60},{"x":100,"z":104},{"x":60,"z":104}],
    cover:[],
    sites:[{"x":90,"z":73,"y":0,"id":"town-square","name":"Town square","radius":4},{"x":125,"z":75.5,"y":0,"id":"mall-door","name":"Tampines Mall door","radius":4},{"x":70,"z":79,"y":0,"id":"century-door","name":"Century Square door","radius":4}],
  },
  {
    // Toa Payoh Central (toa-payoh-scene.ts): the pedestrian mall from the station at its foot to the library square at
    // its head, the back lane between the two shop rows and the lawn between the second row and the point block. The
    // three run side by side and are joined by the way through each row's middle and round its ends. One team starts at
    // the mall's mouth on Lorong 6, either side of the station; the other on the library square, either side of the
    // fountain. Its cover is the place itself: there are no match-only slabs.
    id:"toa-payoh-central",
    region:"toa-payoh",
    name:"Toa Payoh · Central mall",
    description:"A pedestrian mall, a back lane and a lawn side by side, with shop rows between them and a way through the middle of each row. The station is at one end and the library square at the other.",
    bounds:{"minX":-140,"maxX":-50,"minZ":-190,"maxZ":-110},
    spawns:{"alpha":[{"x":-125,"z":-120.5},{"x":-122.5,"z":-118},{"x":-125,"z":-116.5},{"x":-107,"z":-120.5},{"x":-109.5,"z":-118},{"x":-107,"z":-116.5}],"bravo":[{"x":-125,"z":-177},{"x":-122.5,"z":-174.5},{"x":-125,"z":-172},{"x":-101,"z":-177.5},{"x":-103.5,"z":-175},{"x":-101,"z":-172.5}]},
    patrols:[{"x":-116,"z":-147},{"x":-86,"z":-140},{"x":-62,"z":-143},{"x":-106,"z":-128},{"x":-116,"z":-168},{"x":-86,"z":-121},{"x":-86,"z":-160},{"x":-98,"z":-143},{"x":-74,"z":-143},{"x":-62,"z":-124},{"x":-62,"z":-162},{"x":-132,"z":-155},{"x":-80,"z":-172},{"x":-108,"z":-158}],
    cover:[],
    sites:[{"x":-116,"z":-147,"y":0,"id":"mall","name":"Mall","radius":4},{"x":-86,"z":-140,"y":0,"id":"back-lane","name":"Back lane","radius":4},{"x":-62,"z":-143,"y":0,"id":"point-block-lawn","name":"Point block lawn","radius":4}],
  },
  {
    // The Lorong 8 market and food centre (toa-payoh-scene.ts): the food centre open on all sides with a bank of stalls
    // down each long side and tables between, the covered lane, the market's rows of counters, the car park on Lorong
    // 6's side and the yard on the east. One team starts on the forecourt by Lorong 8, the other in the yard by Block
    // 211's shops; all three rings are the same distance from both. Its cover is the place itself.
    id:"toa-payoh-market",
    region:"toa-payoh",
    name:"Toa Payoh · Lorong 8 market",
    description:"A food centre and a market hall under two tiled roofs with a covered lane between them, a car park on one side and a yard at the far end. Go through the tables, down the lane or round by the cars.",
    bounds:{"minX":136,"maxX":222,"minZ":-204,"maxZ":-110},
    spawns:{"alpha":[{"x":146,"z":-160},{"x":146,"z":-156},{"x":143.5,"z":-158},{"x":146,"z":-146},{"x":146,"z":-142},{"x":144,"z":-144}],"bravo":[{"x":219,"z":-158},{"x":219,"z":-154},{"x":221,"z":-156},{"x":219,"z":-144},{"x":219,"z":-140},{"x":221,"z":-142}]},
    patrols:[{"x":182,"z":-151},{"x":182,"z":-173},{"x":182,"z":-120.5},{"x":160,"z":-151},{"x":197,"z":-151},{"x":160,"z":-173},{"x":200,"z":-173},{"x":165,"z":-186.5},{"x":190,"z":-193.5},{"x":146,"z":-151},{"x":214,"z":-170},{"x":160,"z":-121},{"x":200,"z":-122},{"x":212,"z":-132},{"x":146,"z":-128}],
    cover:[],
    sites:[{"x":182,"z":-151,"y":0,"id":"food-centre","name":"Food centre tables","radius":4},{"x":182,"z":-173,"y":0,"id":"market-lane","name":"Market lane","radius":4},{"x":182,"z":-120.5,"y":0,"id":"car-park","name":"Car park","radius":4}],
  },
  {
    // The old blocks for eight a side: the Lorong 5 blocks with their court and covered walk, Lorong 4, and the dragon
    // court between its two blocks, from Lorong 6 to Jalan Toa Payoh. The teams start along the two long sides, one by
    // Lorong 6 and one by Jalan Toa Payoh, and come in under the blocks' void decks and round their ends. The rings are
    // on the middle line, so each is the same distance from both. The dragon court's galleries are in bounds. Its
    // cover is the place itself.
    id:"toa-payoh-blocks",
    region:"toa-payoh",
    name:"Toa Payoh · The old blocks",
    size:"large",
    description:"Eight a side through the Lorong 5 blocks and the dragon court, from Lorong 6 to Jalan Toa Payoh. Come in under the void decks, along the covered walk or across Lorong 4.",
    bounds:{"minX":-132,"maxX":110,"minZ":-122,"maxZ":22},
    spawns:{"alpha":[{"x":-100,"z":-99.7},{"x":-86,"z":-102.5},{"x":-72,"z":-105.6},{"x":-58,"z":-108.7},{"x":10,"z":-114},{"x":48,"z":-114},{"x":68,"z":-114},{"x":90,"z":-114}],"bravo":[{"x":-100,"z":-1.5},{"x":-86,"z":-0.5},{"x":-72,"z":1},{"x":-58,"z":2.5},{"x":12,"z":5},{"x":34,"z":5},{"x":52,"z":5},{"x":90,"z":5}]},
    patrols:[{"x":-107,"z":-46},{"x":9,"z":-50},{"x":89,"z":-50},{"x":10,"z":-75},{"x":90,"z":-75},{"x":10,"z":-25},{"x":90,"z":-25},{"x":40,"z":-80},{"x":50,"z":-10},{"x":-22,"z":-38},{"x":-20,"z":-98},{"x":-24,"z":-8},{"x":-60,"z":-28},{"x":-78,"z":-66},{"x":-104,"z":-22},{"x":-102,"z":-80},{"x":-30,"z":-76},{"x":-12,"z":-30}],
    cover:[],
    sites:[{"x":-107,"z":-46,"y":0,"id":"lorong-5-walk","name":"Lorong 5 covered walk","radius":4},{"x":9,"z":-50,"y":0,"id":"west-courtyard","name":"West courtyard","radius":4},{"x":89,"z":-50,"y":0,"id":"east-courtyard","name":"East courtyard","radius":4}],
  },
  {
    // Junction 8 and Bishan Place (bishan-scene.ts): the plaza between the bus interchange and the mall, the mall's way
    // through from the plaza to the pools and its way across, the interchange's concourse and bays, the lane past the
    // library and the forecourt on Bishan Road. One team starts on the lawn north of the library, the other on the
    // lawn at the interchange's east end, with the buses between them; the three rings are on the line between them:
    // among the buses, where the mall's two ways cross, and at its door to the pools. The first ring was on the plaza
    // and bots left it empty four fifths of the time: it is one long view from end to end. Its cover is the place
    // itself: there are no match-only slabs.
    id:"bishan-junction",
    region:"bishan",
    name:"Bishan · Junction 8",
    description:"A plaza between a bus interchange and a mall, and the mall's two ways through. Go down the plaza, through the mall, between the buses or round by the library.",
    bounds:{"minX":-6,"maxX":140,"minZ":26,"maxZ":152},
    spawns:{"alpha":[{"x":13,"z":45},{"x":17,"z":45},{"x":21,"z":45},{"x":13,"z":49},{"x":17,"z":49},{"x":21,"z":49}],"bravo":[{"x":127,"z":45},{"x":131,"z":45},{"x":135,"z":45},{"x":127,"z":49},{"x":131,"z":49},{"x":135,"z":49}]},
    patrols:[{"x":76,"z":47},{"x":75,"z":74},{"x":75,"z":108},{"x":75,"z":146.5},{"x":48,"z":64.5},{"x":102,"z":64.5},{"x":25,"z":90},{"x":25,"z":126},{"x":129,"z":108},{"x":50,"z":108},{"x":100,"z":108},{"x":75,"z":88},{"x":75,"z":128},{"x":60,"z":57.5},{"x":92,"z":57.5},{"x":40,"z":33},{"x":110,"z":33},{"x":60,"z":143},{"x":92,"z":143}],
    cover:[],
    sites:[{"x":76,"z":47,"y":0,"id":"bus-bays","name":"Bus bays","radius":4},{"x":75,"z":108,"y":0,"id":"crossing","name":"Mall crossing","radius":4},{"x":75,"z":146.5,"y":0,"id":"pool-door","name":"Pool door","radius":4}],
  },
  {
    // The river park for eight a side (bishan-scene.ts): the park between Marymount Road and Bishan Road, both banks,
    // with the river down its length. One team starts on the north bank at each end, by the pavilion and by Bishan Road. The river is waded anywhere and
    // crossed dry by two footbridges and two lines of stepping stones. The rings are in the middle, the same distance
    // from both: at the bend on the north bank, on the peninsula inside it and on the playground lawn. Its cover is
    // the place itself: trees, boulders, the pavilion, the shelters, the café and the banks.
    id:"bishan-river",
    region:"bishan",
    name:"Bishan · River park",
    size:"large",
    description:"Eight a side down the river park, both banks. Wade the river anywhere, or cross dry by a footbridge or the stepping stones.",
    bounds:{"minX":-128,"maxX":128,"minZ":-106,"maxZ":14},
    spawns:{"alpha":[{"x":-98,"z":-88},{"x":-98,"z":-80},{"x":-98,"z":-72},{"x":-92,"z":-76},{"x":-92,"z":-84},{"x":-86,"z":-70},{"x":-92,"z":-66},{"x":-86,"z":-96}],"bravo":[{"x":122,"z":-88},{"x":122,"z":-80},{"x":122,"z":-72},{"x":116,"z":-76},{"x":116,"z":-84},{"x":110,"z":-80},{"x":110,"z":-72},{"x":104,"z":-82}]},
    patrols:[{"x":10,"z":-95},{"x":18,"z":-49.5},{"x":18,"z":-25},{"x":-60,"z":-70},{"x":-80,"z":-52},{"x":-80,"z":0},{"x":-45,"z":-60},{"x":-22,"z":-30},{"x":48,"z":-91},{"x":68,"z":-66},{"x":80,"z":-48},{"x":80,"z":4},{"x":-30,"z":-12},{"x":50,"z":-14},{"x":-96,"z":-70},{"x":96,"z":-72},{"x":-60,"z":-96},{"x":60,"z":-97},{"x":-100,"z":-20},{"x":100,"z":3},{"x":0,"z":-8},{"x":41,"z":2}],
    cover:[],
    sites:[{"x":10,"z":-95,"y":0,"id":"bend","name":"The bend","radius":4},{"x":18,"z":-49.5,"y":0,"id":"peninsula","name":"Peninsula","radius":4},{"x":18,"z":-25,"y":0,"id":"playground-lawn","name":"Playground lawn","radius":4}],
  },
  {
    // Punggol Point (punggol-scene.ts): the plaza at the jetty's foot, the jetty and the lookout, the beach with its
    // boulders and seat walls, and the park behind them with the lily pond, the playground, three shelters and the
    // barbecue pits. One team starts at the end of Old Punggol Road, the other by the toilet block on Punggol Point
    // Road. The rings are in a line between them. No match-only cover.
    id:"punggol-point",
    region:"punggol",
    name:"Punggol · Punggol Point",
    description:"The jetty, the beach and the park behind them. Cross the plaza in the open, or go round by the pond and the playground.",
    bounds:{"minX":6,"maxX":114,"minZ":-230,"maxZ":-138},
    spawns:{"alpha":[{"x":23,"z":-182},{"x":23,"z":-176},{"x":23,"z":-170},{"x":23,"z":-164},{"x":23,"z":-158},{"x":23,"z":-152}],"bravo":[{"x":110,"z":-178},{"x":110,"z":-172},{"x":110,"z":-166},{"x":110,"z":-160},{"x":110,"z":-154},{"x":106,"z":-157}]},
    patrols:[{"x":62,"z":-188},{"x":70,"z":-175},{"x":60,"z":-150},{"x":40,"z":-177},{"x":86,"z":-186},{"x":28,"z":-150},{"x":92,"z":-150},{"x":64,"z":-204},{"x":29,"z":-196},{"x":24,"z":-166},{"x":100,"z":-172}],
    cover:[],
    sites:[{"x":62,"z":-188,"y":0,"id":"jetty-plaza","name":"Jetty plaza","radius":4},{"x":70,"z":-175,"y":0,"id":"playground","name":"Playground","radius":4},{"x":60,"z":-150,"y":0,"id":"park-walk","name":"Park walk","radius":4}],
  },
  {
    // One Punggol and the bus interchange (punggol-scene.ts): the hawker centre's open hall with its stalls and tables,
    // the library block, the lane between it and the interchange, and the bays with their buses and queue rails. One
    // team starts on Punggol Central's pavement, the other on the lawn to the south, and every ring is on the line
    // half way between them. No match-only cover.
    id:"punggol-hawker",
    region:"punggol",
    name:"Punggol · One Punggol",
    description:"A hawker hall, a library block and a bus interchange side by side. Fight across them, through the stalls, down the lane and among the buses.",
    bounds:{"minX":-94,"maxX":76,"minZ":64,"maxZ":124},
    spawns:{"alpha":[{"x":-22,"z":70},{"x":-17,"z":70},{"x":-12,"z":70},{"x":-7,"z":70},{"x":-2,"z":70},{"x":3,"z":70}],"bravo":[{"x":-22,"z":120},{"x":-17,"z":120},{"x":-12,"z":120},{"x":-7,"z":120},{"x":-2,"z":120},{"x":3,"z":120}]},
    patrols:[{"x":-70,"z":93},{"x":-12,"z":93},{"x":19.5,"z":92},{"x":40,"z":92},{"x":-70,"z":70},{"x":-70,"z":116},{"x":-12,"z":78},{"x":-12,"z":108},{"x":12.5,"z":81},{"x":56,"z":92},{"x":34,"z":106.5},{"x":-90,"z":93}],
    cover:[],
    sites:[{"x":19.5,"z":92,"y":0,"id":"bus-bays","name":"Bus bays","radius":4},{"x":-12,"z":93,"y":0,"id":"library-lane","name":"Library lane","radius":4},{"x":-70,"z":93,"y":0,"id":"hawker-hall","name":"Hawker hall","radius":4}],
  },
  {
    // The waterway for eight a side (punggol-scene.ts, docs/LARGE-MATCHES.md): both banks between Punggol Road and the
    // LRT, with Waterway Point and the town square on the south one. Both teams start on the south bank, one on the
    // lawn north of SAFRA by the Kelong Bridge's landing and one between Punggol Walk and the viaduct by the deck
    // under it, so each has a way over at hand and the Adventure Bridge is between them. The rings are in the
    // middle: on the town square, on the north bank's lawn and in the mall's court. No match-only cover.
    id:"punggol-waterway",
    region:"punggol",
    name:"Punggol · Waterway",
    size:"large",
    description:"Eight a side along the waterway, both banks, with Waterway Point in the middle. Three bridges cross it and none is safe.",
    bounds:{"minX":-104,"maxX":110,"minZ":-124,"maxZ":34},
    spawns:{"alpha":[{"x":-90,"z":-31},{"x":-86,"z":-31.5},{"x":-82,"z":-32},{"x":-78,"z":-32},{"x":-74,"z":-33},{"x":-70,"z":-34},{"x":-66,"z":-35},{"x":-62,"z":-36}],"bravo":[{"x":70,"z":-30},{"x":70,"z":-25},{"x":70,"z":-20},{"x":70,"z":-15},{"x":74,"z":-30},{"x":74,"z":-25},{"x":74,"z":-20},{"x":74,"z":-15}]},
    patrols:[{"x":4,"z":-34},{"x":2,"z":1},{"x":10,"z":-96},{"x":-98,"z":-12},{"x":103,"z":4},{"x":-40,"z":-48},{"x":-40,"z":-97},{"x":24,"z":-90},{"x":78,"z":-78},{"x":78,"z":-36},{"x":63,"z":-10},{"x":-40,"z":0},{"x":-70,"z":-40},{"x":-20,"z":-47},{"x":46,"z":-36},{"x":-60,"z":-100},{"x":52,"z":-84},{"x":-69,"z":11},{"x":66,"z":26},{"x":-40,"z":-73},{"x":24,"z":-61},{"x":-10,"z":-90},{"x":10,"z":20},{"x":90,"z":-20}],
    cover:[],
    sites:[{"x":4,"z":-34,"y":0,"id":"town-square","name":"Town square","radius":4},{"x":10,"z":-96,"y":0,"id":"north-lawn","name":"North bank pavilion","radius":4},{"x":2,"z":1,"y":0,"id":"mall-court","name":"Waterway Point court","radius":4}],
  },
  {
    // The Science Centre on the lake's east shore (jurong-lake-scene.ts): the forecourt of outdoor exhibits between the
    // Omni-Theatre's drum and the hall, the way through the hall, and the plant yard behind it. One team starts on the
    // lake's side and the other on Jurong Town Hall Road's, so the fight is across the building and every ring is half
    // way between them. No match-only cover.
    id:"jurong-science",
    region:"jurong-lake",
    name:"Jurong Lake · Science Centre",
    description:"The Science Centre between the lake and the road. Go through the hall, round the Omni-Theatre's drum past the exhibits, or behind by the plant yard.",
    bounds:{"minX":-28,"maxX":46,"minZ":10,"maxZ":118},
    spawns:{"alpha":[{"x":-11.5,"z":36},{"x":-11.5,"z":46},{"x":-11.5,"z":56},{"x":-11.5,"z":66},{"x":-11.5,"z":86},{"x":-11.5,"z":96}],"bravo":[{"x":39,"z":36},{"x":39,"z":46},{"x":39,"z":56},{"x":39,"z":66},{"x":39,"z":86},{"x":39,"z":96}]},
    patrols:[{"x":14,"z":47.5},{"x":14,"z":78},{"x":14,"z":110},{"x":-10,"z":24},{"x":38,"z":24},{"x":-10,"z":108},{"x":38,"z":108},{"x":-9,"z":78},{"x":37,"z":78},{"x":-8,"z":56},{"x":37,"z":56}],
    cover:[],
    sites:[{"x":14,"z":47.5,"y":0,"id":"omni-forecourt","name":"Omni-Theatre forecourt","radius":4},{"x":14,"z":78,"y":0,"id":"hall-way","name":"Way through the hall","radius":4},{"x":14,"z":110,"y":0,"id":"plant-yard","name":"Plant yard","radius":4}],
  },
  {
    // Lakeside Garden's north end (jurong-lake-scene.ts): the station's forecourt, Forest Ramble's towers and steppers,
    // the butterfly garden's hedges and seat walls, a rest shelter, and Clusia Cove's shelter and seat walls, between
    // Yuan Ching Road and the lake. One team starts by the station's forecourt and the other south of the cove; the
    // rings lie in a row across the butterfly garden half way between them. No match-only cover.
    id:"jurong-lakeside",
    region:"jurong-lake",
    name:"Jurong Lake · Lakeside Garden",
    description:"The west shore between the station and the cove. Come through the play garden or the cove, along the shore or down the road side, and hold the hedges between.",
    bounds:{"minX":-224,"maxX":-172,"minZ":-124,"maxZ":8},
    spawns:{"alpha":[{"x":-213,"z":-101},{"x":-208,"z":-101},{"x":-203,"z":-101},{"x":-193,"z":-101},{"x":-188,"z":-101},{"x":-183,"z":-101}],"bravo":[{"x":-214,"z":-2},{"x":-209,"z":-2},{"x":-204,"z":-2},{"x":-198,"z":-2},{"x":-193,"z":-2},{"x":-188,"z":-2}]},
    patrols:[{"x":-198,"z":-54},{"x":-212,"z":-56},{"x":-184,"z":-56},{"x":-203,"z":-90},{"x":-190,"z":-84},{"x":-214,"z":-78},{"x":-196,"z":-38},{"x":-186,"z":-30},{"x":-213,"z":-22},{"x":-198,"z":-64},{"x":-198,"z":-46}],
    cover:[],
    sites:[{"x":-198,"z":-54,"y":0,"id":"garden-walk","name":"Garden walk","radius":4},{"x":-212,"z":-56,"y":0,"id":"road-lawn","name":"Road-side lawn","radius":4},{"x":-184,"z":-56,"y":0,"id":"shore-lawn","name":"Shore lawn","radius":4}],
  },
  {
    // The large arena: the town centre round Jurong East station (jurong-lake-scene.ts). Westgate and Jem with their
    // courts, galleries and four ways through each, the station's plaza between them under the link bridge, the
    // concourse under the tracks and the forecourts on Jurong Gateway Road. One team starts under the viaduct's north
    // side by Boon Lay Way and the other across Jurong Gateway Road by the bus interchange; all three rings are on the
    // line half way between. No match-only cover.
    id:"jurong-gateway",
    region:"jurong-lake",
    name:"Jurong Lake · Jurong Gateway",
    size:"large",
    description:"Eight a side through Westgate, Jem and the station's plaza. Hold the two courts and the plaza, at the ground or from the galleries and the link bridge.",
    bounds:{"minX":60,"maxX":208,"minZ":-152,"maxZ":-12},
    spawns:{"alpha":[{"x":84,"z":-143},{"x":94,"z":-143},{"x":104,"z":-143},{"x":114,"z":-143},{"x":154,"z":-143},{"x":164,"z":-143},{"x":174,"z":-143},{"x":184,"z":-143}],"bravo":[{"x":72,"z":-22},{"x":82,"z":-22},{"x":92,"z":-22},{"x":102,"z":-22},{"x":112,"z":-22},{"x":122,"z":-22},{"x":150,"z":-20},{"x":160,"z":-18}]},
    patrols:[{"x":134,"z":-82},{"x":96,"z":-82},{"x":172,"z":-82},{"x":96,"z":-118},{"x":172,"z":-118},{"x":96,"z":-46},{"x":172,"z":-46},{"x":134,"z":-100},{"x":128,"z":-46},{"x":66,"z":-82},{"x":203,"z":-82},{"x":128,"z":-124},{"x":134,"z":-58}],
    cover:[],
    sites:[{"x":134,"z":-82,"y":0,"id":"station-plaza","name":"Station plaza","radius":4},{"x":96,"z":-82,"y":0,"id":"westgate-court","name":"Westgate court","radius":4},{"x":172,"z":-82,"y":0,"id":"jem-court","name":"Jem court","radius":4}],
  },
  {
    // Marsiling Mall (woodlands-scene.ts): the hawker centre's hall with its stalls and stone tables, Marsiling
    // station's piers, ticket hall and stairs under the tracks, the station's forecourt and the north end of Marsiling
    // Park. One team starts on Woodlands Centre Road's side and the other on Woodlands Square's, so the fight is across
    // the place and every ring is about half way between them. No match-only cover.
    id:"woodlands-marsiling",
    region:"woodlands",
    name:"Woodlands · Marsiling Mall",
    description:"The hawker centre, the station and the park's gate. Go through the hall between the tables, under the tracks past the ticket hall, or round by the forecourt.",
    bounds:{"minX":-166,"maxX":-66,"minZ":-28,"maxZ":50},
    spawns:{"alpha":[{"x":-157,"z":-21},{"x":-157,"z":-15},{"x":-158,"z":0},{"x":-158,"z":6},{"x":-150,"z":30},{"x":-150,"z":36}],"bravo":[{"x":-73,"z":-20},{"x":-73,"z":-14},{"x":-73,"z":-4},{"x":-73,"z":2},{"x":-73,"z":30},{"x":-73,"z":36}]},
    patrols:[{"x":-117,"z":-6},{"x":-116,"z":19},{"x":-110,"z":40},{"x":-135,"z":-1.5},{"x":-104,"z":-1.5},{"x":-147,"z":11.5},{"x":-90,"z":11.5},{"x":-146,"z":24},{"x":-86,"z":22},{"x":-132,"z":44},{"x":-100,"z":45},{"x":-125,"z":-24}],
    cover:[],
    sites:[{"x":-117,"z":-6,"y":0,"id":"hawker-hall","name":"Hawker hall","radius":4},{"x":-116,"z":19,"y":0,"id":"under-tracks","name":"Under the tracks","radius":4},{"x":-110,"z":40,"y":0,"id":"park-gate","name":"Park gate","radius":4}],
  },
  {
    // The large arena: the town centre round Woodlands station (woodlands-scene.ts). Causeway Point with its court,
    // galleries and four ways through, the station's plaza under the link bridge, the concourse under the tracks, the
    // Civic Centre and its square, and the taxi stand on Avenue 7's side. One team starts under the viaduct's north
    // side by the bus interchange and Woods Square and the other on the lawn across Woodlands Avenue 5; all three
    // rings are on the line half way between. No match-only cover.
    id:"woodlands-centre",
    region:"woodlands",
    name:"Woodlands · Town centre",
    size:"large",
    description:"Eight a side through Causeway Point, the station's plaza and the civic square. Hold the plaza, the mall's court and the taxi stand, at the ground or from the galleries and the link bridge.",
    bounds:{"minX":-50,"maxX":108,"minZ":4,"maxZ":124},
    spawns:{"alpha":[{"x":24,"z":11},{"x":32,"z":11},{"x":40,"z":11},{"x":48,"z":11},{"x":56,"z":11},{"x":64,"z":11.5},{"x":72,"z":11.5},{"x":80,"z":11}],"bravo":[{"x":20,"z":117.5},{"x":28,"z":117.5},{"x":36,"z":117.5},{"x":44,"z":117.5},{"x":52,"z":117.5},{"x":70,"z":117.5},{"x":78,"z":117.5},{"x":12,"z":117.5}]},
    patrols:[{"x":14,"z":64},{"x":60,"z":64},{"x":98,"z":62},{"x":60,"z":35.5},{"x":60,"z":84.5},{"x":14,"z":34},{"x":3,"z":90},{"x":-18,"z":74},{"x":-48,"z":60},{"x":98,"z":36},{"x":98,"z":88},{"x":35.5,"z":60},{"x":60,"z":96}],
    cover:[],
    sites:[{"x":14,"z":64,"y":0,"id":"station-plaza","name":"Station plaza","radius":4},{"x":60,"z":64,"y":0,"id":"mall-court","name":"Causeway Point court","radius":4},{"x":98,"z":62,"y":0,"id":"taxi-stand","name":"Taxi stand","radius":4}],
  },
  {
    // Ubin's own village (pulau-ubin-scene.ts): the street between its shop rows, the lane behind them with the kampong
    // well, and the square the jetty comes in to. One team starts at the street's west end and the other at its east, and
    // the three rings lie on the line half way between. The rain tree by the crossing comes down over the jetty road.
    // No match-only cover.
    id:"ubin-village",
    region:"pulau-ubin",
    name:"Pulau Ubin · Village street",
    description:"Fight through the shop rows and out over the street, hold the well among the kampong houses, or take the square by the jetty. The corner shophouse has rooms upstairs, and the rain tree beside it does not stand for the whole match.",
    bounds:{"minX":-76,"maxX":76,"minZ":40,"maxZ":162},
    spawns:{"alpha":[{"x":-70,"z":120},{"x":-66,"z":124},{"x":-62,"z":120},{"x":-58,"z":124},{"x":-70,"z":128},{"x":-62,"z":128}],"bravo":[{"x":66,"z":103},{"x":70,"z":108},{"x":60,"z":104},{"x":70,"z":116},{"x":72,"z":96},{"x":74,"z":102}]},
    patrols:[{"x":-4,"z":105},{"x":0,"z":51},{"x":0,"z":143},{"x":-34,"z":102},{"x":36,"z":105},{"x":-12,"z":80},{"x":10,"z":81},{"x":-30,"z":148},{"x":30,"z":149},{"x":-28,"z":50},{"x":38,"z":54}],
    cover:[],
    sites:[{"x":-4,"z":105,"y":0,"id":"village-crossing","name":"Village crossing","radius":4},{"x":0,"z":51,"y":1.4,"id":"kampong-well","name":"Kampong well","radius":4},{"x":0,"z":143,"y":0,"id":"jetty-square","name":"Jetty square","radius":4}],
  },
  {
    // Ubin Quarry's works (pulau-ubin-scene.ts): the floor of the pit with its dressed stone and the roofless engine house,
    // the road along its south rim four metres above, and the head of the creek in the trees beyond. Two ramps and a flight
    // of steps join the first two; the old lookout sees over the floor. No match-only cover.
    id:"ubin-quarry",
    region:"pulau-ubin",
    name:"Pulau Ubin · Quarry works",
    description:"Go down either ramp or the steps to the old works on the quarry's floor, hold the road along the rim above it, or cut through the trees to the head of the creek. The lookout on the west rim sees the floor, and everybody on the floor sees the lookout.",
    bounds:{"minX":-200,"maxX":-52,"minZ":-70,"maxZ":32},
    spawns:{"alpha":[{"x":-186,"z":-28},{"x":-186,"z":-20},{"x":-190,"z":-12},{"x":-180,"z":-14},{"x":-192,"z":-24},{"x":-184,"z":-6}],"bravo":[{"x":-60,"z":-20},{"x":-58,"z":-12},{"x":-66,"z":-10},{"x":-64,"z":-26},{"x":-60,"z":-4},{"x":-68,"z":-2}]},
    patrols:[{"x":-118,"z":-57},{"x":-122,"z":-22},{"x":-124,"z":12},{"x":-98,"z":-56},{"x":-138,"z":-56},{"x":-150,"z":-24},{"x":-92,"z":-24},{"x":-152,"z":17},{"x":-104,"z":20}],
    cover:[],
    sites:[{"x":-118,"z":-57,"y":0,"id":"works-floor","name":"Works floor","radius":4},{"x":-122,"z":-22,"y":5.7,"id":"rim-road","name":"Rim road","radius":4},{"x":-124,"z":11,"y":1.3,"id":"creek-head","name":"Creek head","radius":4}],
  },
  {
    // Chek Jawa (pulau-ubin-scene.ts): the fork in the durian road, a glade north of it, and the deck under the viewing
    // tower out in the mangroves, which boards reach from both shores and from the land between. No match-only cover.
    id:"ubin-chek-jawa",
    region:"pulau-ubin",
    name:"Pulau Ubin · Chek Jawa",
    description:"Fight for the fork in the road, the glade in the trees behind it and the deck under the viewing tower, out among the mangroves. The tower and the cottage's balcony look down on all of it, and there is nowhere to hide on the way up the tower.",
    bounds:{"minX":116,"maxX":244,"minZ":-10,"maxZ":118},
    spawns:{"alpha":[{"x":122,"z":29},{"x":128,"z":34},{"x":122,"z":38},{"x":130,"z":42},{"x":123,"z":46},{"x":129,"z":28}],"bravo":[{"x":208,"z":13},{"x":212,"z":9},{"x":208,"z":5},{"x":214,"z":3},{"x":210,"z":-2},{"x":219,"z":5}]},
    patrols:[{"x":183.2,"z":90},{"x":178,"z":42},{"x":167,"z":10},{"x":146,"z":48},{"x":196,"z":38},{"x":148,"z":84},{"x":219,"z":70},{"x":152,"z":12},{"x":190,"z":12},{"x":176,"z":56}],
    cover:[],
    sites:[{"x":178,"z":42,"y":0.4,"id":"durian-fork","name":"Durian fork","radius":4},{"x":183.2,"z":90,"y":0,"id":"tower-deck","name":"Tower deck","radius":4},{"x":167,"z":10,"y":5.6,"id":"apple-glade","name":"Sea apple glade","radius":4}],
  },
  {
    // The large arena: the kampong between Pekan Quarry and the old plantation. The well among the houses, the fruit trees
    // up the lane and the clearing below Puaka Hill, one behind the other, all half way across. No match-only cover.
    id:"ubin-kampong",
    region:"pulau-ubin",
    name:"Pulau Ubin · Kampong lanes",
    size:"large",
    description:"Eight a side through the kampong. Hold the well between the houses, the orchard up the lane and the clearing under Puaka Hill, by way of the bending lanes, the back doors or the edge of the forest.",
    bounds:{"minX":-104,"maxX":112,"minZ":-40,"maxZ":84},
    spawns:{"alpha":[{"x":-88,"z":22},{"x":-80,"z":22},{"x":-72,"z":20},{"x":-64,"z":22},{"x":-84,"z":14},{"x":-74,"z":10},{"x":-66,"z":12},{"x":-90,"z":8}],"bravo":[{"x":84,"z":44},{"x":90,"z":42},{"x":78,"z":60},{"x":76,"z":68},{"x":84,"z":56},{"x":92,"z":50},{"x":98,"z":42},{"x":78,"z":76}]},
    patrols:[{"x":0,"z":51},{"x":8,"z":18.5},{"x":16,"z":-18},{"x":-28,"z":40},{"x":36,"z":46},{"x":40,"z":20},{"x":-20,"z":20},{"x":36,"z":-2},{"x":-28,"z":-4},{"x":-12,"z":80},{"x":32,"z":78},{"x":58,"z":58},{"x":-46,"z":27}],
    cover:[],
    sites:[{"x":0,"z":51,"y":1.4,"id":"kampong-well","name":"Kampong well","radius":4},{"x":8,"z":18.5,"y":3.8,"id":"orchard-path","name":"Orchard path","radius":4},{"x":16,"z":-18,"y":1.3,"id":"hill-clearing","name":"Hill clearing","radius":4}],
  },
  {
    // The Cool House and what lies round it (botanic-gardens-scene.ts): the glasshouse with its bank and deck, the hedged
    // Healing Garden on its west, the mouth of the ravine and the wood on its east, and the lawn on its north where the
    // tree comes down. One team starts by Tyersall Avenue and the other in the grove by Symphony Lake. No match-only cover.
    id:"gardens-cool-house",
    region:"botanic-gardens",
    name:"Botanic Gardens · Cool House",
    description:"Go through the glasshouse or over its deck, round by the hedges of the Healing Garden, or up the rocks at the ravine's mouth. The tree on the north lawn does not stand for the whole match.",
    bounds:{"minX":-194,"maxX":-48,"minZ":-218,"maxZ":-112},
    spawns:{"alpha":[{"x":-188,"z":-186},{"x":-188,"z":-180},{"x":-186,"z":-160},{"x":-182,"z":-187},{"x":-190,"z":-164},{"x":-184,"z":-170}],"bravo":[{"x":-66,"z":-198},{"x":-72,"z":-204},{"x":-72,"z":-196},{"x":-66,"z":-190},{"x":-60,"z":-174},{"x":-56,"z":-168}]},
    patrols:[{"x":-128,"z":-194},{"x":-156,"z":-136},{"x":-92,"z":-152},{"x":-128,"z":-166},{"x":-156,"z":-168},{"x":-110,"z":-190},{"x":-118,"z":-128},{"x":-160,"z":-188},{"x":-134,"z":-150},{"x":-76,"z":-176},{"x":-94,"z":-119}],
    cover:[],
    sites:[{"x":-128,"z":-194,"y":0,"id":"north-lawn","name":"North lawn","radius":4},{"x":-156,"z":-136,"y":0,"id":"healing-garden","name":"Healing Garden","radius":4},{"x":-92,"z":-152,"y":0,"id":"ravine-mouth","name":"Ravine mouth","radius":4}],
  },
  {
    // The Botany Centre inside Tanglin Gate: its open ground floor with a room on each side, the upper floors with their
    // bridge, the paved court between it, Holttum Hall and the Green Gallery, and the wedding lawn behind them. One team
    // starts by the valley walk and the other under the trees past the north block. No match-only cover.
    id:"gardens-tanglin-gate",
    region:"botanic-gardens",
    name:"Botanic Gardens · Botany Centre",
    description:"Under the Botany Centre, through the court behind it and across a lawn laid for a wedding. The library and the herbarium upstairs look down on two of the three rings and are joined by a bridge.",
    bounds:{"minX":-10,"maxX":164,"minZ":134,"maxZ":234},
    spawns:{"alpha":[{"x":0,"z":214},{"x":-6,"z":194},{"x":2,"z":196},{"x":2,"z":188},{"x":2,"z":178},{"x":4,"z":170}],"bravo":[{"x":150,"z":214},{"x":150,"z":204},{"x":148,"z":196},{"x":148,"z":188},{"x":148,"z":178},{"x":148,"z":166}]},
    patrols:[{"x":66,"z":214},{"x":78,"z":191},{"x":74,"z":150},{"x":47,"z":214},{"x":80.5,"z":211},{"x":36,"z":190},{"x":104,"z":184},{"x":52,"z":160},{"x":98,"z":160},{"x":66,"z":228},{"x":112,"z":215}],
    cover:[],
    sites:[{"x":66,"z":214,"y":0,"id":"arcade","name":"Botany Centre arcade","radius":4},{"x":78,"z":191,"y":0,"id":"gallery-court","name":"Gallery court","radius":4},{"x":74,"z":150,"y":0,"id":"wedding-lawn","name":"Wedding lawn","radius":4}],
  },
  {
    // The large arena: Palm Valley from the orchid terraces to the edge of the rain forest. The Orchid Garden's court, the
    // lawn among the palm beds and a glade under the first big trees, all half way down the valley's sides. One team starts
    // on Orchid Plaza and the other at the head of Symphony Lawn, each across the whole width. No match-only cover.
    id:"gardens-palm-valley",
    region:"botanic-gardens",
    name:"Botanic Gardens · Palm Valley",
    size:"large",
    description:"Eight a side across the valley. Hold the Orchid Garden's court, the lawn between the palm beds and the glade at the forest's edge, from the terraces, behind the stone beds or up on the canopy walk's lookout.",
    bounds:{"minX":-92,"maxX":132,"minZ":-126,"maxZ":32},
    spawns:{"alpha":[{"x":-26,"z":15},{"x":-16,"z":15},{"x":-10,"z":15},{"x":0,"z":15},{"x":14,"z":14},{"x":28,"z":14},{"x":36,"z":14},{"x":46,"z":15}],"bravo":[{"x":-12,"z":-110},{"x":-4,"z":-110},{"x":4,"z":-110},{"x":20,"z":-109},{"x":28,"z":-122},{"x":44,"z":-110},{"x":52,"z":-108},{"x":60,"z":-108}]},
    patrols:[{"x":16,"z":-46},{"x":-62,"z":-42},{"x":95,"z":-50},{"x":-20,"z":-46},{"x":56,"z":-46},{"x":6,"z":-76},{"x":30,"z":-80},{"x":-84,"z":-44},{"x":118,"z":-46},{"x":-50,"z":-84},{"x":84,"z":-78},{"x":0,"z":-10},{"x":44,"z":-8},{"x":86,"z":-24}],
    cover:[],
    sites:[{"x":16,"z":-46,"y":4.7,"id":"valley-lawn","name":"Palm Valley lawn","radius":4},{"x":-62,"z":-42,"y":4.2,"id":"orchid-court","name":"Orchid court","radius":4},{"x":95,"z":-50,"y":6.3,"id":"forest-glade","name":"Forest glade","radius":4}],
  },
] satisfies readonly (TeamDeathmatchArea & {sites:readonly ControlSite[]})[];

export const DRAGON_CONTROL_SITES:readonly ControlSite[] = [{"x":9,"z":-50,"y":0,"id":"west-courtyard","name":"West courtyard","radius":4},{"x":89,"z":-50,"y":0,"id":"east-courtyard","name":"East courtyard","radius":4},{"x":43,"z":-20,"y":0,"id":"dragon-approach","name":"Dragon approach","radius":4}];
