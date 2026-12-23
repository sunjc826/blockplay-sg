import { VEGETATION_SITES } from './vegetation-sites';
import type { RegionId } from './region-ids';
import { MARINA_LAYOUT_SCALE } from './marina-layout';
import { QUEENSTOWN_HDB_BLOCKS } from './queenstown-housing-layout';
import { slabPoint, YISHUN_SLABS } from './yishun-layout';
import { RAFFLES_ROWS, rowPoint } from './raffles-layout';
import { TAMPINES_SLABS } from './tampines-layout';
import { TOA_PAYOH_SLABS } from './toa-payoh-layout';
import { BISHAN_SLABS } from './bishan-layout';
import { PUNGGOL_SLABS } from './punggol-layout';
import { JURONG_SLABS } from './jurong-lake-layout';
import { WOODLANDS_SLABS } from './woodlands-layout';
import { HARBOURFRONT_SLABS } from './harbourfront-layout';

/** These are furnishing strips attached to existing authored places, not
 * surveyed Singapore coordinates. Read docs/SINGAPORE-PROP-RESEARCH.md for
 * typology evidence; each feature names the source geometry in its scene. */
export type Furnishing = 'home-plants' | 'dry-trough' | 'climbing-pot' | 'fern-pot' | 'fern-bed' | 'forest-ferns' | 'shade-tree' | 'coastal-tree' | 'native-tree' | 'hawker' | 'tray-return' | 'kopitiam' | 'outdoor-dining' | 'shopfront' | 'loading' | 'workshop' | 'rest' | 'picnic' | 'chess' | 'mail' | 'estate-collection' | 'cycle-parking';
export interface StreetPropSite {
  id: string; feature: string; furnishing: Furnishing;
  from: readonly [number,number]; to: readonly [number,number];
  spacing: number; yaw: number; groundOffset: number;
}
function strip(id:string,feature:string,furnishing:Furnishing,from:readonly [number,number],to:readonly [number,number],spacing=8,yaw=0,groundOffset=.025):StreetPropSite {
  return {id,feature,furnishing,from,to,spacing,yaw,groundOffset};
}
const point=(id:string,feature:string,furnishing:Furnishing,x:number,z:number,yaw=0,groundOffset=.025)=>strip(id,feature,furnishing,[x,z],[x,z],1,yaw,groundOffset);
const pi=Math.PI;
export const STREET_PROP_SITES: Record<RegionId,readonly StreetPropSite[]> = {
  'queenstown': [
    ...QUEENSTOWN_HDB_BLOCKS.flatMap(b=>[
      strip(`${b.id}-social`,`${b.label} sheltered void deck`,'chess',[b.x-18,b.z-1],[b.x-6,b.z-1],12),
      point(`${b.id}-mail`,`${b.label} lift-lobby side`,'mail',b.x+11,b.z-3),
      point(`${b.id}-collection`,`${b.label} exterior collection apron`,'estate-collection',b.x+18,b.z+12),
    ]),
    strip('shop-dining','Neighbourhood food-shop frontage','kopitiam',[47,1],[99,1],6),
    strip('tanglin-shops','Tanglin service row front apron','outdoor-dining',[-216,61],[-180,61],9),
    strip('commonwealth-garden','Commonwealth garden sheltered seating','picnic',[-207,-152],[-183,-152],12),
  ],
  'chinatown': [
    ...[-25,-11].map((z,i)=>strip(`complex-dining-${i}`,'Chinatown Complex covered dining floor','hawker',[-142,z],[-98,z],6,0)),
    point('complex-return-west','Complex dining aisle end','tray-return',-132,4,pi),
    point('complex-return-east','Complex dining aisle end','tray-return',-106,4,pi),
    strip('smith-dining','Smith Street food terrace edge','kopitiam',[-42,77],[18,77],8,0),
    strip('pagoda-front','Pagoda shopfront edge outside through lane','shopfront',[-44,-4],[16,-4],12,pi),
    strip('complex-deliveries','Hokien Street rear service edge','loading',[-44,-75],[18,-75],14,pi),
  ],
  'raffles-place': [
    // Tables stand just outside the five-foot way of each Boat Quay row, on the river side, clear of the lane by the rail.
    ...RAFFLES_ROWS.filter(row=>row.id.startsWith('bq')&&row.long>20).map(row=>strip(`quay-dining-${row.id}`,'Boat Quay café frontage','outdoor-dining',rowPoint(row,-row.long/2+3,row.front*(row.deep/2+2.2)) as [number,number],rowPoint(row,row.long/2-3,row.front*(row.deep/2+2.2)) as [number,number],4)),
    strip('river-rest','Paved quay promenade facing river','rest',[24,-102.6],[142,-102.8],12,0),
    strip('satay-street','Satay street beside the market','hawker',[62,160],[62,212],9),
    strip('market-front','Lau Pa Sat-inspired market edge','kopitiam',[-38,219],[38,219],7,pi),
  ],
  'marina-bay': [
    ...[-185,-133,-81,67,119,171].map(x=>strip(`retail-${x}`,'Southern promenade retail frontage','outdoor-dining',[x-13,221],[x+13,221],9,pi)),
    // Tables along the five-foot way of the Boat Quay shophouses (marina-river), facing the river.
    strip('boat-quay-dining','Boat Quay shophouse frontage','outdoor-dining',[-195.5,-173.2],[-156.8,-153.8],9,-.464),
  ].map(s=>({...s,from:s.from.map(v=>v*MARINA_LAYOUT_SCALE) as [number,number],to:s.to.map(v=>v*MARINA_LAYOUT_SCALE) as [number,number]})),
  'little-india': [
    ...[-178,-162].map(x=>strip(`tekka-${x}`,'Tekka market interior dining bays','hawker',[x,73],[x,121],6,0)),
    point('tekka-return','Tekka dining aisle south end','tray-return',-184,129,pi),
    strip('arcade-pots','Arcade front on Hastings Road','shopfront',[-82,125.2],[-60,125.2],10),
    strip('mustafa-deliveries','Mustafa covered walk','loading',[52,-131],[100,-131],14,pi),
    strip('green-rest','Kampong Kapor green edge','rest',[112,118],[160,118],20,pi),
    strip('race-course-dining','Race Course Road restaurant fronts','kopitiam',[-136.8,-126.7],[-148.1,-106.8],8),
    strip('campbell-pots','Campbell Lane shop fronts','shopfront',[-88,47],[-66,45.5],11,pi),
  ],
  'katong-joo-chiat': [
    strip('dunman-dining-north','Dunman Food Centre tables by the north stalls','hawker',[-207,-11],[-171,-11],7,0),
    strip('dunman-dining-south','Dunman Food Centre tables by the south stalls','hawker',[-207,15],[-171,15],7,0),
    point('dunman-return','Dunman Food Centre south-west corner bay','tray-return',-210.5,19,pi/2),
    strip('haig-social','Haig Road flats void deck','chess',[-243,-182],[-229,-182],14),
    strip('red-house-dining','Red House verandah tables','kopitiam',[-239.2,112],[-211.84,112],6.84),
    strip('square-rest','Katong Square courtyard seats','rest',[-122,170],[-108,170],14),
    strip('parkway-rest','Parkway Parade forecourt seats','rest',[78,160.4],[92,160.4],14,pi),
  ],
  'kampong-glam': [
    strip('haji-dining','Bali Lane cafe lawn','outdoor-dining',[158,38],[158.6,54],8,pi/2),
    strip('bussorah-west','Bussorah café frontage outside central palm walk','outdoor-dining',[-5,-108],[-5,-46],9,pi/2),
    strip('bussorah-east','Bussorah café frontage outside central palm walk','outdoor-dining',[25,-108],[25,-46],9,-pi/2),
    strip('textile-pots','Arab Street textile frontage','shopfront',[83.6,-90],[84.4,-42],11,-pi/2),
  ],
  'tuas': [
    strip('workshop-apron','Terrace workshops, by the lorry park shutters; the lane is left clear','workshop',[16,-153],[40,-153],12,pi),
    strip('container-service','Container port, the quay beyond the last block','loading',[-156,172],[-144,172],12,pi),
    point('terminus-cycles','Tuas Link forecourt parking bay','cycle-parking',-55.4,-148),
  ],
  'harbourfront': [
    strip('mall-dining','VivoCity waterfront restaurant frontage','outdoor-dining',[26,109.4],[84,109.4],29,pi),
    strip('centre-dining','HarbourFront Centre arcade frontage','outdoor-dining',[-78,64.5],[-36,64.5],14,pi),
    strip('distripark-service','Keppel Distripark loading apron','loading',[158,-44.6],[236,-44.6],26,pi),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end.
    ...HARBOURFRONT_SLABS.filter(slab=>slab.long>=44).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
      ];
    }),
  ],
  'sentosa': [
    strip('siloso-tables','Siloso Bar tables on the grass above the sand','outdoor-dining',[-168,126.2],[-156,126.2],6,0),
    strip('beach-rest','Palawan promenade seats over the lagoon','rest',[-40,133],[-18,127],22,pi),
    strip('plaza-shops','Globe plaza shop fronts','shopfront',[7,-131],[35,-131],14),
    point('landing-rest','Boardwalk landing seat','rest',119,-184,pi),
  ],
  'botanic-gardens': [
    point('gate-rest','Tanglin Gate court bench bay','rest',100,246,pi),
    point('gate-cycles','Tanglin Gate court cycle racks','cycle-parking',-4,246),
  ],
  'pulau-ubin': [
    strip('village-kopi','Village street shops, kopitiam forecourt','kopitiam',[-72,102.6],[-52,102.6],6),
    strip('village-provisions','Lane behind the west shops, delivery side','loading',[-92,84],[-92,92],8,pi/2),
    point('village-cycles','Arrival square bicycle rental frontage','cycle-parking',-24,146),
    point('visitor-rest','Visitor cottage front rest bay','rest',222,29,pi),
  ],
  'jurong-lake': [
    strip('lakeside-rest','East shore promenade, seats facing the lake','rest',[-12.6,-66],[-12.6,-50],16,pi/2),
    strip('jem-front','Jem public forecourt edge','rest',[152,-44.6],[192,-44.6],20,0),
    strip('westgate-front','Westgate entrance-side cycle parking','cycle-parking',[73,-46],[81,-46],8),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end.
    ...JURONG_SLABS.filter(slab=>slab.long>=46).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
      ];
    }),
  ],
  'punggol': [
    strip('town-square','Town square, facing the waterway','rest',[-22,-39.2],[4,-39.2],13,pi),
    strip('station-cycles','Station plaza','cycle-parking',[64,10],[64,20],10,pi/2),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end.
    ...PUNGGOL_SLABS.filter(slab=>slab.long>=50).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
      ];
    }),
  ],
  'changi': [
    strip('lane-dining','Changi Village lane, tables outside the coffee shops','outdoor-dining',[-104,-155],[-72,-155],16,pi),
    strip('hawker-return','Changi Village Hawker Centre, west end','tray-return',[-56,-172],[-56,-160],12,pi/2),
    strip('ferry-rest','Changi Point Ferry Terminal waiting plaza','rest',[-8,-185],[2,-185],10,pi),
    strip('cargo-service','Changi Airfreight Centre loading apron','loading',[-206,-84],[-206,-40],22,pi/2),
  ],
  'upper-thomson': [
    strip('coffee-return','Coffee shop, open south side on Venus Drive','tray-return',[-10,-6],[2,-6],12,pi),
    strip('shop-pots','Thomson Ridge shophouses, five-foot way','shopfront',[7.2,22],[7.2,50],14,-pi/2),
    point('shop-deliveries','Eating strip back lane, behind the north row','loading',-15.6,-82,pi/2),
    point('trail-cycles','Windsor Nature Park pavilion court','cycle-parking',-144,16.6),
  ],
  'geylang': [
    strip('serai-dining-west','Geylang Serai market dining aisle, beside the west stair','hawker',[185,-9],[197,-9],6,pi/2),
    strip('serai-dining-east','Geylang Serai market dining aisle, beside the east stair','hawker',[203,-1.5],[215,-1.5],6,pi/2),
    point('serai-return','Serai market end bay','tray-return',241,-5,-pi/2),
    strip('kopitiam-front','Kopitiam tables on its Aljunied Road side','outdoor-dining',[-15,26],[-15,44],8,pi/2),
    strip('quay-food','Riverside food-stall frontage','kopitiam',[-201,78],[-181,124],10,pi/2),
  ],
  'woodlands': [
    strip('plaza-888-dining','888 Plaza coffee shop frontage','kopitiam',[196,119],[238,119],8),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end.
    ...WOODLANDS_SLABS.filter(slab=>slab.long>=46).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
      ];
    }),
  ],
  'tampines': [
    // Tables at the four corners of the market's floor, off the four ways in, and under the coffee shop.
    ...([[-108,-66],[-108,-14],[-52,-66],[-52,-14]] as const).map(([x,z],i)=>strip(`market-corner-${i}`,'Round Market corner dining apron','hawker',[x-4,z],[x+4,z],7,0)),
    point('market-return','Round Market side return point','tray-return',-112,-22,pi/2),
    strip('kopitiam-north','Coffee shop under the flats','kopitiam',[-39.5,-57],[-39.5,-47],5,pi/2),
    strip('kopitiam-south','Coffee shop under the flats','kopitiam',[-39.5,-33],[-39.5,-23],5,pi/2),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end, bicycles beside it.
    ...TAMPINES_SLABS.filter(slab=>slab.long>=54).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-4,0),[bx,bz]=at(-slab.long/2+6,slab.deep/2+2.4);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
        point(`cycles-${i}`,`Block ${slab.number} bicycle rack`,'cycle-parking',bx,bz,yaw),
      ];
    }),
    strip('station-cycles','Under the viaduct by the station','cycle-parking',[36,97],[36,103],6,pi/2),
    strip('interchange-cycles','Bus interchange west end','cycle-parking',[60.5,56],[60.5,62],6,pi/2),
    strip('park-rest','Central Park path edge','rest',[30,-124],[76,-128],23,pi),
    strip('quarry-rest','Quarry track west bank','rest',[139.5,-180],[139.5,-172],8,pi/2),
  ],

  'toa-payoh': [
    strip('north-void-deck','Older slab sheltered communal bays','chess',[18,-86],[78,-86],15),
    point('north-letterboxes','Older slab ground lobby side','mail',65,-89),
    strip('south-void-deck','Older slab sheltered communal bays','chess',[22,-18],[78,-18],14),
    point('slab-collection','Older slab outside collection apron','estate-collection',81,-74),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end, bicycles beside it.
    ...TOA_PAYOH_SLABS.filter(slab=>slab.long>=54).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0),[bx,bz]=at(-slab.long/2+6,-slab.deep/2-2.4);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
        point(`cycles-${i}`,`Block ${slab.number} bicycle rack`,'cycle-parking',bx,bz,yaw),
      ];
    }),
    strip('yard-dining','Yard between the food centre and Block 211','kopitiam',[212,-180],[212,-168],6,pi/2),
    strip('station-cycles','Beside the station at the foot of the mall','cycle-parking',[-125.5,-134],[-125.5,-126],8,pi/2),
    strip('interchange-cycles','Bus interchange east end','cycle-parking',[-146,-117],[-134,-117],6,0),
    strip('park-rest','Town Park loop path edge','rest',[-137,-66],[-137,-40],13,-pi/2),
    strip('mall-rest','Library square edge','rest',[-124,-183.5],[-100,-183.5],12,0),
  ],
  'bukit-timah': [
    point('food-centre-return','Bukit Timah Food Centre, west end of the hall','tray-return',-54.5,122,pi/2),
    point('trail-cycles','Reserve visitor centre court','cycle-parking',-25,-112),
    strip('station-rest','Old railway station yard, east lawn','rest',[152,140],[152,158],9,pi/2),
  ],
  'bishan': [
    strip('park-path','River park connector edge by the pavilion','rest',[-60,-79.6],[-38,-79.6],22,pi),
    strip('housing-social','Open housing void-deck bays','chess',[-87,92],[-39,92],12),
    point('housing-mail','Open housing lobby edge','mail',-44,89),
    point('housing-collection','Housing exterior collection apron','estate-collection',-82,133),
    // The longer blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end, bicycles beside it.
    ...BISHAN_SLABS.filter(slab=>slab.long>=54).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-5.5,-2.6),[cx,cz]=at(-slab.long/2-7,0),[bx,bz]=at(-slab.long/2+6,-slab.deep/2-2.4);
      return [
        strip(`housing-${i}`,`Block ${slab.number} sheltered bay`,'chess',at(-slab.long/2+13,1.5),at(-slab.long/2+19,1.5),6,yaw),
        point(`mail-${i}`,`Block ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Block ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
        point(`cycles-${i}`,`Block ${slab.number} bicycle rack`,'cycle-parking',bx,bz,yaw),
      ];
    }),
    strip('station-cycles','Station forecourt','cycle-parking',[160,68],[160,78],10,pi/2),
  ],

  'orchard': [
    strip('north-retail','Northern promenade behind the rain-tree verge','rest',[-150,-17],[136,-17],26,0),
    strip('south-retail','Southern promenade behind the rain-tree verge','rest',[-150,17],[136,17],26,pi),
    strip('cuppage-dining','Cuppage Terrace front','outdoor-dining',[-60,-98],[-60,-40],9,-pi/2),
    strip('peranakan-dining','Peranakan Place court','outdoor-dining',[120,-36],[136,-36],8,0),
  ],
  'yishun': [
    ...[-152,-138].map((z,i)=>strip(`chong-pang-${i}`,'Chong Pang market dining bays','hawker',[-213,z],[-173,z],6,0)),
    point('chong-pang-return','Chong Pang centre-aisle end','tray-return',-166,-145,pi/2),
    // Eight of the long blocks: tables in the open bay of the void deck, letterboxes by the lobby, bins off the end.
    ...['cp-north','cp-south','yc-north','yc-south','ne-north','ne-south','kh-north','kh-south'].map(id=>YISHUN_SLABS.find(slab=>slab.id===id)!).flatMap((slab,i)=>{
      const at=(u:number,v:number)=>slabPoint(slab,u,v),yaw=-slab.turn*Math.PI/180,[mx,mz]=at(-4,-2),[cx,cz]=at(-slab.long/2-4,0);
      return [
        strip(`housing-${i}`,`Housing ${slab.number} sheltered bay`,'chess',at(-slab.long/2+4,0),at(-slab.long/2+16,0),12,yaw),
        point(`mail-${i}`,`Housing ${slab.number} lobby side`,'mail',mx,mz,yaw),
        point(`collection-${i}`,`Housing ${slab.number} exterior collection point`,'estate-collection',cx,cz,yaw),
      ];
    }),
    strip('pond-rest','Yishun Pond north path edge','rest',[52,60],[108,60],20,pi),
    strip('courts-chess','Neighbourhood courts pavilion','chess',[-14.5,66],[-14.5,73],7,pi/2),
    strip('viaduct-cycles-north','Under the viaduct by the courts','cycle-parking',[23,70],[23,76],6,pi/2),
    strip('viaduct-cycles-south','Under the viaduct by the courts','cycle-parking',[23,93],[23,99],6,pi/2),
    strip('station-cycles','Station yard','cycle-parking',[10,-84],[10,-90],6,pi/2),
  ],
};

for(const [id,sites] of Object.entries(VEGETATION_SITES))STREET_PROP_SITES[id as RegionId]=[...STREET_PROP_SITES[id as RegionId],...sites];
