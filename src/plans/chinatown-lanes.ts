/** Chinatown redrawn from the real city: the lanes run from New Bridge Road to South Bridge Road, each lane ends at
 * its own temple or mosque, and a hill stands on the east side with Club Street curving over it. A proposal at the
 * sketch only; nothing here is built and no ground plan is drawn until the sketch is agreed. Drawn from general
 * knowledge of the area, with no reference image captured. Pagoda Street, Smith Street, Chinatown Complex and
 * Kreta Ayer square are meant to stay as they stand. */
import type { LevelPlan } from '../game/level-plan';

export const CHINATOWN_LANES_PLAN: LevelPlan = {
  id: 'lanes', district: 'chinatown', drawn: '2026-12-14',
  title: 'Lanes between two big roads, and a hill on the east',
  summary: 'Today Chinatown is a grid of equal blocks inside a ring road, with shophouses only down the middle, three big buildings alone on lawns and empty blocks round the edge. This takes the ring road away and makes the two real roads the frame: New Bridge Road bows down the west side and South Bridge Road down the east. The lanes fill the ground between them and each one ends at its own temple. East of South Bridge Road the ground climbs to Ann Siang Hill, with Club Street curving over it. Pagoda Street, Smith Street, Chinatown Complex and Kreta Ayer square stay as they are.',
  threads: { sketch: 'chinatown-lanes-1-sketch' },
  sketch: {
    places: [
      { id: 'peoples-park', name: 'People’s Park', at: [-212, -112], radius: 15, role: 'spawn', note: 'One team starts here. The yellow slab moves across New Bridge Road onto a podium of shops, and a footbridge crosses the road from the podium to the head of Pagoda Street, where the station entrance moves to.' },
      { id: 'maxwell', name: 'Maxwell market', at: [150, 168], radius: 15, role: 'spawn', note: 'New. The other team starts here, under the long roof of a hawker centre on the corner of South Bridge Road. Today this corner is empty.' },
      { id: 'complex', name: 'Chinatown Complex', at: [-120, -18], radius: 16, role: 'objective', note: 'Stays as it is: the open market hall with the dining floor upstairs.' },
      { id: 'pagoda', name: 'Pagoda Street', at: [-15, -15], radius: 15, role: 'objective', note: 'Stays as it is. The road across its west end becomes Trengganu Street, a lane of stalls that joins it to Smith Street, and its east end now stops at the gate tower of Sri Mariamman.' },
      { id: 'smith', name: 'Smith Street', at: [-10, 80], radius: 15, role: 'objective', note: 'Stays as it is: the food street, its two open shops, the roof that comes down, and the match played here.' },
      { id: 'ann-siang', name: 'Ann Siang Hill', at: [205, -5], radius: 16, role: 'objective', note: 'New. The flat lawn on the east side becomes a hill with a small park on top, looking down on South Bridge Road. Steps go down the front to the road and down the back to Telok Ayer green.' },
      { id: 'mosque-street', name: 'Mosque Street', at: [-70, -108], radius: 28, role: 'quarter', note: 'Rows of shophouses facing each other across two narrow streets, where the slab and the empty north blocks are today. They run from New Bridge Road to the mosque.' },
      { id: 'new-bridge', name: 'New Bridge Road', at: [-215, 30], radius: 24, role: 'quarter', note: 'The big road down the west side, bowing round the lanes. Old theatre and department store fronts line its far side with a covered walk under them. Today the west edge is two empty blocks.' },
      { id: 'south-bridge', name: 'South Bridge Road', at: [150, -50], radius: 13, role: 'quarter', note: 'The big road down the east side, with the hill on one hand and the three gates on the other, and a five-foot way along both sides. It bows, so the mosque cannot be seen from the market.' },
      { id: 'kreta-ayer', name: 'Kreta Ayer square', at: [-124, 78], radius: 20, role: 'quarter', note: 'Stays as it is, with its stage wall and the practice range.' },
      { id: 'keong-saik', name: 'Keong Saik Road', at: [-150, 165], radius: 30, role: 'quarter', note: 'A street that bends between two rows of shophouses, with a wedge-shaped corner house where Bukit Pasoh forks off. Today the south-west is a short row and bare ground.' },
      { id: 'sago', name: 'Sago Street', at: [0, 152], radius: 17, role: 'quarter', note: 'The row at the south end stays and gets a second row facing it, so it is a street and not a wall by the road.' },
      { id: 'club-street', name: 'Club Street', at: [205, 100], radius: 26, role: 'quarter', note: 'The stepped terraces move here, onto the hill, along a street that climbs and curves so the top is hidden from the bottom.' },
      { id: 'hong-lim', name: 'Hong Lim Park', at: [185, -150], radius: 22, role: 'quarter', note: 'A lawn under big trees with a small open stage, at the north end of South Bridge Road. Today this corner is empty.' },
      { id: 'jamae', name: 'Jamae Mosque', at: [95, -95], radius: 13, role: 'landmark', note: 'New. A pale green mosque with two gate towers closes the end of Mosque Street, with a court behind the gate that can be walked through.' },
      { id: 'mariamman', name: 'Sri Mariamman', at: [95, -14], radius: 14, role: 'landmark', note: 'Moves one block south to the end of Pagoda Street, where it really stands. The walled court opens: in under the gate tower from the big road, out by a side door into the lane.' },
      { id: 'tooth', name: 'Buddha Tooth temple', at: [95, 78], radius: 15, role: 'landmark', note: 'Moves one block south to the end of Smith Street, which is nearer its real place, and gets a colonnade round its foot to fight under.' },
    ],
    links: [
      { from: 'peoples-park', to: 'mosque-street', kind: 'main', via: [[-150, -130]] },
      { from: 'mosque-street', to: 'jamae', kind: 'main', via: [[14, -118]] },
      { from: 'peoples-park', to: 'pagoda', kind: 'main', via: [[-172, -66], [-76, -44]] },
      { from: 'peoples-park', to: 'new-bridge', kind: 'main', via: [[-228, -40]] },
      { from: 'new-bridge', to: 'keong-saik', kind: 'main', via: [[-208, 112]] },
      { from: 'maxwell', to: 'tooth', kind: 'side', via: [[112, 132]] },
      { from: 'tooth', to: 'smith', kind: 'main', via: [[44, 92]] },
      { from: 'maxwell', to: 'club-street', kind: 'main', via: [[190, 150]] },
      { from: 'club-street', to: 'ann-siang', kind: 'main', via: [[234, 48]] },
      { from: 'ann-siang', to: 'mariamman', kind: 'main', via: [[152, 10]] },
      { from: 'mariamman', to: 'pagoda', kind: 'main', via: [[42, -24]] },
      { from: 'maxwell', to: 'sago', kind: 'main', via: [[72, 176]] },
      { from: 'sago', to: 'keong-saik', kind: 'main', via: [[-72, 188]] },
      { from: 'pagoda', to: 'smith', kind: 'side', via: [[-68, 32]] },
      { from: 'mosque-street', to: 'pagoda', kind: 'side', via: [[-62, -58]] },
      { from: 'complex', to: 'pagoda', kind: 'side', via: [[-70, -8]] },
      { from: 'new-bridge', to: 'complex', kind: 'side', via: [[-170, 12]] },
      { from: 'complex', to: 'kreta-ayer', kind: 'side', via: [[-138, 34]] },
      { from: 'kreta-ayer', to: 'smith', kind: 'side', via: [[-70, 92]] },
      { from: 'kreta-ayer', to: 'keong-saik', kind: 'side', via: [[-152, 120]] },
      { from: 'smith', to: 'sago', kind: 'side', via: [[-36, 120]] },
      { from: 'hong-lim', to: 'south-bridge', kind: 'main', via: [[162, -104]] },
      { from: 'south-bridge', to: 'maxwell', kind: 'main', via: [[140, 30], [136, 112]] },
      { from: 'jamae', to: 'south-bridge', kind: 'side', via: [[128, -76]] },
      { from: 'tooth', to: 'club-street', kind: 'side', via: [[150, 96]] },
      { from: 'ann-siang', to: 'hong-lim', kind: 'side', via: [[232, -88]] },
    ],
  },
};
