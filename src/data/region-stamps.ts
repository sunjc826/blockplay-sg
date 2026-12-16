import { marinaPoint } from '../game/marina-layout.ts';
// Shared trusted collectible catalog: renderer and companion server use the same data.
export const MARINA_STAMPS = [
  { name: 'Waterfront', x: 45, z: 65 },
  { name: 'City skyline', x: -103, z: 15 },
  { name: 'Bay crossing', x: -20, z: -112 },
  { name: 'Lotus museum', x: 103, z: -77 },
  { name: 'SkyPark', x: 124, z: 79 },
  { name: 'Waterfront terraces', x: -191, z: 95 },
  // On the plaza at the foot of the Esplanade steps: stamps are collected at ground level.
  { name: 'Esplanade gardens', x: -25, z: -130 },
  { name: 'Bayfront greenway', x: 214, z: 17 },
  { name: 'Southern gardens', x: 25, z: 140 },
  { name: 'Garden canopy walk', x: 327, z: 140 },
  { name: 'Conservatory avenue', x: 326, z: -130 },
  { name: 'Observation wheel', x: 246, z: -265 },
  { name: 'Harbour promenade', x: 85, z: 228 },
  // Under the colonnade of the Shenton row, on the boulevard.
  { name: 'Civic arcade', x: -257, z: 77 },
].map(marinaPoint);

export const QUEENSTOWN_STAMPS = [
  { name: 'Queenstown station', x: 0, z: 41 },
  { name: 'Void deck', x: -73, z: -44 },
  { name: 'Community court', x: 85, z: -40 },
  { name: 'Library garden', x: 34, z: -88 },
  { name: 'Green corridor', x: -138, z: 134 },
  { name: 'Commonwealth gardens', x: -193, z: -135 },
  { name: 'Dawson courtyard', x: 182, z: 139 },
  { name: 'Neighbourhood gateway', x: 0, z: -162 },
];

export const RAFFLES_STAMPS = [
  { name: 'Raffles square', x: 0, z: -20 }, { name: 'MRT entrance', x: 34, z: 12 },
  { name: 'Battery promenade', x: 120, z: -102 }, { name: 'Boat Quay lane', x: -200.5, z: -79 },
  { name: 'Market arcade', x: 104, z: 30 }, { name: 'Cecil street', x: -75, z: 96 },
  { name: 'River lookout', x: -28, z: -110 },
  { name: 'Cross Street arcade', x: -242, z: 85 },
  { name: 'Telok market garden', x: -112, z: 207 },
  { name: 'Robinson colonnade', x: 100, z: 222 },
  { name: 'Collyer boulevard', x: 250, z: 16 },
];

// Chinatown and the districts below are authored from general knowledge of the
// neighbourhood; they carry no street-level reference capture of their own.
export const CHINATOWN_STAMPS = [
  { name: 'Smith Street food street', x: 0, z: 80 },
  { name: 'Pagoda Street market', x: -15, z: -15 },
  { name: 'Buddha Tooth temple', x: 58, z: 146 },
  { name: 'Sri Mariamman gopuram', x: 134, z: 12.5 },
  { name: 'People’s Park Complex', x: -188, z: -112 },
  { name: 'Chinatown Complex', x: -120, z: 14 },
  { name: 'Kreta Ayer square', x: -124, z: 78 },
  { name: 'Club Street terraces', x: 188, z: 66 },
  { name: 'Chinatown station', x: -149, z: -45 },
  { name: 'Ann Siang Hill', x: 220, z: -40 },
  { name: 'Bukit Pasoh lane', x: -215, z: 156 },
];

