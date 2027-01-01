import { hasLauncherMode, isLauncherMode } from '../game/weapon-modes';
import { useEffect, useRef, type CSSProperties } from 'react';
import { Rotate3d } from 'lucide-react';
import { tapProps } from './touch-tap';
import type { FpsHud } from '../game/fps-engine';
import { FPS_WEAPONS, RELOAD_POINTS, reloadShare, type WeaponSpec } from '../game/fps-rules';
import { itemById, tierRank } from '../game/armory-catalog';
import { useGunRecords } from '../game/gun-records';
import { LOCKS_OPEN, MAG_IN_START, reloadStage } from '../game/fps-weapon-motion';
import { fillFraction, magazineDisplay } from '../game/hud-motion';
import { useReducedMotion } from '../game/use-reduced-motion';
import { SHORT_SCREEN, useMediaQuery } from '../game/use-media-query';
import type { UtilityGroup } from '../game/utility-wheel';
import FpsUtilityBelt from './FpsUtilityBelt';
import FpsVitals from './FpsVitals';
import { useViewFrame } from './view-frame';
import './fps-weapon-hud.css';

export default function FpsWeaponHud({ hud, weapon, canFight, onUtility, onPickRecovery, onPickGrenade, onInspect, onToggleMode, onScopeZoom, touch = false, knifeOnly = false }: { /** There is a knife in hand and no gun to go back to. */ knifeOnly?: boolean; hud: FpsHud; weapon: WeaponSpec & { equipment?: { variant: string } }; canFight: boolean; onUtility?: (kind: UtilityGroup) => void; onPickRecovery?: () => void; onPickGrenade?: () => void; onInspect?: () => void; onToggleMode?: () => void; onScopeZoom?: (direction: number) => void; touch?: boolean }) {
  // A phone on its side has no height for the belt over the ammo under the weapon
  // slider, so the belt docks along the bottom between the two thumbs instead.
  const docked = useMediaQuery(SHORT_SCREEN) && touch;
  const belt = <FpsUtilityBelt hud={hud} canUse={canFight && !hud.supplyUse} onUse={onUtility} onPickRecovery={onPickRecovery} onPickGrenade={onPickGrenade} docked={docked} />;
  // On its second sight, the one in use is a 1x one whatever sits on top.
  // Elite and up wear their rarity beside the name, so a Mythic reads as one mid-fight too.
  const tier = itemById(weapon.equipment?.variant ?? '')?.tier, rare = tier && tierRank(tier) >= tierRank('Elite') ? tier : null;
  const magnified = (weapon.optic === 'integrated' || weapon.optic === 'precision') && !hud.canted;
  const record = useGunRecords()[weapon.equipment?.variant ?? ''];
  const reloading = hud.reloading > 0, stage = reloadStage(hud.reloading, hud.reloadEmpty, MAG_IN_START, LOCKS_OPEN.has(FPS_WEAPONS[hud.weapon].id));
  // Truthful digits, except through a reload — see `hud-motion.ts`.
  // The digits are the magazine; a chambered round shows beside them as +1.
  const capacity = hud.magazineCapacity ?? weapon.capacity, reloadCapacity = hud.reloadCapacity ?? capacity;
  const inMagazine = Math.max(0, hud.magazine - (hud.chambered ? 1 : 0));
  const reducedMotion = useReducedMotion();
  const rounds = reducedMotion ? inMagazine : magazineDisplay(inMagazine, reloadCapacity, reloadCapacity, hud.reloading, reloadShare(MAG_IN_START, hud.reloadEmpty), reloadShare(RELOAD_POINTS.seat, hud.reloadEmpty));
  const ammoDigits = useRef<HTMLElement>(null), lastEmptyFire = useRef(hud.emptyFires);
  useEffect(() => {
    const fresh = hud.emptyFires > lastEmptyFire.current;
    lastEmptyFire.current = hud.emptyFires;
    if (!fresh || !canFight || reloading || hud.grenadeHeld || reducedMotion) return;
    const animation = ammoDigits.current?.animate([
      { transform: 'translateX(0) scale(1)' },
      { transform: 'translateX(-3px) scale(1.09)', offset: .18 },
      { transform: 'translateX(3px) scale(1.07)', offset: .36 },
      { transform: 'translateX(-2px) scale(1.04)', offset: .55 },
      { transform: 'translateX(1px) scale(1.02)', offset: .74 },
      { transform: 'translateX(0) scale(1)' },
    ], { duration: 260, easing: 'ease-out' });
    return () => animation?.cancel();
  }, [hud.emptyFires, hud.weapon, canFight, reloading, !!hud.grenadeHeld, reducedMotion]);
  // An interrupted reload keeps its progress for the next one (see fps-rules).
  const resume = !reloading && hud.reloadSaved > 0 ? Math.round(hud.reloadSaved * 100) : 0;
  const using = hud.supplyUse;
  const zoom = hud.scopeZoom;
  const zoomDisabled = !canFight || hud.pilotEnabled || reloading || !!using || !!hud.grenadeHeld || hud.inspecting || !!hud.swimming;
  const grenade = hud.grenadeHeld;
  const hint = (text: string) => <span className="fps-hud-hint">{text}</span>;
  const prompt = grenade ? <>{grenade.pinned ? 'GRENADE PINNED' : 'GRENADE READY'}{hint(grenade.pinned ? ' · RELEASE FIRE TO THROW · HOLD AIM TO LOB' : ' · HOLD FIRE TO COOK · RELEASE TO THROW')}</>
    : using ? <>{using.verb}{hint(' · FIRE OR SPRINT TO STOP')}</> : reloading ? `${hud.reloadEmpty ? 'EMPTY' : 'TACTICAL'} RELOAD · ${stage}`
    : hud.inspecting ? <span data-gun-record>{(record?.kills ?? 0).toLocaleString('en')} {record?.kills === 1 ? 'KILL' : 'KILLS'}{!!record?.longest && ` · LONGEST ${record.longest} M`}</span>
    : resume ? <>{hud.magazineOut ? 'NO MAGAZINE · ' : ''}{hint('R · ')}RESUME RELOAD · {resume}%</>
    : hud.magazine === 0 ? <>EMPTY{hint(' · PRESS R')}</>
    : !hud.roundReady ? <>{hud.magazineOut ? 'NO MAGAZINE' : 'CHAMBER EMPTY'}{hint(' · PRESS R')}</>
    : null;
  // What turns or opens with the view goes by the frame, not by the HUD.
  const root = useRef<HTMLDivElement>(null), shown = useRef({ aim: '', spread: '' });
  useViewFrame(hud.view, frame => {
    const node = root.current; if (!node) return;
    const aim = frame.aim.toFixed(3), spread = `${frame.spread.toFixed(1)}px`;
    if (aim !== shown.current.aim) node.style.setProperty('--fps-aim', shown.current.aim = aim);
    if (spread !== shown.current.spread) node.style.setProperty('--fps-spread', shown.current.spread = spread);
    if (frame.grenades.length) node.querySelectorAll<HTMLElement>('.fps-grenade-warning').forEach(arrow => { const live = frame.grenades.find(g => String(g.serial) === arrow.dataset.serial); if (live) arrow.style.transform = `rotate(${live.angle}rad)`; });
  });
  return <div ref={root} className="fps-weapon-hud" data-sight={magnified ? 'scope' : 'reflex'} data-aiming={hud.aiming} data-reloading={reloading}
    style={{ '--fps-aim': hud.aimProgress, '--fps-spread': `${hud.crosshairSpread}px` } as CSSProperties}>
    {canFight && hud.aimProgress > .02 && <div className="fps-scope fps-sight-vignette" aria-hidden="true" />}
    {/* The lens owns the ADS reticle. Unmount the hip crosshair before the
        lens fades in; legacy global ADS styles must not resurrect its bars. */}
    {canFight && !hud.aiming && hud.aimProgress <= .12 && <div className={`fps-crosshair fps-tactical-crosshair${hud.aimAssistLocked ? ' assist' : ''}`} aria-hidden="true"><i /><i /><i /><i /><b /></div>}
    {canFight && grenade && <div className="fps-grenade-cook" role="progressbar" aria-label="Grenade fuse" aria-valuemin={0} aria-valuemax={grenade.fuse} aria-valuenow={grenade.cooked} style={{ '--cook': `${grenade.cooked / grenade.fuse * 100}%` } as CSSProperties}><span>{grenade.pinned ? `${Math.max(0, grenade.fuse - grenade.cooked).toFixed(1)}s` : '9'}</span></div>}
    {canFight && hud.grenadeWarnings.map(g => <div key={g.serial} className="fps-grenade-warning" data-serial={g.serial} style={{ transform: `rotate(${g.angle}rad)` }} aria-label="Live grenade nearby"><b>▼</b></div>)}
    {canFight && hud.conditions.some(c => c.kind === 'at-attention') && <div className="fps-attention-overlay" role="alert">STAND BY</div>}
    {canFight && hud.hit && <div key={`${hud.shots}-${hud.hits}`} className={`fps-impact-marker ${hud.hitKind === 'kill' ? 'is-kill' : ''}`} aria-hidden="true"><i /><i /><i /><i /></div>}
    {canFight && using && <div className="fps-reload-cue fps-supply-cue" data-supply-style={using.style} role="status"><span>{using.verb} · {using.name}</span><div><i style={{ width: `${using.progress * 100}%` }} /></div></div>}
    {canFight && reloading && !using && <div className="fps-reload-cue" aria-hidden="true"><span>{stage}</span><div><i style={{ width: `${(1 - hud.reloading) * 100}%` }} /></div></div>}
    {docked && belt}
    <div className="fps-combat-hud" role="group" aria-label="Combat status">
      {!docked && belt}
      <div className="fps-combat-readouts">
        <FpsVitals hud={hud} />
        <div className={`fps-ammo ${!hud.roundReady && !reloading ? 'is-empty' : ''}`}>
          <span>{rare && !knifeOnly && <em className="fps-tier" data-tier={rare.toLowerCase()}>{rare}</em>}{knifeOnly ? 'Knife' : grenade?.name ?? weapon.name} {!knifeOnly && <small>{hud.aiming ? 'ADS' : weapon.fireMode?.toUpperCase() ?? 'AUTO'}</small>}</span>
          {knifeOnly ? <strong><small>FIRE TO STAB</small></strong> : grenade ? <strong>{grenade.pinned ? Math.max(0, grenade.fuse - grenade.cooked).toFixed(1) : 'READY'}<small>{grenade.pinned ? ' s' : grenade.under ? ' LOB' : ' THROW'}</small></strong> : <strong ref={ammoDigits} key={`${hud.weapon}-${hud.shots}`}>{rounds.toString().padStart(2, '0')}{hud.chambered && <em className="fps-chamber" aria-label="one in the chamber">+1</em>}<small title={`${weapon.caliberMm} mm compatible spare magazines`}> · {hud.spareMagazines ?? 0} MAGS</small></strong>}
          {knifeOnly ? null : prompt ? <p>{prompt}</p> : <p className="fps-ammo-detail fps-hud-hint">R RELOAD · DISCARDS UNUSED ROUNDS · Q / RMB AIM{onInspect && hud.vehicle === 'on-foot' && !touch && ' · K INSPECT'}</p>}
          {(hud.rail || hud.secondSight) && <p className="fps-ammo-detail" data-accessories>
            {hud.rail && hud.rail.kind !== 'light' && <>{hint('B ')}LASER {(hud.rail.laserOn ?? hud.rail.on) ? 'ON' : 'OFF'}</>}
            {hud.rail?.kind === 'laser-light' && ' · '}
            {hud.rail && hud.rail.kind !== 'laser' && <>{hint('L ')}LIGHT {(hud.rail.lightOn ?? hud.rail.on) ? 'ON' : 'OFF'}</>}
            {hud.rail && hud.secondSight && ' · '}{hud.secondSight && <>{hint('X ')}{hud.secondSight === 'irons' ? hud.canted ? 'IRON SIGHTS' : 'SCOPE' : hud.canted ? 'OFFSET DOT' : 'PRIMARY SIGHT'}</>}
          </p>}
          {hud.reserveCarrier && <p className="fps-carrier-status" data-carrier={hud.reserveCarrier.kind}>
            <b>{hud.reserveCarrier.name} · {hud.reserveCarrier.used}/{hud.reserveCarrier.capacity} SLOTS</b>
            <span>{hud.reserveCarrier.compatible} compatible{hud.reserveCarrier.kind === 'maid' && !hud.reserveCarrier.arriving ? ` · ${Math.round(hud.reserveCarrier.distance)} m away` : ''} · {touch && hud.reserveCarrier.canTransfer ? 'Hold Transfer' : hud.reserveCarrier.status}</span>
          </p>}
          <p className="fps-ammo-detail fps-hud-hint">{hud.carriedKg.toFixed(1)} KG CARRIED · {Math.round(hud.movementScale * 100)}% MOVEMENT</p>
          {canFight && onToggleMode && hasLauncherMode(hud.weapon) && <button type="button" className="fps-mode-select" disabled={reloading} onClick={onToggleMode} aria-label="Switch rifle and grenade launcher">{!touch && 'U · '}{isLauncherMode(hud.weapon) ? 'SELECT RIFLE' : 'SELECT LAUNCHER'}</button>}
          {touch && onInspect && hud.vehicle === 'on-foot' && <button type="button" className="fps-inspect-button" aria-label={hud.inspecting ? 'Stop inspecting weapon' : 'Inspect weapon'} aria-pressed={hud.inspecting}
            disabled={!canFight || hud.pilotEnabled || reloading || !!using || !!grenade || hud.aiming} title="Inspect weapon (K)"
            {...tapProps(onInspect)}><Rotate3d size={13} /><span>{hud.inspecting ? 'Inspecting' : 'Inspect'}</span></button>}
          {/* A thumb has the rocker on its pad (TouchControls). */}
          {zoom && onScopeZoom && !touch && <div className="fps-scope-zoom" role="group" aria-label="Scope magnification" data-scope-zoom={zoom.value}>
            <button type="button" aria-label="Decrease scope magnification" disabled={zoomDisabled || zoom.value <= zoom.min} {...tapProps(() => onScopeZoom(-1))}>−</button>
            <span><b aria-live="polite">{zoom.value}×</b><small>[ / ] · AIM + SCROLL</small></span>
            <button type="button" aria-label="Increase scope magnification" disabled={zoomDisabled || zoom.value >= zoom.max} {...tapProps(() => onScopeZoom(1))}>+</button>
          </div>}
          {weapon.requiresMount && <p>{hud.braced ? <>PRONE MOUNT DEPLOYED{hint(' · Z / STAND TO MOVE')}</> : <>{hint('Z / PRONE: SAFE · ')}STAND 20 / CROUCH 10 BEFORE ARMOR</>}</p>}
          {reloading
            ? <div className="fps-reload-track" role="progressbar" aria-label="Reload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((1 - hud.reloading) * 100)}><i style={{ width: `${(1 - hud.reloading) * 100}%` }} /></div>
            : <div className="fps-magazine-bar" aria-hidden="true"><i style={{ transform: `scaleX(${fillFraction(rounds, capacity)})` }} /></div>}
        </div>
      </div>
    </div>
  </div>;
}
