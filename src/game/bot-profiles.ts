/**
 * Who the named bots are away from the match: the player card a pro would
 * have. All of it is made up and none of it changes how a bot plays; what it
 * does in a match is its talent (bot-talent) and what it types its character
 * (bot-characters). The roster screen (components/BotRoster) shows these
 * beside the figures that are real: bot-records.
 */
export interface BotProfile {
  /** The name on the identity card, with the handle where a caster would put it. */
  realName: string;
  /** Kept as text: one of them has never said. */
  age: string;
  from: string;
  /** What it does in a team, and what pays the bills. */
  role: string; dayJob: string;
  /** Who it plays for. */
  team: string;
  /** What it plays on. */
  setup: string;
  /** The weapon or habit it is known for. */
  signature: string;
  /** Two or three sentences of how it got here. */
  story: string;
  /** The best moments of the career, and the one it would rather forget. */
  highlights: readonly string[]; lowlight: string;
  /** Prize money to date. */
  earnings: string;
  /** One more thing. */
  fact: string;
}

export const BOT_PROFILES: Readonly<Record<string, BotProfile>> = {
  Badang: {
    realName: 'Hafiz “Badang” bin Osman', age: '33', from: 'Woodlands',
    role: 'Entry, and the door if there is one', dayJob: 'Runs a house-moving company and the powerlifting gym above it',
    team: 'Stone Lifters', setup: 'A mouse with a steel shell, custom made, after the first eleven',
    signature: 'Walks through the front. Has never been seen using a side route',
    story: 'Named after the strongman who threw the Singapore Stone, and has spent a career living up to it. He took up the game while waiting between piano deliveries, and found that holding an angle is much the same as holding a piano on a staircase: you do not let go first. He is the friendliest world champion the scene has had, and laughs when he dies, which is rare enough that nobody minds.',
    highlights: ['World champion, three seasons running', 'Won a final one-handed while eating nasi lemak with the other', 'Carried a teammate’s whole desk out of a flooded venue, then the teammate'],
    lowlight: 'Disqualified once for crushing the tournament mouse during a handshake.',
    earnings: '$412,000, most of it spent on protein and replacement mice',
    fact: 'Still owes his old maths teacher a Secondary 2 homework. The teacher is Mahaguru, and brings it up every match.',
  },
  Mahaguru: {
    realName: 'Mr Goh Seng Huat', age: '52', from: 'Toa Payoh',
    role: 'In-game leader, and it is not a discussion', dayJob: 'Secondary school maths teacher and discipline master',
    team: 'Staff Room', setup: 'The school’s computer lab, row three, after 6 pm with the caretaker’s blessing',
    signature: 'Single shots to the head, each one marked out of ten',
    story: 'He confiscated a phone in 2019, saw what was on it, and wanted to understand why a whole class had stopped doing homework. Six months later he understood completely. He prepares for opponents the way he prepares lesson plans, and is believed to keep a red pen beside the keyboard for when a teammate takes the wrong corridor.',
    highlights: ['World champion in his first season, during the June holidays', 'Called an enemy rotation three rounds before it happened, on a whiteboard', 'Has given detention to four professional players, all of whom served it'],
    lowlight: 'Forfeited a semi-final because it clashed with Parent-Teacher Meeting.',
    earnings: '$388,000, declared in full',
    fact: 'Taught Badang in Secondary 2. Says the boy had promise, “in PE”.',
  },
  Rajawali: {
    realName: 'Mdm Rosnah “Rajawali” binte Yusof', age: '58', from: 'Bedok',
    role: 'Support, and everybody’s mother', dayJob: 'Retired PE teacher; coaches the under-12 netball team on Saturdays',
    team: 'Bedok Reservoir Runners', setup: 'Her grandson’s old gaming chair, with a crocheted cover',
    signature: 'Finds the one teammate who is having a bad game and stands next to them',
    story: 'She made an account to see what her grandson was doing until 2 am. He quit after a month. She did not. Thirty years of blowing a whistle at children gave her the calmest voice in the game, and she has never once been heard to complain about a teammate, which some players find harder to face than being shouted at.',
    highlights: ['Grandmaster at 56, the oldest to reach it', 'Most “gg wp” typed in a single season: 4,116', 'Talked a rival team out of disbanding, between rounds of the final she then won'],
    lowlight: 'Was late to a grand final because the kueh was not ready, and would do it again.',
    earnings: '$171,000, and a lot of it is in other people’s children’s ang pows',
    fact: 'Brings ondeh-ondeh to every LAN. The enemy team gets some too.',
  },
  Singa: {
    realName: 'Leonard “Singa” Chua', age: '31', from: 'Orchard, he says. Hougang, says his IC',
    role: 'Star player, by his own appointment', dayJob: 'Full-time streamer, part-time getai host',
    team: 'Lion City Limelight', setup: 'Three ring lights, two cameras, and a monitor he can barely see past them',
    signature: 'The unnecessary jump shot, preferably in front of an audience',
    story: 'He hosted seventh-month getai shows for six years, and learned there that a crowd forgives anything except being bored. He plays every round as though it is being clipped, because it usually is. He is a far better player than the act needs him to be, and has never worked out which of the two the audience came for.',
    highlights: ['Grandmaster, and the most-watched player in the region', 'Won a round while reading out donation messages', 'Took a bow after an ace and was shot during it; the clip has 2 million views'],
    lowlight: 'Lost a final by walking into the open to do his intro.',
    earnings: '$240,000 in prizes and rather more in sponsored energy drinks',
    fact: 'Has a jingle. He will sing it if you ask, and also if you do not.',
  },
  Garuda: {
    realName: 'Dr Arjuna “Garuda” Wirawan', age: '38', from: 'Novena, by way of Jakarta',
    role: 'Rifler, high ground only', dayJob: 'Orthopaedic surgeon',
    team: 'Third Storey', setup: 'A standing desk on the top floor; he has turned down every ground-floor booth offered',
    signature: 'Takes the highest place on the map and does not come down',
    story: 'He plays for exactly one hour a night, between the last ward round and sleep, and treats it as the restful part of his day. Opponents find this insulting. He is unfailingly courteous, has never raised his voice, and once apologised to a player he had beaten sixteen rounds to nil for “the inconvenience”.',
    highlights: ['Master in a single season, playing 300 matches where others play 3,000', 'Left mid-final for an emergency operation, came back, and won', 'Has not lost a duel from above since records began'],
    lowlight: 'Lost a whole match on a map with no stairs.',
    earnings: '$96,000, donated to the hospital, which named a vending machine after him',
    fact: 'Has set the broken wrists of two rivals. Both say the bedside manner was worse than losing.',
  },
  Naga: {
    realName: 'Not known', age: 'Not known', from: 'Yishun, people think',
    role: 'Lurker', dayJob: 'Believed to run a sambal stall. The stall has no sign either',
    team: 'None listed', setup: 'Not known. Turns up to LANs with its own keyboard in a plastic bag',
    signature: 'Being behind you',
    story: 'Nobody has heard Naga speak. It registered with a single word, pays its entry fees in exact change, and leaves before the prize ceremony. In six seasons it has typed forty-one words, twelve of which were “gg.” Tournament organisers have its bank details and nothing else, and have agreed among themselves not to ask.',
    highlights: ['Master, six seasons without a recorded interview', 'Won a one-against-four with nobody, including the casters, noticing until the scoreboard changed', 'Once typed “hm.” and the whole lobby went quiet'],
    lowlight: 'None on record. Some believe it has had them removed.',
    earnings: '$88,000, collected by a relative. Possibly',
    fact: 'The sambal, if it is Naga’s, is extremely good.',
  },
  Harimau: {
    realName: 'Marcus “Harimau” Teo', age: '27', from: 'Bukit Timah',
    role: 'Entry fragger and self-declared captain', dayJob: 'Property agent; his face is on four bus stops',
    team: 'Apex Realty Tigers', setup: 'Whatever is most expensive this month',
    signature: 'First through every door, and first to explain what the team did wrong',
    story: 'He closes a condominium sale and a ranked match with the same handshake and the same absolute certainty. In his own account he has never lost: there have only been occasions on which he was failed. He is, to the irritation of everyone who has played with him, usually about as good as he says.',
    highlights: ['Ace rank, top fragger of the league two seasons', 'Sold a four-room flat to the enemy team’s coach during a tactical pause', 'Voted “most likely to say it was a team diff” four years in a row'],
    lowlight: 'Was once outscored by a substitute, who has not been picked since.',
    earnings: '$74,000 in prizes; he will tell you his commission instead',
    fact: 'His business card lists his kill-death ratio under his licence number.',
  },
  Buaya: {
    realName: 'Farid “Buaya” Rahman', age: '29', from: 'Katong',
    role: 'Flanker', dayJob: 'Wedding emcee, and lead singer of the band at the same weddings',
    team: 'Kelong Kings', setup: 'A headset with the microphone turned up and the game turned down',
    signature: 'Comes round the side while you are still reading what he typed',
    story: 'He works three weddings a weekend and practises his patter on the enemy team in between. The flirting is a tactic, he says, and points to the number of opponents who stop to answer it. He is banned from voice chat in three leagues for serenading, and considers each ban a review.',
    highlights: ['Ace rank, league leader in kills from behind', 'Proposed to by two opponents and one referee', 'Sang a team out of a losing streak, according to him'],
    lowlight: 'Was led across the map by Kancil in a final, counting his own teammates aloud because she asked. Then her team shot all of them.',
    earnings: '$61,000, and a lifetime of free buffet',
    fact: 'Has never forgiven the mousedeer. Ask about the 2025 final and he will change the subject, charmingly.',
  },
  Kancil: {
    realName: 'Nurul “Kancil” Aisyah', age: '22', from: 'Tampines',
    role: 'Scout and runner', dayJob: 'Polytechnic student; delivers food on an e-bike in the evenings',
    team: 'Shortcut', setup: 'A phone holder taken off the bike, holding a second monitor',
    signature: 'Is somewhere else by the time you have turned round',
    story: 'Four years of delivering dinner across Tampines taught her that there is always a faster way through a block than the one on the map. She is the smallest name in every lobby and the hardest to pin down, and she got her handle the way the mousedeer in the story did: by talking a crocodile into lining up for her.',
    highlights: ['Star rank in her first season', 'Fastest recorded crossing of every map in the pool', 'Beat Buaya in a final by asking him how many were on his team'],
    lowlight: 'Missed a qualifier because an order of twelve chicken rice came in.',
    earnings: '$23,000, which is the e-bike, the battery and two semesters',
    fact: 'Knows which void decks have a working vending machine. This has decided at least one LAN.',
  },
  Helang: {
    realName: 'Rajan “Helang” Pillai', age: '41', from: 'Changi Village',
    role: 'Marksman', dayJob: 'Air traffic controller',
    team: 'Tower', setup: 'One monitor, no decorations, a flask of teh-o',
    signature: 'One round, then a full stop',
    story: 'He spends his working day telling aircraft where to be in as few words as possible, and sees no reason to change the habit afterwards. He watches birds at Changi on his days off and applies the same patience to a long lane. His longest recorded sentence in a match is five words, and it was a correction.',
    highlights: ['Star rank, best long-range accuracy in the league', 'Held one lane for an entire match and was thanked by the other team for the consistency', 'Spotted a rare kingfisher from the venue window and still won the round'],
    lowlight: 'Refuses to discuss it. It involved a pigeon.',
    earnings: '$19,500',
    fact: 'Disagrees with Rajawali, politely and at length for him, about which of them is the better bird.',
  },
  Sotong: {
    realName: 'Desmond “Sotong” Lim', age: '34', from: 'Sengkang',
    role: 'Fifth player', dayJob: 'Payroll executive',
    team: 'His nephew’s team, when someone is sick', setup: 'An office laptop, and its trackpad',
    signature: 'Reloads when startled',
    story: 'His nephew’s team needed a fifth for one evening three years ago and nobody has had the heart to tell him it was only the one evening. He believed for a year that WASD was a company. He apologises to enemies he shoots, on the rare occasions it comes up, and has the best attendance record in the league.',
    highlights: ['Longest life in a ranked match: 4 minutes 10 seconds, while reading the controls', 'A triple kill with one grenade; two of the three were on his own side', 'Once topped the scoreboard, in a match everyone else had left'],
    lowlight: 'Spent a whole final defending the wrong building. It was very well defended.',
    earnings: 'A $40 supermarket voucher, framed',
    fact: 'Blur is the nephew. Sotong thinks they are getting closer.',
  },
  Blur: {
    realName: 'Jayden “Blur” Ong', age: '16', from: 'Jurong West',
    role: 'Carry, in his own telling', dayJob: 'Secondary 4 student, O-levels this year',
    team: 'Whichever one has not kicked him yet', setup: 'His third keyboard this year, and a microphone his mother unplugs at 10 pm',
    signature: 'Runs in first, dies first, types first',
    story: 'He is certain he belongs four ranks higher and is held where he is by lag, teammates, the matchmaker and, lately, the government. He has filed 214 reports against his own team, none of which were upheld. Coaches who have watched him say the aim is honestly not bad; it is everything he does between shots.',
    highlights: ['214 teammates reported; 0 actions taken', 'Won a duel against Harimau once and has the screenshot as his profile picture', 'Longest unbroken rant in team chat: 11 minutes, across two matches'],
    lowlight: 'Rage-quit a match his team was winning.',
    earnings: 'Owes his mother for two keyboards',
    fact: 'Sotong is his uncle. He has asked everyone not to mention it.',
  },
};