export const KAMPONG_GLAM_STAMPS = [
  { name: 'Mosque forecourt', x: 10, z: -14 },
  { name: 'Bussorah palms', x: 10, z: -75 },
  { name: 'Haji Lane murals', x: 120.6, z: -62 },
  { name: 'Arab Street textiles', x: 78, z: -66 },
  { name: 'Heritage Centre lawn', x: -126, z: -33 },
  { name: 'Golden Landmark shops', x: 120, z: 150 },
  { name: 'Sultan Gate', x: -122.6, z: -84 },
  { name: 'Baghdad Street cafes', x: -30, z: -123 },
  { name: 'Kandahar Street', x: -56.4, z: -52 },
  { name: 'Beach Road', x: 40, z: -180 },
  { name: 'Jalan Kubor green', x: -46, z: 128 },
  { name: 'Bali Lane', x: 149.3, z: 34 },
  { name: 'Ophir field', x: 154, z: -89 },
  { name: 'Bugis Junction', x: 196, z: 117 },
  { name: 'Parkview Square', x: 212, z: -44 },
  { name: 'Hajjah Fatimah Mosque', x: -204, z: -115 },
  { name: 'Malabar Mosque', x: -211, z: 168 },
];

export const JURONG_LAKE_STAMPS = [
  { name: 'Cloud Pagoda gardens', x: -142, z: 50 },
  { name: 'Lake causeway', x: -70, z: 20 },
  { name: 'Lakeside promenade', x: -18, z: 60 },
  { name: 'Science Centre plaza', x: 170, z: -20 },
  { name: 'JEM concourse', x: 65, z: -10 },
  { name: 'Westgate atrium', x: 65, z: 110 },
  { name: 'IMM service court', x: 172, z: 135 },
  { name: 'Jurong East station forecourt', x: 65, z: 158 },
  { name: 'Bus interchange', x: 115, z: 187 },
  { name: 'Japanese garden', x: -200, z: 152 },
  { name: 'Lone Tree grassland', x: -60, z: -160 },
];

export const UPPER_THOMSON_STAMPS = [
  { name: 'Thomson shop row', x: -50, z: -14 },
  { name: 'Coffee shop corner', x: -92, z: -46 },
  { name: 'Thomson Plaza forecourt', x: 104, z: -14 },
  { name: 'Reservoir causeway', x: -190, z: 5 },
  { name: 'Boardwalk jetty', x: -162, z: -64 },
  { name: 'Nature trail junction', x: -146, z: -40 },
  { name: 'Forest trailhead', x: -128, z: 40 },
  { name: 'Upper Thomson station', x: 85, z: 36 },
  { name: 'Landed terrace', x: -50, z: 22 },
  { name: 'Thomson bus bay', x: 150, z: -40 },
  { name: 'Thomson neighbourhood green', x: 192, z: 60 },
];

export const PUNGGOL_STAMPS = [
  { name: 'Waterway promenade', x: 20, z: -60 },
  { name: 'Waterway crossing', x: 4, z: -116 },
  { name: 'Waterway Point approach', x: 20, z: 36 },
  { name: 'Town bus berths', x: 20, z: -26 },
  { name: 'Precinct court', x: -100, z: 30 },
  { name: 'Punggol LRT line', x: 215, z: 75 },
  { name: 'Punggol Point jetty', x: 215, z: 180 },
  { name: 'Waterfront lawn', x: 139, z: -20 },
  { name: 'Community club', x: -100, z: -122 },
  { name: 'Reed bank', x: -100, z: -60 },
  { name: 'Park connector', x: -212, z: 40 },
];

export const HARBOURFRONT_STAMPS = [
  { name: 'HarbourFront quay', x: 20, z: 134 },
  { name: 'VivoCity waterfront', x: 60, z: -6 },
  { name: 'Cruise terminal hall', x: -75, z: -6 },
  { name: 'Liner berth', x: -75, z: 134 },
  { name: 'Gantry wharf', x: 180, z: 134 },
  { name: 'Mount Faber path', x: -185, z: -10 },
  { name: 'Cable car tower', x: 5, z: 60 },
  { name: 'Sentosa boardwalk', x: 109, z: 165 },
  { name: 'Telok Blangah green', x: -185, z: 50 },
  { name: 'HarbourFront station', x: 60, z: 108 },
  { name: 'Harbour depot', x: 180, z: -60 },
];

