/** Yishun redrawn as a town: a centre at the station, blocks standing round courts, a ring road that curves the way
 * the real Yishun Ring Road does, a pond with a bent bank and the reservoir with its dam in the south-east. A
 * proposal at the sketch only; nothing here is built and no ground plan is drawn until the sketch is agreed. Drawn
 * from general knowledge of the town, with no reference image captured. Northpoint and its terrace, the station, the
 * viaduct and its train, Chong Pang market, the pond's place and the courts arena are meant to stay. The viaduct
 * stays straight because the train runs on a straight route (`RAIL_ROUTES.yishun`). The grass stays (principle 28):
 * what hides a soldier is the foot of a block, a hedge, a covered walk and the trees of the park, not paving. */
import type { LevelPlan } from '../game/level-plan';

export const YISHUN_TOWN_PLAN: LevelPlan = {
  id: 'town', district: 'yishun', drawn: '2026-12-14',
  title: 'A town round its centre, with the reservoir and the dam',
  summary: 'Today Yishun is twelve lawns in a square ring road. Every block of flats stands on six posts in the middle of a lawn, so at eye level it hides nothing, and the south edge and the east field are empty. This turns the flats to stand round courts with shops and lift lobbies at their feet, bends the ring road the way the real one bends, puts a bus interchange beside the station, rounds the pond, and brings the reservoir into the south-east with the dam across it. Northpoint, the station and viaduct, Chong Pang market and the courts in the middle stay. The grass stays too.',
  threads: { sketch: 'yishun-town-1-sketch' },
  sketch: {
    water: [
      { id: 'reservoir', outline: [[40, 220], [70, 210], [110, 207], [146, 209], [153, 178], [150, 146], [158, 112], [178, 84], [206, 70], [236, 62], [252, 68], [260, 68], [260, 220]] },
      { id: 'pond-water', outline: [[52, 92], [66, 78], [90, 76], [110, 86], [116, 106], [108, 126], [96, 140], [74, 142], [56, 132], [48, 112]] },
    ],
    places: [
      { id: 'chong-pang', name: 'Chong Pang market', at: [-194, -145], radius: 16, role: 'spawn', note: 'One team starts here. The market hall stays, and gets a row of shops and a hawker square in front of it, so it is a neighbourhood centre and not a shed on a lawn.' },
      { id: 'rowers-bay', name: 'Rower’s Bay', at: [126, 186], radius: 13, role: 'spawn', note: 'New. The other team starts here, at a boathouse on the reservoir’s south bank, where the dam sets off.' },
      { id: 'northpoint', name: 'Northpoint forecourt', at: [-70, -84], radius: 17, role: 'objective', note: 'Stays as it is: the two wings, the terrace upstairs and its two stairs.' },
      { id: 'courts', name: 'Neighbourhood courts', at: [-8, 70], radius: 17, role: 'objective', note: 'Stays: the courts arena, the welcome sign and the substation. Blocks close in on its west and south so it reads as a court between flats, not a road crossing.' },
      { id: 'pond', name: 'Yishun Pond', at: [84, 60], radius: 14, role: 'objective', note: 'The pond stays where it is and loses its square corners. A lookout tower to climb stands on the north bank. Paths still go all the way round.' },
      { id: 'station', name: 'Yishun station', at: [23, -145], radius: 13, role: 'landmark', note: 'Stays, with the viaduct and the train running straight south from it.' },
      { id: 'interchange', name: 'Bus interchange', at: [58, -82], radius: 16, role: 'landmark', note: 'New. A roofed hall of bus bays beside the viaduct, to run and fight through between Northpoint and the east side. Today this is a bare crossroads.' },
      { id: 'hospital', name: 'Hospital', at: [146, 62], radius: 15, role: 'landmark', note: 'New. A hospital block looking over the pond, with a garden court through its foot. It is on the sheltered way round the bay, the long way that the dam cuts short.' },
      { id: 'dam', name: 'Yishun Dam', at: [176, 112], radius: 11, role: 'landmark', note: 'New. A straight road over the water with nothing on it but lamp posts and a kerb. It is the short way between the two sides of the bay and the open one.' },
      { id: 'south-platform', name: 'South platform', at: [23, 150], radius: 11, role: 'landmark', note: 'Stays: the train’s south stop. The way out of the district passes under it.' },
      { id: 'stadium', name: 'Stadium', at: [-118, 184], radius: 18, role: 'landmark', note: 'New. A grandstand to climb with a covered concourse under it, beside a grass pitch. Today the south edge is an empty strip.' },
      { id: 'chong-pang-blocks', name: 'Chong Pang blocks', at: [-192, -28], radius: 26, role: 'quarter', note: 'Flats turned to stand round a court with a playground. Each block keeps a way through its void deck, but a coffee shop, a lift lobby and a hedge fill the rest, so the foot of a block hides you.' },
      { id: 'central', name: 'Yishun Central', at: [-76, -8], radius: 24, role: 'quarter', note: 'Blocks with shops under them along a street that bends from Northpoint down to the courts, with a covered walk on one side.' },
      { id: 'nee-soon-east', name: 'Nee Soon East blocks', at: [130, -22], radius: 26, role: 'quarter', note: 'Flats round a second court between the interchange, the park and the reservoir.' },
      { id: 'khatib', name: 'Khatib blocks', at: [-172, 112], radius: 32, role: 'quarter', note: 'The three southern blocks drawn together round a court and a covered linkway, with lawns and trees between them.' },
      { id: 'yishun-park', name: 'Yishun Park', at: [196, -128], radius: 30, role: 'quarter', note: 'A wooded rise with winding tracks. The trees are thick enough to break a long view. Today this corner is one block alone on a lawn.' },
      { id: 'reservoir-park', name: 'Reservoir park', at: [224, 36], radius: 18, role: 'quarter', note: 'A lawn with trees on the bay’s north shore. The practice range and the pavilion move here from the field the bay takes.' },
    ],
    links: [
      { from: 'chong-pang', to: 'northpoint', kind: 'main', via: [[-140, -108]] },
      { from: 'northpoint', to: 'interchange', kind: 'main', via: [[-10, -66]] },
      { from: 'interchange', to: 'yishun-park', kind: 'main', via: [[120, -112]] },
      { from: 'yishun-park', to: 'reservoir-park', kind: 'main', via: [[238, -50]] },
      { from: 'reservoir-park', to: 'dam', kind: 'main' },
      { from: 'dam', to: 'rowers-bay', kind: 'main' },
      { from: 'rowers-bay', to: 'south-platform', kind: 'main', via: [[70, 186]] },
      { from: 'south-platform', to: 'khatib', kind: 'main', via: [[-60, 162]] },
      { from: 'khatib', to: 'chong-pang-blocks', kind: 'main', via: [[-228, 44]] },
      { from: 'chong-pang-blocks', to: 'chong-pang', kind: 'main', via: [[-224, -92]] },
      { from: 'northpoint', to: 'central', kind: 'main', via: [[-50, -46]] },
      { from: 'central', to: 'courts', kind: 'main', via: [[-40, 36]] },
      { from: 'courts', to: 'pond', kind: 'main', via: [[32, 42]] },
      { from: 'pond', to: 'hospital', kind: 'side' },
      { from: 'hospital', to: 'rowers-bay', kind: 'side', via: [[130, 126]] },
      { from: 'hospital', to: 'reservoir-park', kind: 'side', via: [[194, 50]] },
      { from: 'nee-soon-east', to: 'interchange', kind: 'side' },
      { from: 'nee-soon-east', to: 'yishun-park', kind: 'side', via: [[150, -76]] },
      { from: 'nee-soon-east', to: 'reservoir-park', kind: 'side', via: [[190, 2]] },
      { from: 'nee-soon-east', to: 'pond', kind: 'side', via: [[96, 20]] },
      { from: 'chong-pang-blocks', to: 'central', kind: 'side', via: [[-134, -34]] },
      { from: 'khatib', to: 'courts', kind: 'side', via: [[-92, 82]] },
      { from: 'station', to: 'interchange', kind: 'side' },
      { from: 'station', to: 'northpoint', kind: 'side', via: [[-6, -118]] },
      { from: 'stadium', to: 'khatib', kind: 'side' },
      { from: 'courts', to: 'south-platform', kind: 'side', via: [[10, 116]] },
    ],
  },
};
