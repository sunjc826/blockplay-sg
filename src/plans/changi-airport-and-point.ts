/** Changi redrawn as the airport and the point: Jewel in the middle of the airport with the three terminal halls
 * round it, Airport Boulevard looping between them under the departure viaduct, the Skytrain and two link bridges
 * through the dome, the control tower and the station south of it, and the apron behind a fence north of Terminal 1
 * and east of Terminal 2; and along the north, Changi Village with its hawker centre, shop rows and bus terminal,
 * Changi Point Ferry Terminal with the bumboats' jetty, Changi Creek and its footbridge, the Coastal Boardwalk to the
 * west and Changi Beach Park to the east, with the sea along the north and all down the east side. Loyang Avenue,
 * Changi Village Road, Nicoll Drive and Changi Coast Road join the two round the airfield, and Airport Cargo Road
 * joins them on the west. A proposal at the sketch and the ground plan, drawn together (LEVEL-DESIGN principle 34).
 * The owner approved the build in advance on 2026-12-16 ("they are sufficient for an end to end improvement without
 * my intervention") and asked on 2026-12-21 and 22 to go on with the next maps, so this file stays the proposal and
 * the built ground is a copy in src/game/changi-layout.ts; docs/CHANGI.md lists where the build departs from this
 * drawing. Drawn from general knowledge of the place, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing two inside a ring road. The terminals were three boxes
 * in a row along the north edge, the apron a strip along the south, the dome stood alone on a lawn in the middle,
 * the sea was a strip along the east edge and the ferry landing a shed in the south-east corner. The airport was
 * north of the coast and the village was not there at all, so the map was the wrong way up: this turns it so that
 * the village and Pulau Ubin's crossing are in the north and the sea is north and east, and every checkpoint moves
 * with it. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A round building as an outline. */
const round = (x: number, z: number, r: number): PlanPoint[] => Array.from({ length: 24 }, (_, i) => [Math.round((x + Math.cos(i / 12 * Math.PI) * r) * 10) / 10, Math.round((z + Math.sin(i / 12 * Math.PI) * r) * 10) / 10] as const);
/** An aircraft on its stand, as the outline of its fuselage and wings. */
const aircraft = (x: number, z: number, nose: 'north' | 'south' | 'east' | 'west', scale: number): PlanPoint[] => {
  const shape: PlanPoint[] = [[38, 0], [30, 3.5], [4, 3.5], [-12, 40], [-20, 40], [-10, 3.5], [-28, 3.5], [-34, 12], [-38, 12], [-36, 0], [-38, -12], [-34, -12], [-28, -3.5], [-10, -3.5], [-20, -40], [-12, -40], [4, -3.5], [30, -3.5]];
  const [c, s] = nose === 'east' ? [1, 0] : nose === 'west' ? [-1, 0] : nose === 'south' ? [0, 1] : [0, -1];
  return shape.map(([u, v]) => [Math.round((x + (u * c - v * s) * scale) * 10) / 10, Math.round((z + (u * s + v * c) * scale) * 10) / 10] as const);
};