export const SENTOSA_STAMPS = [
  { name: 'Boardwalk landing', x: 108, z: -150 },
  { name: 'Sentosa monorail', x: 60, z: -130 },
  { name: 'Fort ramparts approach', x: -122, z: 20 },
  { name: 'Resort forecourt', x: 30, z: 8 },
  { name: 'Hotel podium', x: 165, z: 8 },
  { name: 'Palawan beach approach', x: -90, z: 32 },
  { name: 'Beach club deck', x: 30, z: 32 },
  { name: 'Palm grove', x: -187, z: 8 },
  { name: 'Siloso beach', x: 0, z: 192 },
  { name: 'Fort Siloso Skywalk', x: -187, z: -20 },
  { name: 'Island spine', x: -30, z: 100 },
];

export const GEYLANG_STAMPS = [
  { name: 'Geylang Road', x: -40, z: 15.5 },
  { name: 'Lorong back lane', x: -87, z: -30 },
  { name: 'Geylang Serai market', x: 200, z: 19.5 },
  { name: 'Masjid forecourt', x: -56, z: 26 },
  { name: 'Kopitiam corner', x: 0, z: 31 },
  { name: 'Temple courtyard', x: 56, z: 28 },
  { name: 'Sims Drive flats', x: -153, z: -152 },
  { name: 'Kallang bridge', x: -232, z: 39.5 },
  { name: 'Kallang riverside', x: -221, z: -60 },
  { name: 'Riverside stalls', x: -197, z: 96.5 },
  { name: 'Geylang East field', x: 97, z: -150 },
  { name: 'Wisma Geylang Serai', x: 200, z: -56.5 },
  { name: 'Hari Raya bazaar', x: 200, z: -43 },
  { name: 'Joo Chiat Complex', x: 175, z: 44.5 },
  { name: 'Malay village', x: 176, z: 146 },
  { name: 'Aljunied station', x: -36, z: -174 },
  { name: 'Monastery gate', x: 37, z: -120 },
  { name: 'Paya Lebar Quarter', x: 176, z: -150 },
  { name: 'Badminton hall', x: 84, z: 158 },
  { name: 'Old Airport Road food centre', x: -98, z: 177 },
  { name: 'Lorong 24A', x: 103, z: 81.5 },
  { name: 'Lorong 9', x: -107, z: -50 },
  { name: 'Lorong 1 bus terminal', x: -202, z: -42 },
];

export const TUAS_STAMPS = [
  { name: 'Tank farm', x: -45, z: 18 },
  { name: 'Dry dock', x: -182, z: 18 },
  { name: 'Container stacks', x: 137, z: 18 },
  { name: 'Flare stack', x: -96, z: 60 },
  { name: 'Pipe rack crossing', x: -45, z: 140 },
  { name: 'Laydown yard', x: 137, z: 115 },
  { name: 'Coast road', x: -235, z: -40 },
  { name: 'Benoi truck park', x: 0, z: -168 },
  { name: 'Transmission line', x: 200, z: 18 },
  { name: 'Industrial workshop apron', x: 137, z: -180 },
  { name: 'Tuas Link station approach', x: 235, z: 44 },
];

export const WOODLANDS_STAMPS = [
  { name: 'Causeway checkpoint', x: 0, z: -90 },
  { name: 'Waterfront promenade', x: -70, z: -112 },
  { name: 'Woodlands jetty', x: 120, z: -170 },
  { name: 'Rail embankment', x: -35, z: -140 },
  { name: 'Causeway Point forecourt', x: -45, z: 32 },
  { name: 'Civic square', x: -25, z: 52 },
  { name: 'Marsiling precinct', x: -182, z: 12 },
  { name: 'Admiralty woods', x: -182, z: -90 },
  { name: 'Woodlands station', x: 200, z: 34 },
  { name: 'Woodlands interchange', x: 137, z: 32 },
  { name: 'Woodlands town green', x: 137, z: 130 },
];

