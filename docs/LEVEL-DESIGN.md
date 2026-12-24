# Level design principles

What a district is held to when it is redrawn or rebuilt. These were written
down after the Marina Bay basin plan (December 2026), from what the owner asked
for and what the built stages taught. They are a bar to design against,
not a checklist that proves a level is good: only playing it does that.

How a proposal is drawn and reviewed is in [LEVEL-PLANS.md](LEVEL-PLANS.md) and
[LEVEL-REVIEW.md](LEVEL-REVIEW.md). How a district is added is in
[DISTRICTS.md](DISTRICTS.md).

## What makes it a place

1. **Shapes come from the city.** Water has a curved edge, a river comes in at a
   corner, streets bend. A rectangle of water with ring roads round it reads as
   a diagram. Walls added to a diagram do not fix it.
2. **Paths bend so that arrival is a reveal.** A lane that turns hides the quay
   until you step out onto it. A bridge that bows does not show its far end down
   one straight sightline.
3. **No empty quarters.** Every side of the map has a named place and a reason
   to go there.
4. **Buildings stand on street blocks.** Towers front a street or a quay and
   have lanes cut through them. They are not objects scattered on open ground.
5. **Landmarks earn their place.** A landmark stays where it is by default,
   because players and the rest of the level are oriented by it. That default
   gives way when moving or reworking one genuinely helps the level. A landmark
   with no use in play is a candidate: one that is only looked at, or that
   cannot be entered, climbed or fought round, or that fails as cover because
   shots pass through its gaps. The ArtScience Museum is the standing example:
   as built it is a statue on legs that can be shot through.

## What makes it play

6. **A landmark you can see, you can reach on foot.** If the only ways to it are
   a boat or a swim, most players never go.
7. **Every new route gets cover and a second way out.** A stair, a terrace or a
   promenade that can only be left the way it was entered is a trap. Furniture
   keeps to a band so a lane stays clear behind it.
8. **One edge, one truth.** The wall, the rail, the water, the boat limit and
   the ground bots walk on all read the same shape. Nothing lets a player walk
   where it looks as if they cannot, or stops them where it looks open.
9. **What depended on the old shape moves with it.** Spawns, practice targets,
   boat berths, jetties and bot routes are part of the change, not a follow-up.

## How it gets built

10. **Draw first, build after a verdict.** A proposal goes sketch, ground plan,
    massing, walk, corner, and each level is cheap to reject before the next is
    drawn. The sketch and the ground plan are the exception: they are drawn and
    posted together (principle 34).
11. **Build in stages that each play.** Every stage ships as a working level.
12. **Where the build cannot follow the drawing, say so.** Each stage records
    its departures and the reason for each, in the district's own document.
13. **The game reads built data, never the plan.** A plan stays a proposal even
    after it is agreed.

## What makes a landmark

Added after the Esplanade and the conservatories were rebuilt (December 2026).
Before that, all four shells were the same half-dome with different trim.

14. **No two landmarks share a silhouette.** The test is the outline alone: in
    plain black against the sky, each one can be named.
15. **Each landmark has its own visual language, taken from one or two traits of
    the real building.** The Esplanade is opaque, pointed and spiky. The
    conservatories are clear glass that leans, with white arches outside it.
    Shape, material and detail all differ. A detail kit shared between landmarks
    is what makes them blur.
16. **A landmark gets an interior when its real character depends on one.** A
    glasshouse with opaque glass is not a glasshouse, so it needs a real inside,
    modelled, not painted on. A theatre shell does not. Seeing in comes before
    walking in: it fixes the look without changing how the level plays, and
    walking in is its own decision.
17. **Size follows the landmark's place in the level, and pairs keep their real
    proportions.** The building at the head of a space is the biggest thing
    there. Absolute sizes get compressed; who is bigger than whom does not.
