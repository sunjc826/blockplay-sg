import type { FpsHud } from '../game/fps-engine';
import { EXERCISE_HUD_COLORS, type ArenaTeam } from '../game/arena-match';
import { spreadSigns, STOCK_SIGN_ABOVE, stockList, stockTask } from '../game/stock-signs';
import { useWorldSigns } from './view-frame';
import type { StockSnapshot } from '../game/stock-take';
import './stock-take-hud.css';

const STATE = { in: '', taken: 'TAKEN', down: 'DROPPED' } as const;

/** What to do now, and what has become of everything either side signed for. */
export function StockStatus({ state, self, overtime }: { state: StockSnapshot; self: { id: string; team?: ArenaTeam }; overtime?: string }) {
  const { team } = self; if (!team) return null;
  const task = stockTask(state, self), theirs = team === 'alpha' ? 'bravo' : 'alpha', carrying = state.items.some(i => i.by === self.id);
  return <div className="hardpoint-status stock-status" aria-label="Stock take objective" data-carrying={carrying || undefined}>
    <strong><span className="hardpoint-site">{task.title}</span></strong>
    <span className="stock-detail">{task.detail}</span>
    <div className="stock-lists">{([[team, 'Ours'], [theirs, 'Theirs']] as const).map(([side, name]) => <p key={side} style={{ color: EXERCISE_HUD_COLORS[side] }}><b>{name}</b>{stockList(state, side).map(item =>
      <span key={item.id} data-stock={item.state}>{item.name}{STATE[item.state] && <em>{STATE[item.state]}</em>}</span>)}</p>)}</div>
    {overtime && <small>Overtime · {overtime}</small>}
  </div>;
}
export function StockSigns({ signs, view }: { signs: FpsHud['stockSigns']; view: FpsHud['view'] }) {
  const root = useWorldSigns(view, signs, STOCK_SIGN_ABOVE, spreadSigns);
  return <div ref={root} className="stock-signs world-signs" aria-hidden="true">{signs.map(sign => <div key={sign.id}><div className="stock-sign" data-tone={sign.tone}>
    <span className="world-sign-arrow">↑</span><span className="world-sign-dot">◆</span><strong>{sign.name}</strong><small>{sign.distance} m · {sign.note}</small>
  </div></div>)}</div>;
}
