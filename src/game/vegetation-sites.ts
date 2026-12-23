import type { RegionId } from './region-ids';
import type { StreetPropSite, Furnishing } from './street-prop-sites';
import { QUEENSTOWN_HDB_BLOCKS } from './queenstown-housing-layout';
import { UPPER_THOMSON_FERN_BEDS } from './upper-thomson-layout';

/** Authored microhabitats, not claims about plants at surveyed addresses.
 * No fill target. Failed sites stay empty; see SINGAPORE-VEGETATION.md. */
const site=(id:string,feature:string,furnishing:Furnishing,x:number,z:number,groundOffset=.025):StreetPropSite=>({id,feature,furnishing,from:[x,z],to:[x,z],spacing:1,yaw:0,groundOffset});
export const VEGETATION_SITES: Partial<Record<RegionId,readonly StreetPropSite[]>> = {
  queenstown: QUEENSTOWN_HDB_BLOCKS.flatMap(b=>[
    site(`${b.id}-home-plants`,`${b.label} sheltered void-deck outer bay: maintained semi-shade pots, away from lift doors`,'home-plants',b.x+5,b.z+4),
    site(`${b.id}-dry-trough`,`${b.label} bright exterior edge: drained concrete snake-plant trough`,'dry-trough',b.x-22,b.z+12),
  ]),
  'katong-joo-chiat':[
    site('red-house-coir','Red House verandah, sheltered end: tended climbing money plant','climbing-pot',-247.6,112.2),
    site('square-fern-bowls','Katong Square wing, under the upper floor: tended moist fern bowl','fern-pot',-92,146),
  ],
  changi:[
    ...[-1,1].flatMap((sx,i)=>[-1,1].map((sz,j)=>site(`jewel-fern-${i*2+j}`,'Jewel forest valley terrace edge: tended fern bowls in humid filtered light, clear of the four approaches','fern-pot',-70+sx*26,74+sz*13))),
    ...[-80,-30,20].map((z,i)=>site(`coastal-almond-${i}`,'Changi coast park connector, landward side: sunny, salt-exposed tree site between the road and the sand','coastal-tree',219.5,z)),
  ],
  bishan:[
    site('park-umbrella-west','Bishan river-park west lawn: broad shade canopy set back from path and flood channel','shade-tree',-158,-92),
    site('park-umbrella-east','Bishan river-park east lawn: open-grown shade tree, with fern supported in branch fork','shade-tree',232,-86),
  ],
  'upper-thomson':[
    ...UPPER_THOMSON_FERN_BEDS.map(([x,z],i)=>site(`forest-fern-${i}`,'Windsor Nature Park forest floor beside the trails: moist semi-shade under the canopy, off the walking route','forest-ferns',x,z)),
  ],
  'pulau-ubin':[
    site('village-money-plant','Village shops, outer edge of the verandah: cultivated pot tended by the shop','climbing-pot',-46,99.6),
    site('visitor-sea-apple','Visitor cottage coastal woodland margin: native evergreen tree, outside boardwalk access','native-tree',236,0),
    site('visitor-fern-bed','Visitor cottage inland garden edge: moist native fern bed, outside tidal mangroves','forest-ferns',234,16),
  ],
};
