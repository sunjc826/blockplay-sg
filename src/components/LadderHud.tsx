import type { ArenaActor } from '../game/arena-rules';
import { LADDER_STEPS, ladderClimbed, ladderGun, ladderStep } from '../game/weapon-ladder';
import './ladder-hud.css';

/** Where on the ladder: the gun to use, how many more kills with it, what comes after, and who is furthest up. */
export function LadderStatus({ actors, self, gun, clock, overtime }: { actors: readonly ArenaActor[]; self: ArenaActor; /** The version in hand. */ gun: string; clock: string; overtime?: string }) {
  const place = self.ladder; if (!place) return null;
  const step = ladderStep(place), next = LADDER_STEPS[place.step + 1], left = step.kills - place.kills;
  const top = actors.filter(a => a.id !== self.id).sort((a, b) => ladderClimbed(b.ladder) - ladderClimbed(a.ladder))[0], ahead = top && ladderClimbed(top.ladder) > ladderClimbed(place);
  return <div className="hardpoint-status ladder-status" aria-label="Weapon ladder" data-knife={step.knife || undefined}>
    <strong><span className="hardpoint-site">{step.knife ? 'Knife' : gun}</span><b className="hardpoint-match-clock">{clock}</b></strong>
    <ol className="ladder-steps" aria-label={`Step ${place.step + 1} of ${LADDER_STEPS.length}`}>{LADDER_STEPS.map((each, index) =>
      <li key={each.id} title={each.name} data-at={index < place.step ? 'done' : index === place.step ? 'here' : 'ahead'}>{Array.from({ length: each.kills }, (_, i) => <i key={i} data-done={index < place.step || index === place.step && i < place.kills || undefined} />)}</li>)}</ol>
    <span className="ladder-detail">{step.knife ? 'One kill with it wins' : `${left} more ${left === 1 ? 'kill' : 'kills'}, then ${ladderGun(next!)}`}</span>
    {top && <small>{overtime ? `Overtime · ${overtime}` : ahead ? `${top.name} is ahead, on ${ladderGun(ladderStep(top.ladder))}` : ladderClimbed(top.ladder) === ladderClimbed(place) ? `Level with ${top.name}` : 'You are in front'}</small>}
  </div>;
}
