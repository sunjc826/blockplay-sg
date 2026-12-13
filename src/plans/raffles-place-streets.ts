/** Raffles Place redrawn from the real city: the river with a bent south bank, the bay down the east side, and
 * streets that curve and run on the slant in place of the grid. A proposal at the sketch only; nothing here is
 * built and no ground plan is drawn until the sketch is agreed. Drawn from general knowledge of the area, with no
 * reference image captured. The square, the station entrances and the Market Street arcades are meant to stay. */
import type { LevelPlan } from '../game/level-plan';

export const RAFFLES_STREETS_PLAN: LevelPlan = {
  id: 'streets', district: 'raffles-place', drawn: '2026-12-14',
  title: 'A river, a bay and streets that bend',
  summary: 'Today every street is straight, every corner is square and each tower stands alone on a lawn. This brings the river into the map along a bent quay, makes the east side the bay, and lets the streets follow the real ones: Boat Quay curves, Telok Ayer Street follows the old shore, Robinson Road and Shenton Way run on the slant. The square, the station and the Market Street arcades stay where they are.',
  threads: { sketch: 'raffles-streets-1-sketch' },
  sketch: {
    water: [{ id: 'river-and-bay', outline: [[-330, -112], [-290, -112], [-235, -99], [-170, -88], [-110, -92], [-50, -104], [20, -110], [100, -112], [165, -110], [216, -98], [248, -62], [258, 10], [256, 90], [266, 132], [290, 152], [330, 160], [330, -170], [-330, -170]] }],
    places: [
      { id: 'far-east', name: 'Far East Square', at: [-236, 42], radius: 15, role: 'spawn', note: 'One team starts here, in the courts of the low shophouse blocks on the west side.' },
      { id: 'pier', name: 'Clifford Pier', at: [240, 34], radius: 15, role: 'spawn', note: 'The other team starts here, at a roofed pier hall on the bay. The east road becomes a quay.' },
      { id: 'steps', name: 'River steps', at: [-28, -98], radius: 13, role: 'objective', note: 'New. Steps down to the river where the quay meets the square’s north side. Today the river is a strip behind a wall.' },
      { id: 'square', name: 'Raffles square', at: [0, -25], radius: 16, role: 'objective', note: 'Stays as it is: the lawns, the station entrances and the towers round it.' },
      { id: 'market', name: 'Lau Pa Sat', at: [24, 190], radius: 16, role: 'objective', note: 'The market hall stays on its spot and becomes the eight-sided market with arms, with a satay street along one side.' },
      { id: 'boat-quay', name: 'Boat Quay', at: [-168, -66], radius: 27, role: 'quarter', note: 'The bank bulges south and a row of shophouses follows the curve, with a second curved street behind it. The lanes between bend, so the river shows only when you step out onto the quay.' },
      { id: 'chulia', name: 'Chulia Street', at: [-112, 22], radius: 25, role: 'quarter', note: 'The bank towers behind the quay, each on a block with a covered way through its foot.' },
      { id: 'telok-ayer', name: 'Telok Ayer', at: [-176, 168], radius: 33, role: 'quarter', note: 'Telok Ayer Street bends along the old shoreline between two rows of shophouses, past a temple court and a small green.' },
      { id: 'market-street', name: 'Market Street', at: [10, 92], radius: 22, role: 'quarter', note: 'Stays: the two podiums with their upstairs galleries.' },
      { id: 'change-alley', name: 'Change Alley', at: [128, 30], radius: 23, role: 'quarter', note: 'A covered passage through the towers from the square to the quay, with shops along it.' },
      { id: 'shenton', name: 'Shenton Way', at: [176, 178], radius: 33, role: 'quarter', note: 'Towers on street blocks between two streets that run on the slant, with covered walks under them and a park on the corner. Today this corner is empty.' },
      { id: 'fullerton', name: 'Fullerton', at: [176, -84], radius: 19, role: 'landmark', note: 'New. One big stone block on the point where the river meets the bay, with a colonnade round it to walk and fight under.' },
    ],
    links: [
      { from: 'far-east', to: 'boat-quay', kind: 'main', via: [[-232, -12]] },
      { from: 'boat-quay', to: 'steps', kind: 'main', via: [[-108, -80]] },
      { from: 'far-east', to: 'chulia', kind: 'main', via: [[-176, 44]] },
      { from: 'chulia', to: 'square', kind: 'main', via: [[-60, -8]] },
      { from: 'far-east', to: 'telok-ayer', kind: 'main', via: [[-226, 108]] },
      { from: 'telok-ayer', to: 'market', kind: 'main', via: [[-112, 214], [-44, 206]] },
      { from: 'pier', to: 'fullerton', kind: 'main', via: [[236, -40]] },
      { from: 'fullerton', to: 'steps', kind: 'main', via: [[112, -100], [40, -94]] },
      { from: 'pier', to: 'change-alley', kind: 'main', via: [[190, 20]] },
      { from: 'change-alley', to: 'square', kind: 'main', via: [[66, -4]] },
      { from: 'pier', to: 'shenton', kind: 'main', via: [[238, 110]] },
      { from: 'shenton', to: 'market', kind: 'main', via: [[108, 212]] },
      { from: 'square', to: 'steps', kind: 'side', via: [[-22, -66]] },
      { from: 'square', to: 'market-street', kind: 'side' },
      { from: 'market-street', to: 'market', kind: 'side', via: [[-4, 142]] },
      { from: 'boat-quay', to: 'chulia', kind: 'side' },
      { from: 'chulia', to: 'telok-ayer', kind: 'side', via: [[-158, 96]] },
      { from: 'chulia', to: 'market-street', kind: 'side', via: [[-52, 70]] },
      { from: 'change-alley', to: 'market-street', kind: 'side', via: [[70, 74]] },
      { from: 'change-alley', to: 'shenton', kind: 'side', via: [[160, 104]] },
      { from: 'fullerton', to: 'change-alley', kind: 'side', via: [[142, -32]] },
      { from: 'steps', to: 'pier', kind: 'water', via: [[60, -124], [200, -122], [272, -60]] },
    ],
  },
};
