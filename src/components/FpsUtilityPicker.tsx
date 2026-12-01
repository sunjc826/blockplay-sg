import { utilityRechargeLabel } from '../game/utility-recharge';
import type { CSSProperties } from 'react';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { itemById } from '../game/armory-catalog';
import { armoryThumbnailFile } from '../game/armory-thumbnails';
import { tapProps } from './touch-tap';
import './fps-utility-picker.css';

/** The same photographs used in the store, with details only for the focused item. */
export default function FpsUtilityPicker({ hud, engine }: { hud: FpsHud; engine: FpsEngine | null }) {
  const picker = hud.recoveryPicker ?? hud.grenadePicker;
  if (!picker || hud.phase !== 'playing') return null;
  const recovery = !!hud.recoveryPicker, group = recovery ? 'recovery' : 'combat', key = recovery ? 'F' : 'G';
  const choice = recovery ? hud.recoveryChoice : hud.grenadeChoice;
  /** Each item recharges on its own, so each says how many charges it has and when the next arrives. */
  const statusOf = (option: (typeof picker.options)[number]) => {
    const charges = option.charges ?? 1, capacity = option.capacity ?? 1, next = option.remaining ? `next in ${option.remaining}s` : '';
    if (!charges) return `Ready in ${option.remaining ?? 0}s`;
    return capacity > 1 ? `${charges} of ${capacity} ready${next && ` · ${next}`}` : 'Ready';
  };
  const focus = picker.options[picker.slot ?? -1] ?? picker.options.find(option => option.id === choice) ?? picker.options[0];
  const close = () => recovery ? engine?.closeRecoveryPicker() : engine?.closeGrenadePicker();
  return <div className="fps-utility-picker" data-group={group} data-charging={!(focus.charges ?? 1) || undefined} role="dialog" aria-label={`Choose ${group} item`}>
    <div className="fps-utility-ring" style={{ '--utility-count': picker.options.length, '--recharged': `${(focus.rechargeProgress ?? 1) * 100}%` } as CSSProperties}>
      {picker.options.map((option, index) => {
        const angle = index / picker.options.length * Math.PI * 2, current = option.id === choice;
        const press = tapProps(() => recovery ? engine?.chooseRecovery(option.id) : engine?.chooseGrenade(option.id));
        return <button key={option.id} type="button" className="fps-utility-option" data-item={option.id} data-current={current || undefined} data-empty={!(option.charges ?? 1) || undefined} data-filling={(option.remaining ?? 0) > 0 || undefined}
          data-selected={picker.slot === index || undefined} aria-pressed={current} aria-label={`${option.name}, ${statusOf(option)}. ${utilityRechargeLabel(option.id)}. ${option.effects.join('. ')}`}
          style={{ '--recharged': `${(option.rechargeProgress ?? 1) * 100}%`, left: `calc(50% + ${Math.sin(angle).toFixed(4)} * var(--utility-radius))`, top: `calc(50% - ${Math.cos(angle).toFixed(4)} * var(--utility-radius))` } as CSSProperties}
          onPointerEnter={() => { if (!hud.locked) engine?.pointUtilityOption(group, index); }} onFocus={() => engine?.pointUtilityOption(group, index)}
          {...press}
          // Keep the option under the finger until release, so removing the wheel
          // cannot send the same touch-up to a belt button underneath it.
          onPointerDown={event => { if (event.pointerType === 'touch') { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); } else press.onPointerDown(event); }}
          onPointerUp={event => { if (event.pointerType === 'touch') { event.preventDefault(); event.stopPropagation(); press.onPointerDown(event); } }}
          onClick={event => { if ((event.nativeEvent as PointerEvent).pointerType !== 'touch') press.onClick(event); }}>
          <img src={`${import.meta.env.BASE_URL}images/armory/${armoryThumbnailFile(itemById(option.id)!)}`} alt="" draggable={false} />
          <i className="fps-utility-charge-ring" aria-hidden="true" />
          {(option.capacity ?? 1) > 1 && <b aria-hidden="true">{option.charges ?? 0}</b>}
        </button>;
      })}
      <div className="fps-utility-hub">
        <span>{key} · {recovery ? 'Recovery' : 'Combat'}</span>
        <strong>{focus.name}</strong>
        <div className="fps-utility-charge-status"><i aria-hidden="true" />{statusOf(focus)}</div>
        <small>{recovery ? `${focus.seconds.toFixed(1)} s to use` : 'Fire to throw'}</small>
        <ul>{focus.effects.map((line, index) => <li key={index}>{line}</li>)}</ul>
        <p>{hud.inputMode === 'touch' ? 'Tap an item to select' : hud.inputMode === 'gamepad' ? 'Point with the right stick · release to select' : hud.locked ? `Point · release ${key} to select` : 'Click an item to select'}</p>
        <button type="button" aria-label="Close utility picker" {...tapProps(close)}>Cancel</button>
      </div>
    </div>
  </div>;
}