/** The sea from the top of its banks, as far as the district's north and east edges. */
const SEA: PlanPoint[] = [[-238.4, -224.1], [-238, -216], [-237.2, -211.2], [-236, -208.2], [-234.3, -206], [-232, -204], [-228.7, -202.2], [-224.6, -200.9], [-220.2, -199.6], [-216, -198], [-212, -195.7], [-208.1, -193.1], [-204.1, -190.5], [-200, -188], [-195.7, -185.7], [-191.4, -183.4], [-186.8, -181.5], [-182, -180], [-176.7, -179.1], [-171, -178.6], [-165.3, -178.5], [-160, -179], [-155.2, -180.1], [-150.6, -181.7], [-146.3, -183.8], [-142, -186], [-138.2, -188.6], [-134.7, -191.7], [-130.9, -194.6], [-126, -197], [-119.6, -198.5], [-112.1, -199.4], [-104.1, -200.2], [-96, -201], [-87.7, -202.1], [-79.1, -203.2], [-70.5, -204.3], [-62, -205], [-53.7, -205.4], [-45.4, -205.5], [-37.4, -205.4], [-30, -205], [-23.2, -204.4], [-16.9, -203.4], [-11.1, -202.3], [-6, -201], [-1.6, -199.6], [2.2, -198], [5.4, -196.2], [8, -194], [10, -191.4], [11.4, -188.6], [12.4, -185.4], [13, -182], [13.2, -178.2], [13.1, -174.1], [12.6, -170], [12, -166], [11.2, -162.3], [10.1, -158.6], [8.9, -155.2], [8, -152], [7.2, -149.1], [6.6, -146.6], [6.1, -144.2], [6, -142], [6.3, -139.9], [6.9, -138.1], [7.9, -136.4], [9, -135], [10.5, -133.8], [12.3, -132.9], [14.2, -132.2], [16, -132], [17.8, -132.1], [19.8, -132.6], [21.5, -133.5], [23, -135], [24, -137.1], [24.8, -139.8], [25.3, -142.9], [26, -146], [26.8, -149.2], [27.6, -152.7], [28.4, -156.3], [29, -160], [29.3, -163.9], [29.5, -168], [29.7, -172.1], [30, -176], [30.3, -179.8], [30.6, -183.6], [31.4, -187], [33, -190], [35.5, -192.3], [38.7, -194.2], [42.8, -195.7], [48, -197], [54.7, -198.1], [62.6, -199.1], [71.2, -199.7], [80, -200], [89.2, -200], [98.9, -199.6], [108.6, -199], [118, -198], [126.9, -196.7], [135.5, -195.2], [143.9, -193.3], [152, -191], [160, -188.3], [167.8, -185.2], [175.2, -181.7], [182, -178], [188, -173.9], [193.5, -169.6], [198.5, -164.9], [203, -160], [207.1, -155], [210.8, -149.7], [214.1, -144.2], [217, -138], [219.5, -131.4], [221.6, -124.4], [223.4, -116.7], [225, -108], [226.3, -98.1], [227.4, -87.2], [228.2, -75.7], [229, -64], [229.7, -51.9], [230.3, -39.4], [230.8, -26.6], [231, -14], [230.9, -1.5], [230.5, 11], [230.1, 23.5], [230, 36], [230.4, 48.5], [231, 61], [231.6, 73.5], [232, 86], [231.9, 98.7], [231.4, 111.6], [231, 124.2], [231, 136], [231.4, 147.1], [232, 157.8], [232.9, 167.5], [234, 176], [235.4, 183], [237.1, 188.8], [238.9, 193.6], [241, 198], [243.3, 201.6], [245.9, 204.4], [248.5, 207], [251, 210], [253.5, 213.9], [256.1, 218.3], [258.4, 222.2], [260, 225], [264, 229], [264, -229], [-238, -229]];

