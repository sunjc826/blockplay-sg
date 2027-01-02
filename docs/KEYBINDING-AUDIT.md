# PC keybinding audit — 29 October 2026

## Recommendation

Use an Apex-inspired common-action layout, with this game's dedicated prone
and vehicle controls. Prioritize G for grenades, one contextual interaction key,
mouse-wheel weapon cycling and a useful Tab action. Keep an optional keyboard
ADS toggle for trackpad users. A familiar foundation should reduce the amount
of permanent HUD instruction needed.

## Accepted scheme — implemented

- Hold **Ctrl** to crouch; tap **C** to toggle crouch on foot. **Z** toggles prone.
- A fresh **Shift** press with forward held stands a **C** crouch or a prone body
  up into the run. Held **Ctrl** stays down. On touch the thumb entering the sprint
  zone above the stick does the same; gamepad crouch is unchanged.
- While mounted, **C** changes camera, **Ctrl** descends helicopters, and Space climbs.
- **N** switches night vision / thermal, and **J** retains thermal palette cycling.
- **L** switches a fitted weapon light; **B** switches a fitted laser. Combined
  housings have independent light/laser states, with laser accuracy benefits
  following the laser state. The touch device button still switches fitted
  emitters together.
- **K** remains Inspect. **F** is unassigned; fullscreen uses the menu button or
  the browser's native shortcut. This reserves nearby keys for frequent actions.
- **E** uses focused loot first, then a nearby NPC, then vehicle boarding; when
  mounted it exits. **T** remains explicit checkpoint travel. Moving NPC use to
  E frees N for vision. A blocked loot pickup does not fall through to a vendor.

Since implemented (checked against `fps-engine.ts`, 17 November 2026): tap **G**
readies the selected throwable and hold **G** opens its wheel; tap **F** uses the
selected recovery item and hold **F** opens the combined recovery wheel; hold
**Tab** shows arena scores; the mouse wheel cycles carried weapons when it is not
zooming a scope, paging the callout wheel or zooming the deployment map.
Rebinding remains a proposal; MMB, once proposed for callouts, is now the grenade
quick throw. The table retains the
pre-change bindings as an audit baseline.

## Current bindings and proposed defaults

Current behavior comes from `fps-engine.ts`, `utility-belt.ts` and
`armory-slots.ts`, rather than the older control summaries.

| Action | Before this change | Decision / proposal | Assessment |
| --- | --- | --- | --- |
| Move, sprint, jump | WASD, hold Shift, Space | Keep | Familiar foundation. |
| Fire / aim | LMB / hold RMB; Q toggles aim | Keep RMB; expose toggle ADS as a separate bind/behavior | Q remains an accessibility-friendly legacy shortcut, rather than implying it is universal. |
| Reload | R | Keep | Familiar. |
| Crouch | Hold C; Ctrl only descends helicopters | C toggle, Ctrl hold on foot | Ctrl currently looks bound but does not crouch infantry. Both behaviors should be explicit. |
| Prone / support mount | Z toggles prone; support deploys automatically | Keep Z | Fits this game's support weapons; Apex has no prone action to copy. |
| Draw weapons | 1 main; 2 extra main if carried; pistol is last (2 or 3) | Keep the displayed 1–3 order; add scroll cycling | Document the shifting pistol slot clearly. Do not label 2 as a permanently fixed sidearm key. |
| Grenades | Tap 9 to ready; hold 9 to choose; LMB cooks/releases, RMB lobs | Tap G to ready, hold G to choose; keep cook/lob behavior | Highest-priority remap: G currently repeats any selected utility, including food or a dressing. Keep 9 as an optional legacy alias. |
| Quick throw | None | MMB throws the selected grenade in one press | Implemented 2026-12-29 at the owner's request. |
| Healing | 4 food (hold for food picker), 5 dressing, 6 first aid | 4 selected healing item; hold 4 for a combined healing picker | Keep 5/6 as optional direct shortcuts. This requires extending the picker beyond food. |
| Armor / ammo supplies | 7 / 8; G repeats last utility | Retain 7/8 as direct advanced shortcuts | G should no longer change meaning with utility history. |
| Pick up / enter / exit | E; loot takes precedence on foot | E contextual use | Retain loot-before-vehicle priority when the player is aiming at loot. |
| Talk / checkpoint travel | N / T | E contextual NPC use; retain T travel | Implemented NPC remap. Travel remains a distinct deliberate action. |
| Alternate armor pickup | I | Retain I initially; later offer an alternate-use binding | Keep the comparison card and explicit swap choice. Avoid making a normal pickup silently replace worn inserts. |
| Inspect | K | Keep K | User decision: reserve N for night vision and keep prime movement keys available. Since 2027-01-02 Shift + K checks the magazine and Alt + K the chamber; touch has a button for each. |
| Callouts / orders | Hold Y; wheel numbers select, Tab/scroll change pages | Keep Y | MMB was proposed as a second callout button and went to the quick throw instead. |
| Look at the alert | None | Hold T on foot | Implemented 2026-12-25, after Crysis 2. T still travels where there is a checkpoint to travel from. On a pad, hold X with nothing to use; on a touchscreen, a button that comes up with the alert. |
| Map | M | Keep | Familiar. |
| Scoreboard | Available in the arena pause menu; Tab is swallowed outside callouts | Hold Tab for arena scores | Keep Tab/Shift+Tab paging while the callout wheel is open. No inventory exists, so don't label Tab as inventory. |
| Vision / palette | H / J | N / J | Implemented: N for night vision / thermal, J for palette. State remains visible with hints off. |
| Rail laser/light / offset optic | B / X | B laser, L light, X offset optic | Implemented independent emitter controls. Missing equipment makes its key a no-op. |
| Knife | None | V on foot: tap to jab, hold to keep it out | Implemented. V had done nothing on foot; 4 is a streak reward. |
| Vehicle seat / view | V / L | V seat, C camera | Implemented. Helicopter descent is Ctrl; C no longer descends. Space climbs and Shift boosts. |
| Fullscreen / menu | F / Escape | Fullscreen menu button or native browser shortcut; keep Escape menu | F consumes a prominent gameplay key. Browser fullscreen shortcuts differ by platform, so the visible button remains the dependable option. |

