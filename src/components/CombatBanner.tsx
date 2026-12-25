import type { FpsHud } from '../game/fps-engine';
import CommanderCard from './CommanderCard';

/** What to hold to look at whatever an alert is about. On a touch screen it is one of the buttons by the thumb instead. */
const LookHint = () => <span className="fps-look-hint">Hold <kbd>T</kbd> to look</span>;
/** The alert across the top of the screen, or the card of a commander who has just landed. */
export default function CombatBanner({ hud, touch }: { hud: Pick<FpsHud, 'combatBanner' | 'commanderCard' | 'canLookAt'>; touch: boolean }) {
  const hint = hud.canLookAt && !touch ? <LookHint /> : null;
  return <>
    {hud.combatBanner && !hud.commanderCard && <div className={`fps-combat-banner ${hud.combatBanner.tone}`} role="status">{hud.combatBanner.text}{hint}</div>}
    <CommanderCard card={hud.commanderCard}>{hint}</CommanderCard>
  </>;
}