export const CHANGI_AIRPORT_AND_POINT_PLAN: LevelPlan = {
  id: 'airport-and-point', district: 'changi', drawn: '2026-12-22',
  title: 'The airport round Jewel, and Changi Village on its point, with the sea to the north and east',
  summary: 'Today Changi is a grid inside a ring road. The terminals are three boxes in a row along the north edge, the apron is a strip along the south, the dome stands alone on a lawn and the sea is a strip down the east edge with the ferry landing a shed in one corner. The village is not there, and the map is the wrong way up: the airport is north of the coast. This turns it round. The sea runs along the north and all down the east side. Changi Village is on its point in the north: the hawker centre, two rows of shops with a lane between, the bus terminal, the ferry terminal with the bumboats\' jetty for Pulau Ubin, and Changi Creek beside it with a footbridge to Changi Beach Park. The Coastal Boardwalk goes west over a bay to the sailing club, and the beach and its park connector go east and round the corner down the coast. The airport fills the middle and the south. Jewel keeps its dome, a little smaller, with the Rain Vortex and the galleries inside, and the three terminals stand round it: Terminal 1 to the north, Terminal 2 to the east and Terminal 3 to the west, each a hall you can walk through. Airport Boulevard comes in from the south, loops round Jewel under the departure viaduct and goes out again; the Skytrain and two link bridges cross it into the dome. The control tower and the station are south of Jewel, Crowne Plaza is beside Terminal 3 and the coach stand beside Terminal 2. The apron wraps the north and east behind a fence with five gates, with four aircraft at their jet bridges. Loyang Avenue, Changi Village Road, Nicoll Drive and Changi Coast Road join the village to the airport round the airfield, and Airport Cargo Road joins them on the west past the airfreight sheds. Every checkpoint moves: Pulau Ubin\'s to the jetty, Punggol\'s and Tampines\' to the west edge by the boardwalk and Loyang Avenue, Kampong Glam\'s stays on the west edge, and Geylang\'s and Katong\'s go to the south edge. The grass stays (principle 28). Drawn from general knowledge.',
  threads: { sketch: 'changi-airport-and-point-1-sketch', ground: 'changi-airport-and-point-2-ground' },
  sketch: {
    places: [
      { id: 'kerb-north', name: 'North kerb', at: [24, 2], radius: 7, role: 'spawn', note: 'One team starts here, where the road turns in front of Terminal 2.' },
      { id: 'kerb-south', name: 'South kerb', at: [24, 144], radius: 7, role: 'spawn', note: 'The other team starts here, by the coach stand.' },
      { id: 'jewel', name: 'Jewel', at: [-70, 74], radius: 22, role: 'objective', note: 'Stays the district\'s middle, a little smaller: the dome, the Rain Vortex and two galleries.' },
      { id: 't1', name: 'Terminal 1', at: [-70, -38], radius: 14, role: 'objective', note: 'Moves here, north of Jewel. A hall you can walk through to the apron.' },
      { id: 't2', name: 'Terminal 2', at: [60, 74], radius: 15, role: 'objective', note: 'Moves here, east of Jewel.' },
      { id: 't3', name: 'Terminal 3', at: [-208, 74], radius: 15, role: 'objective', note: 'Moves here, west of Jewel.' },
      { id: 'apron', name: 'Apron', at: [140, 50], radius: 18, role: 'objective', note: 'Behind a fence with gates: aircraft at their jet bridges, tugs and baggage trains.' },
      { id: 'apron-north', name: 'Terminal 1 stands', at: [-70, -84], radius: 10, role: 'landmark' },
      { id: 'tower', name: 'Control tower', at: [-70, 160], radius: 8, role: 'landmark', note: 'Moves here, south of Jewel.' },
      { id: 'station', name: 'MRT station', at: [-70, 192], radius: 8, role: 'landmark' },
      { id: 'hotel', name: 'Crowne Plaza', at: [-212, 155], radius: 10, role: 'landmark' },
      { id: 'coach', name: 'Coach stand', at: [60, 160], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'cargo', name: 'Airfreight Centre', at: [-231, -62], radius: 11, role: 'landmark', note: 'New.' },
      { id: 'fire', name: 'Fire station', at: [120, 206], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'hawker', name: 'Hawker centre', at: [-40, -166], radius: 11, role: 'objective', note: 'New. Stalls in two rows under one roof.' },
      { id: 'shops', name: 'Village shops', at: [-88, -158], radius: 11, role: 'objective', note: 'New. Two rows with a lane between.' },
      { id: 'bus', name: 'Bus terminal', at: [-40, -140], radius: 6, role: 'landmark', note: 'New.' },
      { id: 'ferry', name: 'Ferry terminal', at: [-24, -192], radius: 8, role: 'objective', note: 'Moves here from the south-east corner.' },
      { id: 'jetty', name: 'Bumboat jetty', at: [-14, -214], radius: 6, role: 'landmark', note: 'The crossing to Pulau Ubin.' },
      { id: 'creek', name: 'Creek footbridge', at: [21, -168], radius: 6, role: 'landmark', note: 'New.' },
      { id: 'village-hotel', name: 'Village Hotel', at: [-136, -160], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'sailing', name: 'Sailing club', at: [-186, -162], radius: 10, role: 'landmark', note: 'New.' },
      { id: 'boardwalk', name: 'Coastal Boardwalk', at: [-170, -194], radius: 8, role: 'landmark', note: 'New. Over the bay.' },
      { id: 'beach', name: 'Changi Beach Park', at: [106, -164], radius: 16, role: 'objective', note: 'New. The lawn carries the practice range.' },
      { id: 'coast', name: 'Coast park connector', at: [224, 40], radius: 9, role: 'landmark', note: 'Down the east shore beside Changi Coast Road.' },
    ],
    links: [
      { from: 'kerb-north', to: 't2', kind: 'main', via: [[26, 30]] },
      { from: 'kerb-south', to: 't2', kind: 'main', via: [[26, 120]] },
      { from: 'kerb-north', to: 'jewel', kind: 'main', via: [[-6, 40]] },
      { from: 'kerb-south', to: 'jewel', kind: 'main', via: [[-6, 112]] },
      { from: 'jewel', to: 't2', kind: 'main' },
      { from: 'jewel', to: 't3', kind: 'main' },
      { from: 'jewel', to: 't1', kind: 'main', via: [[-70, 2]] },
      { from: 'jewel', to: 'tower', kind: 'side' },
      { from: 'tower', to: 'station', kind: 'side' },
      { from: 't3', to: 'hotel', kind: 'side', via: [[-170, 134]] },
      { from: 'station', to: 'hotel', kind: 'side', via: [[-154, 186]] },
      { from: 'kerb-south', to: 'coach', kind: 'side' },
      { from: 'station', to: 'coach', kind: 'side', via: [[11, 188]] },
      { from: 't2', to: 'apron', kind: 'main' },
      { from: 't1', to: 'apron-north', kind: 'main' },
      { from: 'apron-north', to: 'apron', kind: 'main', via: [[60, -80]] },
      { from: 'kerb-north', to: 'apron', kind: 'side', via: [[19, -22], [60, -30]] },
      { from: 'apron', to: 'coast', kind: 'side', via: [[200, 59]] },
      { from: 'apron', to: 'fire', kind: 'side', via: [[151, 178]] },
      { from: 'coach', to: 'fire', kind: 'side', via: [[70, 187]] },
      { from: 'fire', to: 'coast', kind: 'side', via: [[170, 187], [212, 194]] },
      { from: 't3', to: 'cargo', kind: 'side', via: [[-170, 0], [-196, -34]] },
      { from: 'apron-north', to: 'cargo', kind: 'side', via: [[-176, -57], [-197, -52]] },
      { from: 'cargo', to: 'sailing', kind: 'side', via: [[-190, -106], [-168, -112]] },
      { from: 'sailing', to: 'boardwalk', kind: 'main', via: [[-226, -150], [-222, -192]] },
      { from: 'boardwalk', to: 'ferry', kind: 'main', via: [[-100, -195]] },
      { from: 'sailing', to: 'village-hotel', kind: 'side' },
      { from: 'village-hotel', to: 'shops', kind: 'main' },
      { from: 'shops', to: 'hawker', kind: 'main' },
      { from: 'hawker', to: 'ferry', kind: 'main' },
      { from: 'hawker', to: 'bus', kind: 'side' },
      { from: 'ferry', to: 'jetty', kind: 'main' },
      { from: 'ferry', to: 'creek', kind: 'main', via: [[4, -180]] },
      { from: 'creek', to: 'beach', kind: 'main', via: [[50, -180]] },
      { from: 'beach', to: 'coast', kind: 'main', via: [[180, -170], [219, -104]] },
      { from: 'bus', to: 't1', kind: 'side', via: [[-40, -123], [19, -110], [19, -22]] },
      { from: 'beach', to: 'apron', kind: 'side', via: [[121, -126], [121, -106]] },
    ],
  },

  ground: {
    areas: [
      // The district is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-264, -229, 264, 229) },
      { id: 'beach-lawn', kind: 'planting', name: 'Changi Beach Park', smooth: false, outline: box(64, -184, 146, -140) },
      { id: 'apron-ground', kind: 'pavement', name: 'Apron', smooth: false, outline: [[-176, -92], [-150, -106], [168, -106], [200, -70], [200, 178], [88, 178], [88, 18], [36, 18], [36, -22], [0, -22], [0, -54], [-140, -54], [-140, -22], [-176, -22]] },
      { id: 'jewel-plaza', kind: 'plaza', name: 'Jewel', smooth: false, outline: [[-142, 10], [2, 10], [2, 144], [-142, 144]] },
      { id: 'terminal-1-forecourt', kind: 'plaza', name: 'Terminal 1', smooth: false, outline: [[-176, -24], [34, -24], [34, -6], [-176, -6]] },
      { id: 'terminal-2-forecourt', kind: 'plaza', name: 'Terminal 2', smooth: false, outline: [[18, -6], [34, -6], [34, 146], [18, 146]] },
      { id: 'terminal-3-forecourt', kind: 'plaza', name: 'Terminal 3', smooth: false, outline: [[-182, -6], [-160, -6], [-160, 144], [-182, 144]] },
      { id: 'tower-court', kind: 'plaza', name: 'Control tower', smooth: false, outline: [[-112, 144], [-28, 144], [-28, 202], [-112, 202]] },
      { id: 'hotel-court', kind: 'plaza', name: 'Crowne Plaza', smooth: false, outline: [[-238, 128], [-160, 128], [-160, 176], [-238, 176]] },
      { id: 'coach-stand', kind: 'plaza', name: 'Coach stand', smooth: false, outline: [[20, 138], [96, 138], [96, 178], [20, 178]] },
      { id: 'cargo-yard', kind: 'plaza', name: 'Changi Airfreight Centre', smooth: false, outline: [[-254, -84], [-205, -84], [-205, -38], [-254, -38]] },
      { id: 'village-square', kind: 'plaza', name: 'Changi Village', smooth: false, outline: [[-114, -182], [-16, -182], [-16, -132], [-114, -132]] },
      { id: 'ferry-plaza', kind: 'plaza', name: 'Changi Point Ferry Terminal', smooth: false, outline: [[-46, -201], [-10, -201.5], [3, -197], [6, -184], [-46, -184]] },
      { id: 'hotel-forecourt', kind: 'plaza', name: 'Village Hotel Changi', smooth: false, outline: [[-154, -176], [-118, -176], [-118, -132], [-154, -132]] },
      { id: 'boat-yard', kind: 'plaza', name: 'Changi Sailing Club', smooth: false, outline: [[-214, -176], [-156, -176], [-156, -146], [-214, -146]] },
      { id: 'fire-station-yard', kind: 'plaza', name: 'Airport fire station', smooth: false, outline: [[92, 190], [148, 190], [148, 218], [92, 218]] },
      { id: 'car-park', kind: 'plaza', name: 'Car park', smooth: false, outline: [[-252, 184], [-220, 184], [-220, 218], [-252, 218]] },
      { id: 'park-gate', kind: 'plaza', name: 'Changi Beach Park', smooth: false, outline: [[36, -176], [56, -176], [56, -160], [36, -160]] },
      { id: 'sea', kind: 'water', name: 'Serangoon Harbour', smooth: false, outline: SEA },
    ],
    streets: [
      { id: 'loyang-avenue', name: 'Loyang Avenue', kind: 'road', width: 10, path: [[-264, -88], [-240, -94], [-190, -106], [-150, -117], [-110, -122]] },
      { id: 'changi-village-road', name: 'Changi Village Road', kind: 'road', width: 8, path: [[-110, -122], [-60, -124], [-20, -121], [18, -117]] },
      { id: 'nicoll-drive', name: 'Nicoll Drive', kind: 'road', width: 8, path: [[18, -117], [60, -121], [110, -127], [160, -124], [192, -110], [208, -84]] },
      { id: 'changi-coast-road', name: 'Changi Coast Road', kind: 'road', width: 8, path: [[208, -84], [212, -40], [214, 10], [211, 60], [213, 110], [210, 160], [212, 205], [214, 229]] },
      { id: 'airport-boulevard', name: 'Airport Boulevard', kind: 'road', width: 10, path: [[-158, 229], [-156, 205], [-151, 160], [-153, 110], [-150, 60], [-149, 30], [-141, 12], [-122, 3], [-90, 1], [-55, 3], [-22, 1], [-2, 8], [9, 26], [12, 60], [10, 105], [13, 150], [9, 200], [8, 229]] },
      { id: 'airport-cargo-road', name: 'Airport Cargo Road', kind: 'road', width: 8, path: [[-190, -106], [-197, -70], [-196, -34], [-184, -8], [-164, 8], [-149, 30]] },
      { id: 'lorong-bekukong', name: 'Lorong Bekukong', kind: 'road', width: 6, path: [[-8, -121], [-6, -140], [-3, -158], [-2, -176]] },
      { id: 'coastal-walk', name: 'Changi Point Coastal Boardwalk', kind: 'walk', width: 3, path: [[-46, -194], [-70, -198], [-100, -195], [-122, -194]] },
      { id: 'coastal-walk-west', name: 'Changi Point Coastal Boardwalk', kind: 'walk', width: 3, path: [[-218, -194], [-228, -186], [-234, -168], [-232, -150], [-226, -134], [-228, -108]] },
      { id: 'village-lane', name: 'Village lane', kind: 'walk', width: 5, smooth: false, path: [[-118, -158], [-62, -158]] },
      { id: 'creek-walk', name: 'Creek walk', kind: 'walk', width: 3, path: [[6, -168], [4, -180], [-2, -190]] },
      { id: 'beach-walk', name: 'Changi Beach park connector', kind: 'walk', width: 4, path: [[34, -168], [50, -180], [84, -190], [120, -190], [152, -184], [180, -170], [199, -152], [212, -130], [219, -104], [222, -64], [224, -14], [223, 36], [225, 86], [224, 136], [226, 172], [224, 186], [221.5, 196]] },
      { id: 'park-walk', kind: 'walk', width: 3, path: [[47, -133], [42, -148], [42, -164]] },
      { id: 'cargo-walk', kind: 'walk', width: 3, path: [[-204, -30], [-220, -28], [-236, -30]] },
      { id: 'south-walk', name: 'Park connector', kind: 'walk', width: 3, path: [[24, 186], [70, 187], [120, 185], [170, 187], [202.5, 195]] },
      { id: 'hotel-walk', kind: 'walk', width: 3, path: [[-205, 178], [-206, 190], [-200, 202]] },
      { id: 'departure-viaduct-west', name: 'Departure viaduct', kind: 'bridge', width: 11, deck: 10.6, smooth: false, path: [[-173.5, 142], [-173.5, -15.5]] },
      { id: 'departure-viaduct-north', name: 'Departure viaduct', kind: 'bridge', width: 11, deck: 10.6, smooth: false, path: [[-179, -15.5], [31.5, -15.5]] },
      { id: 'departure-viaduct-east', name: 'Departure viaduct', kind: 'bridge', width: 11, deck: 10.6, smooth: false, path: [[26, -15.5], [26, 144]] },
      { id: 'skytrain', name: 'Skytrain', kind: 'bridge', width: 3, deck: 15.5, smooth: false, path: [[-180, 52], [32, 52]] },
      { id: 'link-bridges', name: 'Link bridges', kind: 'bridge', width: 6, deck: 4.8, smooth: false, path: [[-180, 74], [32, 74]] },
      { id: 'deck-ferry-jetty', name: 'Changi Point jetty', kind: 'bridge', width: 8, deck: 0.1, smooth: false, path: [[-14, -222], [-14, -202]] },
      { id: 'deck-creek-footbridge', name: 'Changi Creek footbridge', kind: 'bridge', width: 4, deck: 0.1, smooth: false, path: [[8, -168], [34, -168]] },
      { id: 'deck-coastal-boardwalk', name: 'Changi Point Coastal Boardwalk', kind: 'bridge', width: 4, deck: 0.1, smooth: false, path: [[-218, -194], [-122, -194]] },
    ],
    blocks: [
      { id: 'jewel-dome', name: 'Jewel', smooth: false, height: 37, outline: round(-70, 74, 62) },
      { id: 'terminal-1', name: 'Terminal 1', smooth: false, height: 18, outline: box(-140, -54, 0, -22) },
      { id: 'terminal-2', name: 'Terminal 2', smooth: false, height: 18, outline: box(32, 18, 88, 130) },
      { id: 'terminal-3', name: 'Terminal 3', smooth: false, height: 18, outline: box(-236, 20, -180, 128) },
      { id: 'control-tower', name: 'Control tower', smooth: false, height: 80, outline: round(-70, 160, 7.5) },
      { id: 'mrt-station', name: 'Changi Airport station', smooth: false, height: 9, outline: box(-112, 182, -28, 198) },
      { id: 'crowne-plaza', name: 'Crowne Plaza', smooth: false, height: 32, outline: box(-234, 140, -190, 170) },
      { id: 'fire-station', name: 'Airport fire station', smooth: false, height: 9, outline: box(96, 200, 144, 216) },
      { id: 'airfreight-1', name: 'Changi Airfreight Centre', smooth: false, height: 10, outline: box(-250, -82, -212, -64) },
      { id: 'airfreight-2', name: 'Changi Airfreight Centre', smooth: false, height: 10, outline: box(-250, -58, -212, -42) },
      { id: 'hawker-centre', name: 'Changi Village Hawker Centre', smooth: false, height: 7, base: 6, outline: box(-58, -180, -22, -152) },
      { id: 'bus-terminal', name: 'Bus terminal', smooth: false, height: 6, base: 5, outline: box(-58, -147, -22, -134) },
      { id: 'village-shops-1', name: 'Changi Village shops', smooth: false, height: 13, outline: box(-110, -178, -66, -166) },
      { id: 'village-shops-2', name: 'Changi Village shops', smooth: false, height: 13, outline: box(-110, -150, -66, -138) },
      { id: 'village-hotel-block', name: 'Village Hotel Changi', smooth: false, height: 28, outline: box(-150, -172, -122, -148) },
      { id: 'ferry-terminal', name: 'Changi Point Ferry Terminal', smooth: false, height: 8, outline: box(-42, -199, -24, -186) },
      { id: 'sailing-club', name: 'Changi Sailing Club', smooth: false, height: 7, outline: box(-208, -172, -184, -156) },
      { id: 'park-block', smooth: false, height: 4, outline: box(170, -156, 184, -146) },
      { id: 'aircraft-t1-west', name: 'Aircraft', smooth: false, height: 5.6, outline: aircraft(-104, -81, 'south', 0.62) },
      { id: 'aircraft-t1-east', name: 'Aircraft', smooth: false, height: 5.6, outline: aircraft(-36, -81, 'south', 0.62) },
      { id: 'aircraft-t2-north', name: 'Aircraft', smooth: false, height: 9, outline: aircraft(134, 50, 'west', 1) },
      { id: 'aircraft-t2-south', name: 'Aircraft', smooth: false, height: 5.6, outline: aircraft(120, 120, 'west', 0.62) },
      { id: 'aircraft-remote', name: 'Aircraft', smooth: false, height: 5.6, outline: aircraft(128, -52, 'west', 0.62) },
    ],
  },
};
