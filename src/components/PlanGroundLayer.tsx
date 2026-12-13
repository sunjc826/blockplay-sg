import { memo } from 'react';
import { planAreasInOrder, planArea, planCentre, planOutline, planPath, streetPavement, svgPlanPath, type LevelPlan } from '../game/level-plan';
import { PLAN_COLORS } from '../game/level-plan-scene';
import { splitBuiltMap, type BuiltMapFeature } from '../game/built-map';

const ROLE_COLORS = { spawn: '#c2571a', objective: '#b8860b' } as const;
/** A plan's ground drawn in world metres, for the flat review map. Sizes that should not grow with the zoom
 * (names, markers, outlines) are multiples of `--lr-u`, one screen pixel in world units, set by the map.
 * With today's footprints given, a kept landmark is drawn from the level's real shapes, not the plan's stand-in box;
 * `outline` adds everything else that stands today as an orange outline over the plan. */
export default memo(function PlanGroundLayer({ plan, today, outline, bare }: { plan: LevelPlan; today: readonly BuiltMapFeature[] | null; outline: boolean; /** The setting only, with no names or marks: the sketch draws over it. */ bare?: boolean }) {
  const all = plan.ground; if (!all) return null;
  // A plan that changes one part draws the rest faded as the setting, and what it adds over that (PlanChange).
  const adds = new Set(plan.change?.adds), added = <T extends { id: string }>(list: readonly T[]) => list.filter(item => adds.has(item.id));
  const ground = { areas: all.areas.filter(a => !adds.has(a.id)), streets: all.streets.filter(s => !adds.has(s.id)), blocks: all.blocks.filter(b => !adds.has(b.id)) };
  const fresh = { areas: added(all.areas), streets: added(all.streets).map(street => ({ street, line: planPath(street) })), blocks: added(all.blocks) };
  const streets = ground.streets.map(street => ({ street, line: planPath(street) }));
  const kept = ground.blocks.filter(b => b.keep), split = today ? splitBuiltMap(today, kept.map(b => planOutline(b))) : null;
  // What stands today where something new is drawn: it goes.
  const going = today && fresh.blocks.length ? splitBuiltMap(today, [...fresh.blocks, ...fresh.areas].map(b => planOutline(b))).within.filter(f => f.kind !== 'low') : [];
  const middle = <T,>(line: readonly T[]) => line[Math.floor(line.length / 2)];
  const named = new Map<string, { x: number; z: number; n: number }>();
  for (const block of fresh.blocks) if (block.name) { const c = planCentre(block.outline), at = named.get(block.name) ?? { x: 0, z: 0, n: 0 }; named.set(block.name, { x: at.x + c[0], z: at.z + c[1], n: at.n + 1 }); }
  const setting = <>
    {planAreasInOrder(ground.areas).map(area => <path key={area.id} d={svgPlanPath(planOutline(area), true)} fill={PLAN_COLORS[area.kind]} />)}
    {streets.filter(s => streetPavement(s.street)).map(({ street, line }) => <path key={`p-${street.id}`} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.pavement} strokeWidth={street.width + streetPavement(street) * 2} />)}
    {streets.filter(s => s.street.kind !== 'bridge').map(({ street, line }) => <path key={street.id} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS[street.kind]} strokeWidth={street.width} />)}
    {ground.blocks.filter(b => !b.keep).map(block => <path key={block.id} className="lr-plan-block" d={svgPlanPath(planOutline(block), true)} />)}
    {split ? [...split.within.map((f, i) => <path key={`k${i}`} className={`lr-plan-block kept ${f.kind}${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />),
        // In a change plan the setting has to read whole, so a kept thing with no footprint in the level keeps its drawn outline.
        ...(plan.change ? kept.filter(b => splitBuiltMap(today!, [planOutline(b)]).within.reduce((sum, f) => sum + f.area, 0) < planArea(b.outline) * .2).map(block => <path key={block.id} className="lr-plan-block kept" d={svgPlanPath(planOutline(block), true)} />) : [])]
      : kept.map(block => <path key={block.id} className="lr-plan-block kept" d={svgPlanPath(planOutline(block), true)} />)}
    {streets.filter(s => s.street.kind === 'bridge').map(({ street, line }) => <path key={street.id} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.bridge} strokeWidth={street.width} />)}
  </>;
  return <g className="lr-plan-layer" data-plan-layer={plan.id} pointerEvents="none">
    {plan.change ? <g className="lr-plan-setting">{setting}</g> : setting}
    {fresh.areas.map(area => <path key={area.id} className="lr-plan-new-ground" style={area.kind === 'water' || area.kind === 'planting' ? { fill: PLAN_COLORS[area.kind] } : undefined} d={svgPlanPath(planOutline(area), true)} />)}
    {fresh.streets.map(({ street, line }) => <path key={street.id} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS[street.kind]} strokeWidth={street.width} />)}
    {fresh.blocks.map(block => <path key={block.id} className="lr-plan-block new" data-plan-new={block.id} d={svgPlanPath(planOutline(block), true)} />)}
    {!bare && plan.change?.removes?.map(street => <path key={street.id} className="lr-plan-street lr-plan-going-way" data-plan-removed={street.id} d={svgPlanPath(planPath(street), false)} strokeWidth={street.width} />)}
    {!bare && going.length > 0 && <g data-plan-going={going.length}>{going.map((f, i) => <path key={i} className={`lr-plan-going${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />)}</g>}
    {outline && split && <g data-plan-today={split.outside.length}>{split.outside.filter(f => f.kind !== 'water').map((f, i) => <path key={i} className={`lr-plan-today${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />)}</g>}
    <g className="lr-plan-names">
      {streets.filter(s => s.street.name && s.line.length > 2 && !(bare && plan.sketch.places.some(p => Math.hypot(p.at[0] - middle(s.line)[0], p.at[1] - middle(s.line)[1]) < p.radius + 16))).map(({ street, line }) => <text key={street.id} x={middle(line)[0]} y={middle(line)[1]} textAnchor="middle" dominantBaseline="central">{street.name}</text>)}
    </g>
    {!bare && <><g className="lr-plan-names">

      {ground.blocks.filter(b => b.name && !b.base && planArea(b.outline) > 500).map(b => { const c = planCentre(b.outline); return <text key={b.id} className="block" x={c[0]} y={c[1]} textAnchor="middle" dominantBaseline="central">{b.name}</text>; })}
      {plan.change && plan.sketch.places.filter(p => p.role === 'landmark').map(p => <text key={p.id} className="landmark" x={p.at[0]} y={p.at[1] - 8} textAnchor="middle" dominantBaseline="central">{p.name}</text>)}
      {plan.change?.removes?.filter(street => street.name).map(street => { const at = planPath(street)[Math.floor(planPath(street).length * .15)]; return <text key={street.id} className="going-way" x={at[0]} y={at[1]} textAnchor="middle" dominantBaseline="central">{street.name} goes</text>; })}
      {fresh.streets.filter(s => s.street.name).map(({ street, line }) => <text key={street.id} className="new-way" x={(line[0][0] + line[line.length - 1][0]) / 2} y={(line[0][1] + line[line.length - 1][1]) / 2} textAnchor="middle" dominantBaseline="central">{street.name}</text>)}
      {fresh.areas.filter(area => area.name).map(area => { const c = planCentre(area.outline); return <text key={area.id} className="new" x={c[0]} y={c[1] + 9} textAnchor="middle" dominantBaseline="central">{area.name}</text>; })}
      {[...named].map(([name, at]) => <text key={name} className="new" x={at.x / at.n} y={at.z / at.n - (fresh.streets.length ? 9 : 0)} textAnchor="middle" dominantBaseline="central">{name}</text>)}
    </g>
    {plan.sketch.places.filter(p => p.role === 'spawn' || p.role === 'objective').map(p => <circle key={p.id} className="lr-plan-marker" cx={p.at[0]} cy={p.at[1]} fill={ROLE_COLORS[p.role as 'spawn' | 'objective']}><title>{p.name}</title></circle>)}</>}
  </g>;
});
