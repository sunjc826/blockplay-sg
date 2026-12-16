# Little India and Katong / Joo Chiat

These are the twenty-first and twenty-second playable districts, following
Yishun. Both are authored, compressed heritage neighbourhoods with researched
landmark selection and schematic geometry; Little India's layout was redrawn in
December 2026 from general knowledge of its streets. No new paid imagery, model, sound or
voice requests were made. Their empty `referenceFeatures` lists make no claim
of accepted photographic evidence. Neither has a reviewed learning catalog.

## Little India

Little India was rebuilt in December 2026 from a level plan; [LITTLE-INDIA.md](LITTLE-INDIA.md) describes it as it
stands and lists where the build departs from the drawing. Serangoon Road now bends through it on the slant, with
rows of shophouses and their five-foot ways down every street. Tekka Centre is where it was: the market with an open
central aisle and a public gallery at 4.8 m reached by two stairs. The painted villa inspired by the House of Tan
Teng Niah is on Kerbau Road; the temple is a walled court with a tiered, painted gate tower on Serangoon Road; Campbell
Lane is a walking street of flower stalls ending at a faceted Indian Heritage Centre-inspired building; and the
arcade, a mosque on Dunlop Street, a church by a green, a field at Farrer Park and Mustafa are new. Gateway ornament
is abstract, not a reproduction of specific religious figures.

Roads, walking streets, closed building rooms and sheltered five-foot ways have separate geometry and collision.
Thirteen stamps connect the stops. Twelve sectors distinguish the market, the roads, the villa, the lane, the temple,
the arcade, the field, the green and Mustafa. A market vendor sells the existing curry-puff item; a local guide points
out paths. This is medium-risk game territory with normal medium heat, four mixed patrol bots in its preset, tier 2
loot and nine tactical supplies. The shared battlefield roster remains authoritative. Routes lead to Kampong Glam,
from the east end of Sungei Road, and to Orchard Road, from its west end, with independently authored return arrivals.

## Katong / Joo Chiat

Katong / Joo Chiat was rebuilt in December 2026 from the `streets` plan, and
[KATONG-JOO-CHIAT.md](KATONG-JOO-CHIAT.md) describes it as it stands: Joo Chiat
Road running down to East Coast Road, Koon Seng Road's two pastel terraces behind
front gardens, back lanes behind every row, a food centre on Dunman Road and the
named places along East Coast Road. What this section said before the rebuild (a
Red House corner, a neighbourhood pavilion with a veranda, a raised residential
porch) no longer stands, except that the Red House is now on East Coast Road.

There is still no invented waterfront. Telok Kurau field provides the practice
range and vehicle departure space. Twenty-three stamps, twenty-six sectors, a
food vendor selling existing kaya toast and a local guide use the shared systems.
This is low-risk territory with normal low heat, three assault patrol bots in its
preset, tier 1 loot and seven tactical supplies. Its reversible routes lead to
Geylang, from the north end of Joo Chiat Road, and to Changi, from the east end
of East Coast Road.

## Shared integration and provenance

Both districts support walking, driving, FPS practice with eight targets,
car/helicopter spawns, seven capture sites, two NPCs, food and tactical supplies,
upper-floor loot, minimaps, deployment choices and connected-world travel. They
use existing combat, economy and equipment systems. Yishun retains its separate
fictional high-threat tuning.

All distances, street alignments, dimensions and playable access are compressed
and authored. Landmark names identify stylised counterparts. Selection and
architectural vocabulary were checked on 31 October 2026 against:

- [Singapore Tourism Board: Little India](https://www.visitsingapore.com/neighbourhood/featured-neighbourhood/little-india/),
  for the market, villa and temple landmarks.
- [NHB: Little India Heritage Trail](https://www.roots.gov.sg/nhb/little-india-heritage-trail),
  for the precinct's retail and heritage context.
- [URA: Little India Conservation Area](https://www.ura.gov.sg/conservation/find-a-building/conservation-portal/ltin/),
  for its street and market character.
- [SG101: Heritage shophouses in Katong](https://www.sg101.gov.sg/resources/archives/heritage-shophouses-in-katong/),
  for pastel facades, raised houses and covered five-foot ways.
- [STB: Koon Seng Road shophouses](https://www.visitsingapore.com/ja_jp/neighbourhood/featured-neighbourhood/katong-joo-chiat/shophouses-koon-seng-road/),
  for the conserved terrace streetscape.

## Verification

The shared district tests exercise car-width road, spawn, stamp, anchor and
checkpoint reachability; target sightlines; vehicle departure/exit clearance;
capture-site placement; measured cover; upper-floor walking support; supply
placement; geometry batching and disposal. Cover bands are measured from the
actual scene. In Little India, since its rebuild, Buffalo Road, Race Course Road, the field and the green are broken
cover and the other eight sectors dense; in Katong, since its rebuild, the terrace streets measure dense, the
food centre, the flats, the field, the bungalows and the church broken, and Karikal Mahal's lawn open.

Real-browser checks and render reviews are recorded locally under
`.cache/heritage-districts/` and `.cache/verticality-review/`. The browser smokes
use actual input for deployment, movement, firing, stamp collection and driving,
and inspect the 390 px mobile layout. They block paid service endpoints.