export const TAMPINES_STAMPS = [
  { name: 'Round Market', x: -80, z: 8 },
  { name: 'Our Tampines Hub forecourt', x: 55, z: 8 },
  { name: 'Mall concourse', x: 40, z: 44 },
  { name: 'Bus interchange', x: 40, z: 105 },
  { name: 'Quarry pond', x: 172, z: 32 },
  { name: 'Eco green', x: -188, z: 32 },
  { name: 'Tampines North precinct', x: -188, z: 0 },
  { name: 'Simei precinct', x: 172, z: 0 },
  { name: 'Cycle path', x: -52, z: 50 },
  { name: 'Town green', x: -80, z: 158 },
  { name: 'Tampines station', x: 110, z: 44 },
];

export const TOA_PAYOH_STAMPS = [
  { name: 'Dragon playground', x: 50, z: -36 },
  { name: 'Town park tower', x: -180, z: -4 },
  { name: 'Park pond', x: -140, z: -66 },
  { name: 'Y-block courtyard', x: -70, z: 24 },
  { name: 'Town hub plaza', x: 50, z: 24 },
  { name: 'Bus berths', x: 50, z: 100 },
  { name: 'Lorong hawker centre', x: 170, z: -16 },
  { name: 'Braddell precinct', x: 170, z: 24 },
  { name: 'Toa Payoh station', x: 110, z: 24 },
  { name: 'Lorong 8 blocks', x: 50, z: 132 },
  { name: 'Northern approach', x: -10, z: -150 },
];

export const BUKIT_TIMAH_STAMPS = [
  { name: 'Rail corridor bridge', x: 60, z: 40 },
  { name: 'Bukit Timah summit trailhead', x: -175, z: 43 },
  { name: 'Nature reserve trail', x: -187, z: -96 },
  { name: 'Beauty World market', x: -55, z: 28 },
  { name: 'Black-and-white bungalows', x: -52, z: 60 },
  { name: 'Canal bridge', x: 130, z: -44 },
  { name: 'Canal walk', x: 80, z: -66 },
  { name: 'Dunearn shophouses', x: 175, z: -6 },
  { name: 'Sixth Avenue green', x: 175, z: 130 },
  { name: 'Railway station heritage node', x: 60, z: 130 },
  { name: 'Upper Bukit Timah shops', x: -55, z: 130 },
];

export const BISHAN_STAMPS = [
  { name: 'Meander bend', x: 75, z: -74 },
  { name: 'Stepping stones', x: 10, z: -35 },
  { name: 'River park path', x: -150, z: -74 },
  { name: 'Town centre atrium', x: 75, z: 40 },
  { name: 'Bus berths', x: 75, z: 170 },
  { name: 'Bishan precinct', x: -60, z: 40 },
  { name: 'Sin Ming slabs', x: -175, z: 40 },
  { name: 'Ang Mo Kio field', x: 185, z: 40 },
  { name: 'Braddell court', x: -60, z: -110 },
  { name: 'Upper river', x: -190, z: 0 },
  { name: 'Bishan station', x: 140, z: 40 },
];

