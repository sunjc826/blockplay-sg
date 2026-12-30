import type { FinishKind } from './fps-surfaces';
import { CAR_PAINTS } from './live-prop-machines';
import { LIVE_PROPS, type LivePropKind, type LivePropSite } from './live-props';

const FINISHES: Record<LivePropKind, readonly [FinishKind, string]> = {
  gas: ['painted', '#2f8f93'], drum: ['painted', '#1853ab'], extinguisher: ['painted', '#c0211b'], hydrant: ['painted', '#c4211f'], car: ['painted', '#8f979c'],
  vending: ['painted', '#e4e4df'], shutter: ['metal', '#b4b9ba'], durian: ['wood', '#a97f4f'],
  // A sack spouts what is in it, as sand does.
  rice: ['sand', '#f2ecd9'], flour: ['sand', '#f6f1e4'], cement: ['sand', '#b1ada3'], turmeric: ['sand', '#e2a21a'], chilli: ['sand', '#a32a14'],
};
/** The drawn front of a drinks machine from its shelves up, and a car's windows between its waist and its roof. */
const MACHINE_WINDOW = .95, ROOF = .06;

/**
 * What a round meets on a live prop, for its look and sound only: rounds stop on a prop's plain boxes and rounds
 * (live-props.ts), which have no paint of their own. `index` is its place in its district's list, which picks a car's
 * colour; `y` is the height struck, and `normalY` the way the struck face looks up.
 */
export function propFinish(site: LivePropSite, index: number, y: number, normalY = 0): { finish: FinishKind; colour: string } {
  const [finish, colour] = FINISHES[site.kind], up = y - site.y;
  if (site.kind === 'car') {
    const [body, cabin] = LIVE_PROPS.car.boxes!;
    return up > body.high && up < cabin.high - ROOF && normalY < .7 ? { finish: 'glass', colour: '#36464c' } : { finish, colour: CAR_PAINTS[Math.max(0, index) % CAR_PAINTS.length] };
  }
  return site.kind === 'vending' && up > MACHINE_WINDOW && normalY < .7 ? { finish: 'glass', colour: '#36464c' } : { finish, colour };
}