## Input and documentation issues

1. Input is matched with `event.key.toLowerCase()`. Shift+number produces a
   symbol on common layouts, so weapon/supply shortcuts can fail while holding
   sprint. Non-QWERTY layouts also change the physical movement positions.
   Resolved for the shipped keys with `KeyboardEvent.code` normalization and
   a context-aware action map. Rebinding and layout-aware display labels remain
   future work.
2. Ctrl is accepted by the handler but only used for helicopter descent.
   On-foot crouch formerly read C only. Resolved with independent Ctrl hold
   and C toggle state, cleared on pause/death/vehicle entry and prone changes.
3. The wheel consumes 1–8 and Tab while open; scroll currently changes only
   callout pages. New wheel/scoreboard bindings must respect that priority and
   must not switch guns or spend supplies behind a picker.
4. The guides still said 4–8 despite grenade slot 9. This UI release corrects
   the training guides and clarifies hold C. A future remap should generate
   the guides, belt keys, prompts and accessibility labels from the same action
   definitions as the handler.
5. Inspection keys differ across popular games. Don't chase a supposed single
   industry standard: adopt one coherent default and provide a legacy preset
   plus per-action rebinding, duplicate-binding checks and reset controls.

## Delivery order

The accepted controls have physical-key normalization, context routing and
hold/toggle tests. G grenades, F recovery, wheel cycling and Tab scores have
followed. A rebinding UI is what remains; it needs duplicate-binding checks. Touch and pilot controls retain their
semantic engine APIs; keyboard changes do not change host authority or network
messages.

## Current FPS references

- [EA: Apex Legends PC and controller controls](https://help.ea.com/en/articles/apex-legends/pc-and-controller-settings/)
  supplies the current interaction/grenade/healing/inspect/cycling baseline.
  It also exposes player rebinding. Its numbered weapon/ability arrangement
  is not copied wholesale because this game has three possible carried guns,
  no hero abilities, and a prone mechanic.
- [EA: Battlefield 6 mouse/keyboard and controller settings](https://help.ea.com/en/articles/battlefield/battlefield-6/pc-and-controller-settings-guide/)
  supports the approach of configurable controls, testing in the firing range,
  and consistent controls across gameplay categories. Its page is not treated
  as evidence for exact PC defaults it does not enumerate.

Recommendations in the table are design judgments for this game; they are not
assertions that the reference games all use the same keys.
