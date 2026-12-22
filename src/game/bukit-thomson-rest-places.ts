import type { PlaceFixture, VerticalPlace } from './vertical-places';

/** Timber seating for trail/heritage stops, not estate chess-table clusters. */
export function trailBench(x: number, z: number, y: number, yaw = 0): PlaceFixture[] {
  const local = (dx: number, dy: number, dz: number, width: number, height: number, depth: number, color: string) => ({
    x:x+dx*Math.cos(yaw)+dz*Math.sin(yaw), z:z-dx*Math.sin(yaw)+dz*Math.cos(yaw), y:y+dy,
    width,height,depth,color,yaw,
  });
  return [
    ...[-.23,0,.23].map(dz => local(0,.52,dz,3,.10,.2,'#8a7152')),
    ...[-1.05,1.05].map(dx => local(dx,.235,0,.18,.47,.62,'#686b64')),
    ...[.76,.96].map(dy => local(0,dy,.29,3,.14,.1,'#8a7152')),
    ...[-1.05,1.05].map(dx => local(dx,.76,.29,.12,.54,.1,'#686b64')),
  ];
}

export const BUKIT_TIMAH_STATION_ACCESS: VerticalPlace = {
  id:'bukit-timah-station-garden', name:'Railway station garden and waiting apron',
  note:'A level low platform with two gentle public approaches and timber rest benches; authored dimensions, not a station access survey.',
  floors:[
    {id:'front-apron',x:84,z:130,y:.5,width:10,depth:32,foundation:'solid',supports:false,rails:false,color:'#c6bda7'},
    {id:'waiting-shelter',x:98,z:130,y:.5,width:18,depth:12,foundation:'solid',supports:false,rails:false,color:'#c6bda7'},
  ],
  connections:[
    {id:'north-approach',from:{x:84,z:102,y:0},to:{x:84,z:114,y:.5},width:6,foundation:'solid',rails:false,color:'#c6bda7'},
    {id:'south-approach',from:{x:84,z:146,y:.5},to:{x:84,z:158,y:0},width:6,foundation:'solid',rails:false,color:'#c6bda7'},
  ],
  fixtures:[...trailBench(86.6,120,.5,Math.PI/2),...trailBench(86.6,140,.5,Math.PI/2)],
};

/** Timber benches at three stopping places on Windsor Nature Park's trails (upper-thomson-layout.ts). */
export const THOMSON_FOREST_REST: VerticalPlace = {
  id:'thomson-forest-rest-stops',name:'Forest trail rest stops',
  note:'Three small stopping places beside the trails, at the ground\'s level; authored, not a survey of the park\'s benches.',
  floors:[],connections:[],
  fixtures:[...trailBench(-170,22.6,0),...trailBench(-189.6,52,0,Math.PI/2),...trailBench(-161,-22,0,Math.PI/2)],
};
