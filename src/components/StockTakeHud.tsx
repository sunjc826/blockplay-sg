import type { FpsHud } from '../game/fps-engine';
import { EXERCISE_HUD_COLORS, type ArenaTeam } from '../game/arena-match';
import { stockList, stockTask } from '../game/stock-signs';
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
export function StockSigns({ signs }: { signs: FpsHud['stockSigns'] }) {
  return <div className="stock-signs" aria-hidden="true">{signs.map(sign => <div key={sign.id} className="stock-sign" data-tone={sign.tone} data-edge={sign.edge} style={{ left: `${sign.x}%`, top: `${sign.y}%` }}>
    <span style={sign.edge ? { transform: `rotate(${sign.bearing}deg)` } : undefined}>{sign.edge ? '↑' : '◆'}</span><strong>{sign.name}</strong><small>{sign.distance} m · {sign.note}</small>
  </div>)}</div>;
}