export const ORCHARD_STAMPS = [
  { name: 'Orchard crossing', x: -8, z: -5 },
  { name: 'ION frontage', x: -115, z: 18 },
  { name: 'Wisma Atria', x: 0, z: 19 },
  { name: 'TANGS frontage', x: -107, z: -22 },
  { name: 'Ngee Ann forecourt', x: 117, z: 12 },
  { name: 'Somerset plaza', x: 0, z: -22 },
  { name: 'Peranakan Place', x: 128, z: -30 },
  { name: 'Orchard station', x: -33, z: 24 },
  { name: 'Scotts junction', x: -168, z: -4 },
  { name: 'Service lane', x: 56, z: 60 },
  { name: 'Dhoby Ghaut green', x: 206, z: -60 },
  { name: 'Orchard Turn', x: 20, z: 164 },
  { name: 'Cairnhill Road', x: 20, z: -144 },
  { name: 'Tanglin forecourt', x: -236, z: -88 },
  { name: 'Dhoby Ghaut plaza', x: 240, z: 124 },
];

export const CHANGI_STAMPS = [
  { name: 'Vortex basin walk', x: -55, z: 14 },
  { name: 'Canopy park', x: 4, z: -30 },
  { name: 'Terminal kerbside', x: -75, z: -166 },
  { name: 'Departure viaduct', x: 93, z: -150 },
  { name: 'Control tower apron', x: 190, z: -20 },
  { name: 'Aircraft stand', x: 60, z: 170 },
  { name: 'Runway threshold', x: -200, z: 175 },
  { name: 'Airport station', x: -215, z: -10 },
  { name: 'Hotel court', x: 120, z: 30 },
  { name: 'Coastal palms', x: 234, z: 120 },
  { name: 'Arrival garden', x: -232, z: 100 },
];

export const YISHUN_STAMPS = [
  { name: 'Welcome to Yishun — good luck', x: 0, z: 60 },
  { name: 'Northpoint forecourt', x: -70, z: -70 },
  { name: 'Yishun station approach', x: 30, z: -88 },
  { name: 'Chong Pang market aisle', x: -194, z: -145 },
  { name: 'Market kopi corner', x: -194, z: -104 },
  { name: 'West void decks', x: -194, z: -30 },
  { name: 'Heartland linkway', x: -70, z: 60 },
  { name: 'Pond north bank', x: 82, z: 65 },
  { name: 'Pond south bank', x: 82, z: 151 },
  { name: 'East neighbourhood pavilion', x: 206, z: 44 },
  { name: 'Made it out of Yishun', x: 0, z: 185 },
];

export const LITTLE_INDIA_STAMPS = [
  { name: 'Serangoon approach', x: -101, z: 60 },
  { name: 'Tekka market aisle', x: -170, z: 96 },
  { name: 'Tekka south apron', x: -170, z: 148 },
  { name: 'Painted villa veranda', x: -141, z: -7 },
  { name: 'Campbell Lane', x: -44, z: 55 },
  { name: 'Temple forecourt', x: -22, z: -124 },
  { name: 'Temple gateway passage', x: -36, z: -124 },
  { name: 'Race Course Road', x: -177, z: -66 },
  { name: 'Dunlop Street mosque', x: 82, z: 10 },
  { name: 'Little India Arcade', x: -53, z: 94 },
  { name: 'Kampong Kapor green', x: 150, z: 112 },
  { name: 'Mustafa passage', x: 110, z: -131 },
  { name: 'Farrer Park field', x: -214, z: -112 },
];

export const KATONG_JOO_CHIAT_STAMPS = [
  { name: 'Joo Chiat Road', x: -52, z: -20 },
  { name: 'Koon Seng pastel row', x: 8, z: -55.6 },
  { name: 'Back-lane yard', x: 0, z: -17 },
  { name: 'Geylang Serai end', x: -51, z: -192 },
  { name: 'Masjid Khalid', x: -58.5, z: -184 },
  { name: 'Kuan Im Tng gate', x: 44, z: -172 },
  { name: 'Tembeling Road', x: 41, z: -84 },
  { name: 'Everitt Road', x: 119, z: -84 },
  { name: 'Telok Kurau field', x: 222, z: -70 },
  { name: 'Still Road bungalows', x: 214, z: 34 },
  { name: 'Haig Road flats', x: -214, z: -156 },
  { name: 'Dunman Food Centre', x: -189, z: 2 },
  { name: 'Sri Senpaga Vinayagar gate', x: -128, z: 74 },
  { name: 'Red House', x: -225.6, z: 116.2 },
  { name: 'Katong laksa corner', x: -106, z: 89.6 },
  { name: 'Kim Choo and Rumah Bebe', x: -30, z: 105.4 },
  { name: 'Katong Antique House', x: 80, z: 109.4 },
  { name: 'Katong Square', x: -129, z: 130 },
  { name: 'i12 passage', x: -7, z: 155 },
  { name: 'Parkway Parade', x: 60, z: 160 },
  { name: 'Church of the Holy Family', x: 126, z: 172 },
  { name: 'Karikal Mahal', x: 232, z: 150 },
  { name: 'Roxy Square', x: -230, z: 148.5 },
];

