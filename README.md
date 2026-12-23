# blockplaySG — Singapore, playable.

> What if the places we pass every day became worlds we could play in?

Explore familiar Singapore neighborhoods as stylized 3D game worlds, created using **Google Maps Street View imagery as visual references** and **GPT-6 Astra to help build and refine the worlds and game code**.

**[Play the demo](https://blockplaysg.fun/)**

[![Blockplay SG: panoramic in-game view of Marina Bay, its waterfront, three landmark towers and lotus-shaped museum](docs/images/blockplay-sg-marina.png)](https://blockplaysg.fun/)

[How we built it: engineering and visual understanding](docs/BUILD-STORY.md) · [Reference-to-game comparisons](docs/visual-understanding.md)

## What you can play

- Walk or drive around **twenty-four districts** — Marina Bay, Raffles Place, Queenstown, Chinatown, Kampong Glam, Jurong Lake, Changi, Upper Thomson, Punggol, HarbourFront, Sentosa, Geylang, Tuas, Woodlands, Tampines, Toa Payoh, Bukit Timah, Bishan, Orchard Road, Yishun, Little India, Katong/Joo Chiat, Pulau Ubin and the Botanic Gardens — collecting stamps.
- Explore the connected districts in **Open world**, finding equipment and facing bots.
- Play each district's **FPS range** in Classic, Continuous or 90-second drills, with a shared armory, vehicles and a free equipment resupply box.
- Play **Solo arena** against configurable bots.
- The Cloudflare build supports **public multiplayer rooms**, with a global room browser, optional passwords and four-player arena matches. See [setup and test scope](docs/PUBLIC-ROOMS.md); this revision needs deployment to enable it on the public site.
- Play on a **phone or tablet**: every 3D mode draws its controls over the scene: a move stick with drag-to-look in the FPS modes, twin sticks in walk/drive.
- **Install it** to your home screen or desktop and keep playing offline.

The public demo runs on Cloudflare Workers and redeploys from `main` on every push. The local LAN server is separate from the public-room backend; the AI companions answer only while the deployment carries a private key, and return a clear unavailable response without one. All of it is supported in the local project with additional setup.

The worlds are authored, compressed interpretations—not surveyed maps or navigation tools. The original nineteen districts have a September 2026 correction pass. Yishun, Little India, Katong/Joo Chiat, Pulau Ubin and the Botanic Gardens are later schematic additions with researched landmark selection. Yishun has a deliberately exaggerated, fictional high-threat combat preset. Reviewed photographs support specific landmark and streetscape features; roads and distances remain compressed. See [district review and limits](docs/ALL-DISTRICTS-REVIEW.md).

## How we build locations

Our workflow starts with a place and its Google Maps Street View imagery. We select and cache reference views, retain their attribution and capture metadata, and review which details are clearly visible. Astra helps translate those references into Three.js scene code: landmark shapes, building facades, materials, roads and streetscape details.

We connect each scene to reusable walking and driving controls, collision rules, collectible objectives and minimaps. Comparing rendered views with the references, running automated checks and playtesting lets us refine both resemblance and playability. Marina Bay’s hotel atrium also uses [reviewed architectural photographs](docs/evidence/2026-11-02-mbs-atrium.md) for its interior form. See the [build story](docs/BUILD-STORY.md) and [three reference-to-game comparisons](docs/visual-understanding.md).

The same agentic workflow could support many more neighbourhoods and cities. Reference review, layout decisions, scene implementation and validation are already part of the Astra-assisted development process: region agents build and refine worlds in parallel, while shared browser capture and visual QA are coordinated in sequence. New locations can follow this process and reuse the existing gameplay systems, with human direction and review. The September 2026 pass extends reviewed reference details and sector checks across the original nineteen districts. Reliable generation for arbitrary places has not yet been validated.

## Run locally

Requires **Node 22.12+** and **pnpm 11.22.0**.

```sh
pnpm install
pnpm dev
```

Open the URL printed in the terminal. No API key is needed for solo gameplay. Dependencies use a two-week minimum release age.

```sh
pnpm test
pnpm build
```

Built with React, TypeScript, Vite and Three.js.

## Documentation

- [Project guide](docs/PROJECT-GUIDE.md) — controls, optional services, testing and deployment.
- [Installable app](docs/PWA.md) — home-screen install, what is cached and offline play.
- [Accounts](docs/ACCOUNTS.md) — optional sign-in that carries a save to another device; signed out, everything stays in the browser.
- [Cloudflare deployment](docs/CLOUDFLARE.md) — game hosting, companion API, secrets and GitHub builds.
- [Usage counts](docs/CLOUDFLARE.md#usage-counts) — the anonymous play and visit-length totals the public site keeps, and how to read them.
- [Adventure companions](docs/ADVENTURE.md) — objective changes, educational guides and voice.
- [Pulau Ubin and its ferry crossing](docs/PULAU-UBIN.md) — the island as rebuilt: the jetty and its village, the kampong, two quarries under Puaka Hill, Ketam's trails and Chek Jawa's boardwalks, the arenas, and travel from Changi.
- [Botanic Gardens](docs/BOTANIC-GARDENS.md) — graded hills, Palm Valley and two lakes, with garden rooms, houses to go into and a canopy walk through the rain forest.
- [Little India and Katong/Joo Chiat](docs/HERITAGE-DISTRICTS.md) — the later heritage districts and their schematic scope.
- [Little India, as rebuilt](docs/LITTLE-INDIA.md) — Serangoon Road on the slant, its rows and lanes, the four arenas, and where the build departs from the plan.
- [Kampong Glam, as rebuilt](docs/KAMPONG-GLAM.md) — the mosque and Bussorah Street kept, the streets and lanes drawn round them, the arenas, and where the build departs from the plan.
- [Geylang, as rebuilt](docs/GEYLANG.md) — Geylang Road and its lorongs from the river to Geylang Serai, the arenas, and where the build departs from the plan.
- [Katong / Joo Chiat, as rebuilt](docs/KATONG-JOO-CHIAT.md) — Joo Chiat Road down to East Coast Road, Koon Seng Road's pastel rows, the back lanes, the arenas, and where the build departs from the plan.
- [Bishan, as rebuilt](docs/BISHAN.md) — the river let out of its canal into a bending valley you walk down into and wade, the park's pavilion, the precinct and the station kept, Junction 8 with ways through it, the interchange, the library, the stadium, Kong Meng San, pitched-roof flats round courts, the arenas, and where the build departs from the plan.
- [Jurong Lake, as rebuilt](docs/JURONG-LAKE.md) — the town turned the right way up, with the MRT along the north: the lake with the Chinese Garden and the Japanese Garden on two islands, four bridges to them and a promenade all the way round, Lakeside Garden and the Science Centre on its shores, Westgate and Jem either side of Jurong East station's plaza, the arenas, and where the build departs from the plan.
- [Bukit Timah, as rebuilt](docs/BUKIT-TIMAH.md) — Bukit Timah Hill as ground that rises to its summit, with Summit Road, the forest paths and Hindhede Quarry's lake, the Rail Corridor on its bank and over the truss to the old station, Beauty World's mall, food centre and shophouses at the junction, the arenas, and where the build departs from the plan.
- [Upper Thomson, as rebuilt](docs/UPPER-THOMSON.md) — Upper Thomson Road down the middle with the eating strip's shophouses, Thomson Plaza and Shunfu Mart along it, landed houses and flats either side, and the forest to the west with Windsor Nature Park's trails and Lower Peirce Reservoir's boardwalk, the arenas, and where the build departs from the plan.
- [Changi, as rebuilt](docs/CHANGI.md) — the map turned the right way up: the airport round Jewel with its three terminal halls, the departure viaduct, the Skytrain, the tower and the apron behind its fence, and Changi Village on its point with the hawker centre, the ferry jetty for Pulau Ubin, the creek, the Coastal Boardwalk and Changi Beach, the arenas, and where the build departs from the plan.
- [Tuas, as rebuilt](docs/TUAS.md) — the checkpoint and the Second Link, the marina and the seawall road, Tuas Link at the end of its viaduct, the tank farm and the process plant, the workshops, the container port and the shipyard with a ship in its dry dock
- [Sentosa, as rebuilt](docs/SENTOSA.md) — the boardwalk ashore between Resorts World's plaza and hotels, Imbiah's wooded hill with the cable car, the luge and a lookout, Fort Siloso on its own hill with a tunnel under the battery and the Skywalk through the treetops, three curved beaches with Palawan's bridge to its islet, the Sentosa Express down to the beach, the cove, the arenas, and where the build departs from the plan.
- [HarbourFront, as rebuilt](docs/HARBOURFRONT.md) — one harbour shore from Keppel Bay's marina past the cruise centre and VivoCity's promenade to Keppel wharf, the Sentosa Boardwalk over open water, the cable car through Tower Two, Telok Blangah Road under the West Coast Highway's viaduct, Mount Faber's shoulder, Seah Im and the flats, the arenas, and where the build departs from the plan.
- [Woodlands, as rebuilt](docs/WOODLANDS.md) — the Causeway and Woodlands Checkpoint in the north-west with the railway on the Causeway's shoulder, one long waterfront with the jetty in the middle and Admiralty Park at a creek's mouth, the MRT's viaduct across the middle, Causeway Point and the Civic Centre round Woodlands station's plaza, the arenas, and where the build departs from the plan.
- [Punggol, as rebuilt](docs/PUNGGOL.md) — the town turned the right way up, with the strait along the north: My Waterway bending through the middle with seven crossings, Waterway Point and the town square on its south bank, the LRT on its viaduct, precincts with roof gardens, Old Punggol Road, the jetty at Punggol Point, the arenas, and where the build departs from the plan.
- [Toa Payoh, as rebuilt](docs/TOA-PAYOH.md) — the dragon court and the Town Park kept, Toa Payoh Central with the Hub over its interchange, the Lorong 8 market, Shuang Lin Monastery, the stadium, flats round courts, the arenas, and where the build departs from the plan.
- [Tampines, as rebuilt](docs/TAMPINES.md) — the Round Market, the Hub, the town centre's three malls, flats round courts, the park and the quarry lake, the arenas, and where the build departs from the plan.
- [Districts](docs/DISTRICTS.md) — what each world is, how they differ in provenance, and how to add one.
- [Public multiplayer rooms](docs/PUBLIC-ROOMS.md) — global listings, passwords, online relay and test deployment.
- [Open world](docs/WORLD-ZONES.md), [LAN arena](docs/LAN-ARENA.md) and [Armory](docs/ARMORY.md) — mode-specific details.
- [Video game tropes](docs/TROPES.md) — a list of ideas to pick from, sorted by theme, with what the game already has and what to leave out. Nothing in it is built.
- [Agent workspace notes](.agents/README.md) — planning, handoff, experiments and continuing development.