18. **Draw on the real ground, levels included.** A landmark's drawing carries
    the heights of the ground it stands on and what is around the lot. The
    Esplanade was drawn against the boulevard without its 2.4 m concourse in
    mind, and the built shells had to shrink to leave room for a stair.

19. **A landmark is finished at least as well as the ordinary buildings around
    it.** If plain blocks have rooms behind their windows, a landmark with blank
    glass looks unfinished however good its shape. The Shoppes had the right
    outline and still read as a bunch of solid blocks until its glass became
    shop windows with faces round them.

## How a proposal is shown

Added after the arcade and tower plan was posted (December 2026). The owner
opened its thread and found text beside a map of the whole district that showed
nothing of the proposal, and had to go to the massing to work out what was
being asked.

20. **The drawing carries the proposal; the thread only asks the question.** The
    owner should understand what is proposed from the first picture, before
    reading a word. If the thread has to explain where to look or what to
    click, the drawing has failed.
21. **A thread and its drawing travel together.** Opening a thread shows the
    plan and the level it is about. Nobody is told to pick a plan from a list.
22. **Frame the change.** A proposal for one corner is shown at the size of that
    corner, with enough around it to place it. At district scale a small change
    is a few grey boxes among many.
23. **New, kept and going are told apart at a glance.** What is proposed has its
    own colour and its name on it. The setting is quieter. What would be
    removed is marked, not left for the reader to notice is missing.
24. **Every place the words lean on is on the drawing, with its name.** If the
    summary says "between the Esplanade and the Flyer", both are drawn and
    labelled. A landmark the level does not draw by itself is added by hand.
25. **Each level answers its own question without the others.** The sketch and
    the ground plan have to make sense alone. Needing the massing to follow the
    sketch means the sketch is not finished.
26. **One proposal, one review session.** A new proposal gets its own session,
    so its threads are not read among those of an earlier one.
27. **Look at it the way the owner will before posting.** Open the thread's
    link fresh and judge the first screen. The drawings being correct in their
    own views is not the same as the page making sense on arrival.

How this is done in a plan file (`change`, `overview`) is in
[LEVEL-PLANS.md](LEVEL-PLANS.md), "Smaller plans".

## What the December rebuild added

Added on 2026-12-13, after the Shoppes, the mall, the gardens and the west bank's grass. The owner confirmed each.

28. **Grass stays in built-up places.** Singapore keeps a verge under its street
    trees and a lawn in front of its blocks. A rebuild that paves from wall to
    wall is wrong even when the streets and buildings are right. The west bank
    went from mostly grass to almost none before this was caught.
29. **New planting uses the species kits.** Greenery is one of the island's
    species from `plant-models` and `palm-models`, as in the Botanic Gardens.
    The box-and-blob trees are legacy and are not copied into new work.
30. **A place has the things you expect to find in it.** A garden is thick with
    plants, a shopping street has shops, signs and tables, a quay has bollards
    and benches. If the props a visitor would expect are missing, the place does
    not read as itself, however good its layout.
31. **Paths trade off against each other.** Where two ways lead to the same
    place, each costs something the other does not. The short way is the open
    one: the Helix Bridge has a little cover and no more, and the boardwalk
    across the garden lake has none, while the walk round the shore is longer
    and sheltered.
32. **Pick the views a proposal needs by what it changes.** There is no fixed
    set. Grass was judged from the ground plan alone; the Shoppes' faces needed
    eye level and the piece standing in the level; a change of look that also
    moves things may need both.

## Small team fights

Added on 2026-12-14. The owner said most of the small team fight maps are
uninspired and look the same: a rectangle with walls the height of a person.
Every arena in `district-team-arenas.ts` is built from the same slab of cover,
head height, in three colours.

33. **A small team fight is a piece of the place, not a rectangle with walls on
    it.** It is fought through things that district has and no other does: a
    market hall, a void deck, a cutting, a quay. Its cover is those buildings
    and their furniture, at more than one height, and its edge follows them. An
    existing arena is not a reason to leave a district's ground as it is; when
    the ground is redrawn, the fight is redrawn with it.

