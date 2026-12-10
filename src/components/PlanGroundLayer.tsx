import { memo } from 'react';
import { planAreasInOrder, planArea, planCentre, planOutline, planPath, streetPavement, svgPlanPath, type LevelPlan } from '../game/level-plan';
import { PLAN_COLORS } from '../game/level-plan-scene';
import { splitBuiltMap, type BuiltMapFeature } from '../game/built-map';

const ROLE_COLORS = { spawn: '#c2571a', objective: '#b8860b' } as const;
/** A plan's ground drawn in world metres, for the flat review map. Sizes that should not grow with the zoom
 * (names, markers, outlines) are multiples of `--lr-u`, one screen pixel in world units, set by the map.
 * With today's footprints given, a kept landmark is drawn from the level's real shapes, not the plan's stand-in box;
 * `outline` adds everything else that stands today as an orange outline over the plan. */
export default memo(function PlanGroundLayer({ plan, today, outline }: { plan: LevelPlan; today: readonly BuiltMapFeature[] | null; outline: boolean }) {
  const ground = plan.ground; if (!ground) return null;
  const streets = ground.streets.map(street => ({ street, line: planPath(street) }));
  const kept = ground.blocks.filter(b => b.keep), split = today ? splitBuiltMap(today, kept.map(b => planOutline(b))) : null;
  const middle = <T,>(line: readonly T[]) => line[Math.floor(line.length / 2)];
  return <g className="lr-plan-layer" data-plan-layer={plan.id} pointerEvents="none">
    {planAreasInOrder(ground.areas).map(area => <path key={area.id} d={svgPlanPath(planOutline(area), true)} fill={PLAN_COLORS[area.kind]} />)}
    {streets.filter(s => streetPavement(s.street)).map(({ street, line }) => <path key={`p-${street.id}`} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.pavement} strokeWidth={street.width + streetPavement(street) * 2} />)}
    {streets.filter(s => s.street.kind !== 'bridge').map(({ street, line }) => <path key={street.id} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS[street.kind]} strokeWidth={street.width} />)}
    {ground.blocks.filter(b => !b.keep).map(block => <path key={block.id} className="lr-plan-block" d={svgPlanPath(planOutline(block), true)} />)}
    {split ? split.within.map((f, i) => <path key={`k${i}`} className={`lr-plan-block kept ${f.kind}${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />)
      : kept.map(block => <path key={block.id} className="lr-plan-block kept" d={svgPlanPath(planOutline(block), true)} />)}
    {streets.filter(s => s.street.kind === 'bridge').map(({ street, line }) => <path key={street.id} className="lr-plan-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.bridge} strokeWidth={street.width} />)}
    {outline && split && <g data-plan-today={split.outside.length}>{split.outside.filter(f => f.kind !== 'water').map((f, i) => <path key={i} className={`lr-plan-today${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />)}</g>}
    <g className="lr-plan-names">
      {streets.filter(s => s.street.name && s.line.length > 2).map(({ street, line }) => <text key={street.id} x={middle(line)[0]} y={middle(line)[1]} textAnchor="middle" dominantBaseline="central">{street.name}</text>)}
      {ground.blocks.filter(b => b.name && !b.base && planArea(b.outline) > 500).map(b => { const c = planCentre(b.outline); return <text key={b.id} className="block" x={c[0]} y={c[1]} textAnchor="middle" dominantBaseline="central">{b.name}</text>; })}
    </g>
    {plan.sketch.places.filter(p => p.role === 'spawn' || p.role === 'objective').map(p => <circle key={p.id} className="lr-plan-marker" cx={p.at[0]} cy={p.at[1]} fill={ROLE_COLORS[p.role as 'spawn' | 'objective']}><title>{p.name}</title></circle>)}
  </g>;
});
