/** Orchard redrawn so the boulevard turns twice and each side has a bent street behind it, in place of the grid
 * inside a ring road. A proposal at the sketch only; nothing here is built and no ground plan is drawn until the
 * sketch is agreed. Drawn from general knowledge of the area, with no reference image captured. The three opened
 * malls, TANGS, Somerset plaza and the middle stretch of the boulevard (the team arena and the flood) are meant to
 * stay where they are. The mall side and the TANGS side are swapped north for south against the real street; the
 * sketch leaves that as built. */
import type { LevelPlan } from '../game/level-plan';

export const ORCHARD_BENDS_PLAN: LevelPlan = {
  id: 'bends', district: 'orchard', drawn: '2026-12-14',
  title: 'A boulevard that turns, and a street behind each side',
  summary: 'Today the boulevard is one straight line from edge to edge, seven more straight roads make a grid round it, and the four corners hold almost nothing. This turns the boulevard at Scotts junction and again past Ngee Ann City, so neither end sees the other. Behind the malls a bowed back street takes their rear doors, behind TANGS a road climbs to the top of Emerald Hill, and the terraces follow a lane that bends up from Peranakan Place. The malls, TANGS, Somerset plaza and the middle of the boulevard stay where they are.',
  threads: { sketch: 'orchard-bends-1-sketch' },
  sketch: {
    places: [
      { id: 'tanglin', name: 'Tanglin end', at: [-222, 58], radius: 15, role: 'spawn', note: 'One team starts here, at the hotel taxi stand where the boulevard comes in under the trees.' },
      { id: 'dhoby', name: 'Dhoby Ghaut', at: [224, -128], radius: 16, role: 'spawn', note: 'The other team starts here, on a station plaza at the far end. Today this corner is empty.' },
      { id: 'scotts', name: 'Scotts junction', at: [-168, 6], radius: 14, role: 'objective', note: 'The boulevard turns here, between the glass corner of ION and the green eaves of TANGS. From either leg you see the junction and no further.' },
      { id: 'crossing', name: 'Orchard crossing', at: [-4, 5], radius: 14, role: 'objective', note: 'Stays as it is: the middle of the boulevard, the station entrance, the small team arena and the stretch that floods.' },
      { id: 'peranakan', name: 'Peranakan Place', at: [130, 20], radius: 14, role: 'objective', note: 'New. A small court of shophouse bars at the foot of Emerald Hill, where the boulevard starts its second turn.' },
      { id: 'ion', name: 'ION Orchard', at: [-115, -62], radius: 24, role: 'quarter', note: 'Stays: the atrium and its two gallery floors.' },
      { id: 'wisma', name: 'Wisma Atria', at: [0, -62], radius: 22, role: 'quarter', note: 'Stays, with the bookshop at the back and the gallery links to the malls either side.' },
      { id: 'ngee-ann', name: 'Ngee Ann City', at: [117, -62], radius: 24, role: 'quarter', note: 'Stays: the twin towers, the galleries and the tiled square in front.' },
      { id: 'tangs', name: 'TANGS', at: [-115, 68], radius: 22, role: 'landmark', note: 'Stays where it is. It is the one big store you cannot walk into; opening it is left for later.' },
      { id: 'somerset', name: 'Somerset plaza', at: [0, 66], radius: 22, role: 'quarter', note: 'Stays: the screen wall, the steps and the skate bowl.' },
      { id: 'paterson', name: 'Paterson Road', at: [-204, -120], radius: 26, role: 'quarter', note: 'The hotel slab stays. The road past it curves round behind ION, with a second hotel and its driveway on the corner that is bare today.' },
      { id: 'orchard-turn', name: 'Orchard Turn', at: [-20, -152], radius: 26, role: 'quarter', note: 'The street behind the malls bows instead of running straight: rear doors, loading bays and a row of shophouses across the way. The sheltered way round the boulevard.' },
      { id: 'scotts-road', name: 'Scotts Road', at: [-184, 138], radius: 26, role: 'quarter', note: 'Hotels that front the road, each with a porch and a driveway, as the road curves away from the junction. Today this corner is a lawn.' },
      { id: 'cairnhill', name: 'Cairnhill', at: [-10, 152], radius: 26, role: 'quarter', note: 'A road that rises behind TANGS and Somerset plaza to the top of Emerald Hill, with flats on street blocks and car porches under them.' },
      { id: 'emerald', name: 'Emerald Hill', at: [138, 112], radius: 30, role: 'quarter', note: 'The two terrace rows stop being a straight pair. They follow a lane that bends and climbs from Peranakan Place, with porches and garden walls to fight along, and the top of the hill fills the empty corner.' },
      { id: 'green', name: 'Dhoby Ghaut green', at: [205, 62], radius: 24, role: 'quarter', note: 'Stays, and stops being a bare strip between two roads: paths, more trees, and the bandstand at its head inside the bend of the boulevard.' },
    ],
    links: [
      { from: 'tanglin', to: 'scotts', kind: 'main', via: [[-204, 24]] },
      { from: 'scotts', to: 'crossing', kind: 'main', via: [[-90, 9]] },
      { from: 'crossing', to: 'peranakan', kind: 'main', via: [[66, 2]] },
      { from: 'peranakan', to: 'dhoby', kind: 'main', via: [[172, -6], [204, -62]] },
      { from: 'scotts', to: 'paterson', kind: 'side', via: [[-184, -56]] },
      { from: 'paterson', to: 'orchard-turn', kind: 'side', via: [[-128, -168]] },
      { from: 'orchard-turn', to: 'dhoby', kind: 'side', via: [[92, -172], [172, -160]] },
      { from: 'tanglin', to: 'scotts-road', kind: 'side', via: [[-216, 104]] },
      { from: 'scotts-road', to: 'cairnhill', kind: 'side', via: [[-108, 170]] },
      { from: 'cairnhill', to: 'emerald', kind: 'side', via: [[62, 170], [112, 150]] },
      { from: 'emerald', to: 'green', kind: 'side', via: [[178, 100]] },
      { from: 'green', to: 'dhoby', kind: 'side', via: [[238, -24]] },
      { from: 'peranakan', to: 'emerald', kind: 'side', via: [[112, 60]] },
      { from: 'peranakan', to: 'green', kind: 'side', via: [[168, 30]] },
      { from: 'peranakan', to: 'ngee-ann', kind: 'side' },
      { from: 'scotts', to: 'ion', kind: 'side', via: [[-146, -26]] },
      { from: 'ion', to: 'wisma', kind: 'side', via: [[-58, -92]] },
      { from: 'wisma', to: 'ngee-ann', kind: 'side', via: [[58, -92]] },
      { from: 'crossing', to: 'wisma', kind: 'side' },
      { from: 'wisma', to: 'orchard-turn', kind: 'side', via: [[-22, -112]] },
      { from: 'crossing', to: 'somerset', kind: 'side' },
      { from: 'somerset', to: 'cairnhill', kind: 'side', via: [[14, 112]] },
      { from: 'scotts-road', to: 'somerset', kind: 'side', via: [[-110, 118], [-56, 104]] },
    ],
  },
};