Added on 2026-12-15. The owner asked for it, so that a review takes one
sitting and not two.

34. **The sketch and the ground plan are drawn and posted in one shot.** A new
    proposal arrives with both, each with its own thread, so the owner can
    judge the set of places and the streets under them at the same visit. Each
    still answers its own question alone (principle 25), and a no to the sketch
    still throws the ground plan away with it. Massing, walk and corner wait
    for a verdict as before.

## For later: sizing the world and its props together

The owner tried the live props at Toa Payoh's Lorong 8 market on 2026-12-24, missed all but the water drum at first, and
found them too small. They are life-size, so the fault may be in the world round them. Put off, not refused. When it is
picked up, decide which side gives way: where the props are right, it is the buildings and furniture that need changing.

What was measured then:

| Thing | In the game | In life |
| --- | --- | --- |
| The player | 1.83 m tall, sees from 1.75 m | A man here is about 1.7 m, eyes about 1.6 m (from memory, not looked up) |
| Kitchen gas cylinder | 58 cm by 33 cm | The same |
| Water drum | 95 cm by 59 cm | The same |
| Crates in the market lane | Cubes of 1.2 m | Much smaller |
| Market counters | 7.6 m long, 2.2 m deep, 1 m high | Shallower |
| Food stalls | Blocks of 15 m by 4.4 m, three to a side | A stall is a few metres wide |

Only that one market was measured. The camera also shows a wide view (65 degrees up and down), which makes near things look
smaller. Wide ways through are there for the fighting, so furniture can shrink without them. Changing the player's height
would touch aim, cover and what can be seen over on every map.

The idea on the table, not chosen: props a third larger, and tall commercial gas cylinders behind the food stalls. Photographs
first, then a before-and-after picture from the same spot.

## Where Marina Bay stands against these

Written honestly, so the list above is not read as a claim.

- Principles 2, 6 and 7 have been judged from renders and tests. Nobody has yet
  played the rebuilt bay to check them.
- Principle 7 was applied unevenly. The Merlion terrace and the promenade have
  cover; the deck of the Helix Bridge has only its two pod benches.
- Principle 1 is partly met at the north end of the bay, which is still mostly
  straight (`docs/MARINA-COMBAT.md`, "Bowed bridge").
- Principle 5 has not been applied yet. Every landmark was kept where it was,
  including the ArtScience Museum.
- Principles 14 to 17 were applied to the Esplanade and the conservatories, and
  judged from renders only. That was a pass on looks. All four are still solid
  shapes nobody enters, and the roofed lane between the Esplanade shells is the
  only new thing a player can use, so principle 5 is still open for them too.
- Principle 18 was learned the hard way and has not been applied to a drawing yet.
- Principle 19 was applied to the Shoppes and the owner agreed the result. The
  other landmarks have not been checked against it.
- Principles 20 to 25 were applied to the arcade and tower plan after the owner
  objected to how it was first posted. The basin plan and the two earlier small
  plans (the Esplanade, the conservatories) are still shown the old way.
- Principle 27 was checked at desktop size only, not on a phone-sized page.
- Principle 29 is met for every standing tree in Marina Bay: the last two legacy rows, the rain trees east of the
  hotel and the shade trees on the south road, were replanted from the kit on 2026-12-14, with the south road's
  kerb planters. The blob shrubs followed the same day: the garden wall beds, the roof troughs, the SkyPark's
  planters, the planting on all five Supertree trunks and the trees inside the Flower Dome. What is still the old
  kind: the tree that falls across the garden road (`stageTree`, one prop shared by nine districts).
- Principle 28 was applied to the west bank and the mall. The east side's lawns were never paved.
- Principle 33 has not been applied anywhere. The Queenstown sketch is the first plan to draw a fight from its
  place, and it is a sketch.