export const PULAU_UBIN_STAMPS = [
  { name: 'Ubin village approach', x: 0, z: 135 },
  { name: 'Bumboat landing', x: 0, z: 193 },
  { name: 'Kampong provisions', x: -35, z: 130 },
  { name: 'Forest loop junction', x: -50, z: 0 },
  { name: 'Quarry shore', x: -175, z: -90 },
  { name: 'Quarry lookout trailhead', x: -180, z: -30 },
  { name: 'Northern forest lane', x: 60, z: -140 },
  { name: 'East woodland bend', x: 190, z: -20 },
  { name: 'Visitor cottage approach', x: 215, z: 45 },
  { name: 'Wetland boardwalk', x: 205, z: 100 },
  { name: 'Southern grove', x: 70, z: 145 },
];

export const BOTANIC_GARDENS_STAMPS = [
  { name: 'Tanglin Gate court', x: 30, z: 246 },
  { name: 'Swan Lake gazebo', x: -100, z: 238 },
  { name: 'Heritage Tembusu lawn', x: 0, z: 180 },
  { name: 'Bandstand hill', x: 6, z: 98 },
  { name: 'Ginger Garden waterfall', x: -152, z: 78 },
  { name: 'Orchid Plaza', x: 12, z: 16 },
  { name: 'Burkill Hall lawn', x: -134, z: -34 },
  { name: 'Palm Valley lawn', x: 10, z: -80 },
  { name: 'Rain Forest path', x: 140, z: 0 },
  { name: 'Symphony Stage', x: -12, z: -178 },
  { name: 'Nassim Gate', x: 150, z: -196 },
];

export const REGION_STAMPS = {
  'marina-bay': MARINA_STAMPS,
  'queenstown': QUEENSTOWN_STAMPS,
  'raffles-place': RAFFLES_STAMPS,
  'chinatown': CHINATOWN_STAMPS,
  'kampong-glam': KAMPONG_GLAM_STAMPS,
  'jurong-lake': JURONG_LAKE_STAMPS,
  'upper-thomson': UPPER_THOMSON_STAMPS,
  'punggol': PUNGGOL_STAMPS,
  'harbourfront': HARBOURFRONT_STAMPS,
  'sentosa': SENTOSA_STAMPS,
  'geylang': GEYLANG_STAMPS,
  'tuas': TUAS_STAMPS,
  'woodlands': WOODLANDS_STAMPS,
  'tampines': TAMPINES_STAMPS,
  'toa-payoh': TOA_PAYOH_STAMPS,
  'bukit-timah': BUKIT_TIMAH_STAMPS,
  'bishan': BISHAN_STAMPS,
  'orchard': ORCHARD_STAMPS,
  'changi': CHANGI_STAMPS,
  'yishun': YISHUN_STAMPS,
  'little-india': LITTLE_INDIA_STAMPS,
  'katong-joo-chiat': KATONG_JOO_CHIAT_STAMPS,
  'pulau-ubin': PULAU_UBIN_STAMPS,
  'botanic-gardens': BOTANIC_GARDENS_STAMPS,
};
