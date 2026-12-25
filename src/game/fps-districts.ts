import { marinaPoint } from './marina-layout';
import { FPS_SPAWN } from './fps-rules';
import { MARINA_RANGE_TARGETS } from './marina-basin';
import { VEHICLE_SPAWNS, type VehicleSpawns } from './vehicle-rules';
import type { WorldZoneId, ZonePosition, ZoneSpawn } from './world-zones';

export interface FpsDistrict {
  label: string; setting: string; spawn: ZoneSpawn; targets: readonly ZonePosition[];
  vehicles: VehicleSpawns;
  props: readonly (readonly [asset: number, x: number, z: number, width: number, depth: number])[];
}
const districts: Record<WorldZoneId, FpsDistrict> = {
  'botanic-gardens': {
    label: 'Gardens FPS', setting: 'north lawn', spawn: { x: -155, z: -205, yaw: 0, pitch: -.03 },
    targets: [{x:-155,z:-235},{x:-161,z:-234},{x:-149,z:-234},{x:-167,z:-229},{x:-143,z:-229},{x:-169,z:-221},{x:-141,z:-221},{x:-155,z:-245}],
    vehicles: { car: { x: -165, z: -201, yaw: -Math.PI/2 }, helicopter: { x: -125, z: -205, yaw: 0 } },
    props: [[3,-157,-199,.77,.52],[4,-151,-202,1.87,.41],[5,-156,-198,.37,.37],[5,-154,-198,.37,.37]],
  },
  'pulau-ubin': {
    // On the old plantation's field, shooting north.
    label: 'Ubin FPS', setting: 'old plantation field', spawn: { x: 84, z: 18, yaw: 0, pitch: -.03 },
    targets: [{x:84,z:-12},{x:78,z:-11},{x:90,z:-11},{x:72,z:-6},{x:96,z:-6},{x:70,z:2},{x:98,z:2},{x:84,z:-22}],
    vehicles: { car: { x: 74, z: 22, yaw: -Math.PI/2 }, helicopter: { x: 95, z: 14, yaw: 0 } },
    props: [[3,82,24,.77,.52],[4,88,21,1.87,.41],[5,83,25,.37,.37],[5,85,25,.37,.37]],
  },
  'katong-joo-chiat': {
    // On Telok Kurau field, shooting north.
    label: 'Katong FPS', setting: 'field off Still Road', spawn: { x: 229, z: -64, yaw: 0, pitch: -.03 },
    targets: [{ x: 229, z: -94 }, { x: 223, z: -93 }, { x: 235, z: -93 }, { x: 217, z: -88 }, { x: 241, z: -88 }, { x: 215, z: -80 }, { x: 243, z: -80 }, { x: 229, z: -104 }],
    vehicles: { car: { x: 219, z: -60, yaw: -Math.PI / 2 }, helicopter: { x: 249, z: -64, yaw: 0 } },
    props: [[3, 227, -58, .77, .52], [4, 233, -61, 1.87, .41], [5, 228, -57, .37, .37], [5, 230, -57, .37, .37]],
  },
  'little-india': {
    // On Kampong Kapor green, shooting north towards the church.
    label: 'Little India FPS', setting: 'neighbourhood green', spawn: { x: 135, z: 105, yaw: 0, pitch: -.03 },
    targets: [{ x: 135, z: 75 }, { x: 129, z: 76 }, { x: 141, z: 76 }, { x: 123, z: 81 }, { x: 147, z: 81 }, { x: 121, z: 89 }, { x: 149, z: 89 }, { x: 135, z: 65 }],
    vehicles: { car: { x: 125, z: 109, yaw: -Math.PI / 2 }, helicopter: { x: 155, z: 105, yaw: 0 } },
    props: [[3, 133, 111, .77, .52], [4, 139, 108, 1.87, .41], [5, 134, 112, .37, .37], [5, 136, 112, .37, .37]],
  },
  yishun: {
    // The range is on the stadium pitch, shooting west from its east end.
    label: 'Yishun FPS', setting: 'stadium pitch', spawn: { x: -76, z: 196, yaw: Math.PI / 2, pitch: -.03 },
    targets: [{ x: -106, z: 196 }, { x: -105, z: 202 }, { x: -105, z: 190 }, { x: -100, z: 208 }, { x: -100, z: 184 }, { x: -92, z: 210 }, { x: -92, z: 182 }, { x: -116, z: 196 }],
    vehicles: { car: { x: -72, z: 184, yaw: -Math.PI / 2 }, helicopter: { x: -56, z: 202, yaw: 0 } },
    props: [[3, -70, 198, .77, .52], [4, -73, 202, 1.87, .41], [5, -69, 197, .37, .37], [5, -69, 199, .37, .37]],
  },
  'marina-bay': {
    label: 'Marina FPS', setting: 'promenade', spawn: marinaPoint(FPS_SPAWN), targets: MARINA_RANGE_TARGETS,
    // The enemy motor pool sits on the Flyer approach, within reach of its crews.
    vehicles: { ...VEHICLE_SPAWNS, helicopter:{x:-47,z:40,yaw:0}, car: marinaPoint({ x: 214, z: -145, yaw: Math.PI }) },
    props: ([[3, -48, 71, .77, .52], [4, -40, 63, 1.87, .41], [4, -52, 64, 1.87, .41], [5, -45, 72, .37, .37], [5, -43, 72, .37, .37]] as const).map(([asset,x,z,w,d])=>{const p=marinaPoint({x,z});return [asset,p.x,p.z,w,d] as const;}),
  },
  'raffles-place': {
    label: 'Raffles FPS', setting: 'city square', spawn: { x: 0, z: 52, yaw: 0, pitch: -.03 },
    targets: [{ x: 0, z: 35 }, { x: -6, z: 34 }, { x: 6, z: 34 }, { x: -12, z: 32 }, { x: 12, z: 32 }, { x: -18, z: 36 }, { x: 18, z: 36 }, { x: 0, z: 22 }],
    vehicles: { car: { x: -6, z: 52, yaw: -Math.PI / 2 }, helicopter: { x: 18, z: 45, yaw: 0 } },
    props: [[3, -4, 56, .77, .52], [4, 4, 49, 1.87, .41], [5, -1, 57, .37, .37], [5, 1, 57, .37, .37]],
  },
  queenstown: {
    label: 'Queenstown FPS', setting: 'estate approach', spawn: { x: -15, z: 116, yaw: 0, pitch: -.03 },
    targets: [{ x: -15, z: 100 }, { x: -18, z: 99 }, { x: -12, z: 99 }, { x: -20, z: 104 }, { x: -10, z: 104 }, { x: -22, z: 112 }, { x: -8, z: 112 }, { x: -15, z: 88 }],
    vehicles: { car: { x: -19, z: 120, yaw: -Math.PI / 2 }, helicopter: { x: 0, z: 116, yaw: 0 } },
    props: [[3, -17, 124, .77, .52], [4, -12, 120, 1.87, .41], [5, -16, 125, .37, .37], [5, -14, 125, .37, .37]],
  },
  chinatown: {
    label: 'Chinatown FPS', setting: 'temple forecourt', spawn: { x: -124, z: 100, yaw: 0, pitch: -.03 },
    targets: [{ x: -124, z: 70 }, { x: -130, z: 69 }, { x: -118, z: 69 }, { x: -136, z: 74 }, { x: -112, z: 74 }, { x: -138, z: 82 }, { x: -110, z: 82 }, { x: -124, z: 58 }],
    vehicles: { car: { x: -130, z: 104, yaw: -Math.PI / 2 }, helicopter: { x: -104, z: 88, yaw: 0 } },
    props: [[3, -126, 106, .77, .52], [4, -120, 103, 1.87, .41], [5, -125, 107, .37, .37], [5, -123, 107, .37, .37]],
  },
  'kampong-glam': {
    // On Jalan Kubor green, shooting north towards North Bridge Road.
    label: 'Kampong Glam FPS', setting: 'neighbourhood green', spawn: { x: -45, z: 150, yaw: 0, pitch: -.03 },
    targets: [{ x: -45, z: 120 }, { x: -51, z: 121 }, { x: -39, z: 121 }, { x: -57, z: 126 }, { x: -33, z: 126 }, { x: -59, z: 134 }, { x: -31, z: 134 }, { x: -45, z: 110 }],
    vehicles: { car: { x: -55, z: 154, yaw: -Math.PI / 2 }, helicopter: { x: -45, z: 166, yaw: 0 } },
    props: [[3, -47, 156, .77, .52], [4, -41, 153, 1.87, .41], [5, -46, 157, .37, .37], [5, -44, 157, .37, .37]],
  },
  'jurong-lake': {
    // The range is on the lawn on the south-east shore, shooting west from its east end.
    label: 'Jurong FPS', setting: 'lakeside lawn', spawn: { x: 28, z: 168, yaw: Math.PI / 2, pitch: -.03 },
    targets: [{ x: -2, z: 168 }, { x: -1, z: 174 }, { x: -1, z: 162 }, { x: 4, z: 180 }, { x: 4, z: 156 }, { x: 12, z: 182 }, { x: 12, z: 154 }, { x: -12, z: 168 }],
    vehicles: { car: { x: 32, z: 156, yaw: -Math.PI / 2 }, helicopter: { x: 30, z: 186, yaw: 0 } },
    props: [[3, 34, 170, .77, .52], [4, 31, 174, 1.87, .41], [5, 35, 169, .37, .37], [5, 35, 171, .37, .37]],
  },
  changi: {
    // The range is on Changi Beach Park's lawn, shooting north towards the beach from its south side.
    label: 'Changi FPS', setting: 'beach park lawn', spawn: { x: 107, z: -145, yaw: 0, pitch: -.03 },
    targets: [{ x: 107, z: -171 }, { x: 101, z: -170 }, { x: 113, z: -170 }, { x: 95, z: -165 }, { x: 119, z: -165 }, { x: 93, z: -157 }, { x: 121, z: -157 }, { x: 107, z: -181 }],
    vehicles: { car: { x: 97, z: -143, yaw: -Math.PI / 2 }, helicopter: { x: 135, z: -153, yaw: 0 } },
    props: [[3, 105, -143, .77, .52], [4, 111, -146, 1.87, .41], [5, 106, -142, .37, .37], [5, 108, -142, .37, .37]],
  },
  'upper-thomson': {
    // The range is on the neighbourhood green south of Shunfu Road, shooting north from its south side.
    label: 'Thomson FPS', setting: 'neighbourhood green', spawn: { x: 120, z: 186, yaw: 0, pitch: -.03 },
    targets: [{ x: 120, z: 156 }, { x: 114, z: 157 }, { x: 126, z: 157 }, { x: 108, z: 162 }, { x: 132, z: 162 }, { x: 106, z: 170 }, { x: 134, z: 170 }, { x: 120, z: 146 }],
    vehicles: { car: { x: 111, z: 190, yaw: -Math.PI / 2 }, helicopter: { x: 130, z: 198, yaw: 0 } },
    props: [[3, 118, 192, .77, .52], [4, 124, 189, 1.87, .41], [5, 119, 193, .37, .37], [5, 121, 193, .37, .37]],
  },
  punggol: {
    // The range is on the school field, shooting west from its east end.
    label: 'Punggol FPS', setting: 'school field', spawn: { x: -24, z: 165, yaw: Math.PI / 2, pitch: -.03 },
    targets: [{ x: -54, z: 165 }, { x: -53, z: 171 }, { x: -53, z: 159 }, { x: -48, z: 177 }, { x: -48, z: 153 }, { x: -40, z: 179 }, { x: -40, z: 151 }, { x: -64, z: 165 }],
    vehicles: { car: { x: -20, z: 153, yaw: -Math.PI / 2 }, helicopter: { x: -22, z: 180, yaw: 0 } },
    props: [[3, -18, 167, .77, .52], [4, -21, 171, 1.87, .41], [5, -17, 166, .37, .37], [5, -17, 168, .37, .37]],
  },
  harbourfront: {
    // The range is on the gateway lawn, shooting west from its east end.
    label: 'HarbourFront FPS', setting: 'gateway lawn', spawn: { x: 232, z: 30, yaw: Math.PI / 2, pitch: -.03 },
    targets: [{ x: 202, z: 30 }, { x: 203, z: 36 }, { x: 203, z: 24 }, { x: 208, z: 42 }, { x: 208, z: 18 }, { x: 216, z: 44 }, { x: 216, z: 16 }, { x: 192, z: 30 }],
    vehicles: { car: { x: 236, z: 18, yaw: -Math.PI / 2 }, helicopter: { x: 224, z: 51, yaw: 0 } },
    props: [[3, 238, 32, .77, .52], [4, 235, 36, 1.87, .41], [5, 239, 31, .37, .37], [5, 239, 33, .37, .37]],
  },
  sentosa: {
    label: 'Sentosa FPS', setting: 'golf lawn', spawn: { x: 127, z: 76, yaw: 0, pitch: -.03 },
    targets: [{ x: 127, z: 46 }, { x: 121, z: 47 }, { x: 133, z: 47 }, { x: 115, z: 52 }, { x: 139, z: 52 }, { x: 113, z: 60 }, { x: 141, z: 60 }, { x: 127, z: 36 }],
    vehicles: { car: { x: 118, z: 80, yaw: -Math.PI / 2 }, helicopter: { x: 140, z: 82, yaw: 0 } },
    props: [[3, 125, 82, .77, .52], [4, 131, 79, 1.87, .41], [5, 126, 83, .37, .37], [5, 128, 83, .37, .37]],
  },
  geylang: {
    label: 'Geylang FPS', setting: 'field by the monastery', spawn: { x: 97, z: -134, yaw: 0, pitch: -.03 },
    targets: [{ x: 97, z: -164 }, { x: 91, z: -163 }, { x: 103, z: -163 }, { x: 85, z: -158 }, { x: 109, z: -158 }, { x: 83, z: -150 }, { x: 111, z: -150 }, { x: 97, z: -174 }],
    vehicles: { car: { x: 88, z: -130, yaw: -Math.PI / 2 }, helicopter: { x: 110, z: -126, yaw: 0 } },
    props: [[3, 95, -128, .77, .52], [4, 101, -131, 1.87, .41], [5, 96, -127, .37, .37], [5, 98, -127, .37, .37]],
  },
  tuas: {
    label: 'Tuas FPS', setting: 'laydown yard', spawn: { x: 160, z: -4, yaw: 0, pitch: -.03 },
    targets: [{ x: 160, z: -34 }, { x: 154, z: -33 }, { x: 166, z: -33 }, { x: 148, z: -28 }, { x: 172, z: -28 }, { x: 146, z: -20 }, { x: 174, z: -20 }, { x: 160, z: -44 }],
    vehicles: { car: { x: 151, z: 0, yaw: -Math.PI / 2 }, helicopter: { x: 173, z: 2, yaw: 0 } },
    props: [[3, 158, 2, .77, .52], [4, 164, -1, 1.87, .41], [5, 159, 3, .37, .37], [5, 161, 3, .37, .37]],
  },
  woodlands: {
    // The range is on the stadium's field, shooting west from its east end.
    label: 'Woodlands FPS', setting: 'stadium field', spawn: { x: 226, z: 66, yaw: Math.PI / 2, pitch: -.03 },
    targets: [{ x: 196, z: 66 }, { x: 197, z: 72 }, { x: 197, z: 60 }, { x: 202, z: 78 }, { x: 202, z: 54 }, { x: 210, z: 80 }, { x: 210, z: 52 }, { x: 186, z: 66 }],
    vehicles: { car: { x: 230, z: 54, yaw: -Math.PI / 2 }, helicopter: { x: 210, z: 91, yaw: 0 } },
    props: [[3, 232, 68, .77, .52], [4, 229, 72, 1.87, .41], [5, 233, 67, .37, .37], [5, 233, 69, .37, .37]],
  },
  tampines: {
    label: 'Tampines FPS', setting: 'eco green', spawn: { x: -188, z: 168, yaw: 0, pitch: -.03 },
    targets: [{ x: -188, z: 140 }, { x: -194, z: 141 }, { x: -182, z: 141 }, { x: -200, z: 146 }, { x: -176, z: 146 }, { x: -202, z: 154 }, { x: -174, z: 154 }, { x: -188, z: 130 }],
    vehicles: { car: { x: -197, z: 172, yaw: -Math.PI / 2 }, helicopter: { x: -175, z: 174, yaw: 0 } },
    props: [[3, -190, 174, .77, .52], [4, -184, 171, 1.87, .41], [5, -189, 175, .37, .37], [5, -187, 175, .37, .37]],
  },
  'toa-payoh': {
    label: 'Toa Payoh FPS', setting: 'school field', spawn: { x: 170, z: 88, yaw: 0, pitch: -.03 },
    targets: [{ x: 170, z: 58 }, { x: 164, z: 59 }, { x: 176, z: 59 }, { x: 158, z: 64 }, { x: 182, z: 64 }, { x: 156, z: 72 }, { x: 184, z: 72 }, { x: 170, z: 48 }],
    vehicles: { car: { x: 161, z: 92, yaw: -Math.PI / 2 }, helicopter: { x: 183, z: 94, yaw: 0 } },
    props: [[3, 168, 94, .77, .52], [4, 174, 91, 1.87, .41], [5, 169, 95, .37, .37], [5, 171, 95, .37, .37]],
  },
  'bukit-timah': {
    // The range is on King Albert Park green, east of the old station, shooting north from its south side.
    label: 'Bukit Timah FPS', setting: 'park green', spawn: { x: 217, z: 190, yaw: 0, pitch: -.03 },
    targets: [{ x: 217, z: 160 }, { x: 211, z: 161 }, { x: 223, z: 161 }, { x: 205, z: 166 }, { x: 229, z: 166 }, { x: 203, z: 174 }, { x: 231, z: 174 }, { x: 217, z: 150 }],
    vehicles: { car: { x: 208, z: 194, yaw: -Math.PI / 2 }, helicopter: { x: 227, z: 202, yaw: 0 } },
    props: [[3, 215, 196, .77, .52], [4, 221, 193, 1.87, .41], [5, 216, 197, .37, .37], [5, 218, 197, .37, .37]],
  },
  bishan: {
    label: 'Bishan FPS', setting: 'town field', spawn: { x: 185, z: 130, yaw: 0, pitch: -.03 },
    targets: [{ x: 185, z: 94 }, { x: 179, z: 95 }, { x: 191, z: 95 }, { x: 173, z: 100 }, { x: 197, z: 100 }, { x: 171, z: 108 }, { x: 199, z: 108 }, { x: 185, z: 84 }],
    vehicles: { car: { x: 176, z: 134, yaw: -Math.PI / 2 }, helicopter: { x: 192, z: 136, yaw: 0 } },
    props: [[3, 183, 136, .77, .52], [4, 189, 133, 1.87, .41], [5, 184, 137, .37, .37], [5, 186, 137, .37, .37]],
  },
  orchard: {
    label: 'Orchard FPS', setting: 'park lawn', spawn: { x: 236, z: -36, yaw: 0, pitch: -.03 },
    targets: [{ x: 236, z: -66 }, { x: 230, z: -65 }, { x: 242, z: -65 }, { x: 224, z: -60 }, { x: 248, z: -60 }, { x: 222, z: -52 }, { x: 250, z: -52 }, { x: 236, z: -76 }],
    vehicles: { car: { x: 227, z: -32, yaw: -Math.PI / 2 }, helicopter: { x: 245, z: -24, yaw: 0 } },
    props: [[3, 234, -30, .77, .52], [4, 240, -33, 1.87, .41], [5, 235, -29, .37, .37], [5, 237, -29, .37, .37]],
  },
};
export const getFpsDistrict = (region: WorldZoneId): FpsDistrict => districts[region];
