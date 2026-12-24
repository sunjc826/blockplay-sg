import { getRegion } from '../game/regions';
import { StreamerDock, useStreamerActive } from './StreamerMode';
import { CastSession } from './FpsCast';
import FpsDamageFeedback from './FpsDamageFeedback';
import { useNavigationGuard } from '../lib/navigation-guard';
import MerlionHud from './MerlionHud';
import type { PlayLoadScreen } from '../game/play-load-stages';
import { createProxyCampaign } from '../game/proxy-operations';
import ProxyOperationHud from './ProxyOperationHud';
import RespawnLoadoutSelector from './RespawnLoadoutSelector';
import { applyRespawnLoadout, type RespawnLoadoutSelection } from '../game/respawn-loadout';
import { BATTLEFIELD_POPULATIONS, DEFAULT_BATTLEFIELD_SIZE } from '../game/battlefield';
import type { RaiderBounty } from '../game/combat-rewards';
import { DeploymentOverlay } from './DeploymentBriefing';
import { playMusicStinger, prepareMusicStinger, setMusicCue, stopMusicStinger } from '../lib/music';
import ExpeditionRespawn from './ExpeditionRespawn';
import DeathRecap from './DeathRecap';
import FpsFacilityHud from './FpsFacilityHud';
import ExpeditionDeployment from './ExpeditionDeployment';
import type { ArenaSnapshot } from '../game/arena-rules';
import FpsVehicleHud from './FpsVehicleHud';
import FpsDistrictCrossing from './FpsDistrictCrossing';
import { hasLaser, hasLight } from '../game/weapon-accessories';
import EnvironmentControls from './EnvironmentControls';
import FpsVisionChip from './FpsVisionChip';
import { cloudOpacity, visionKeyLabel } from '../game/vision-devices';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, Maximize, Minimize, Pause, Play, X } from 'lucide-react';
import { createFpsEngine, initialFpsHud, type FpsCheckpoint, type FpsEngine, type FpsEngineOptions } from '../game/fps-engine';
import { takeAllSteps } from '../game/district-standby';
import { createExpeditionStandby, standbySuits, type ExpeditionStandby } from '../game/expedition-standby';
import { createFpsSurface, FpsGraphicsError, type FpsSurface } from '../game/fps-surface';
import { resolveLoadout, type ArmoryProfile, type VendorPurchaseResult } from '../game/armory-state';
import { createExpeditionLoot } from '../game/expedition-loot';
import { itemById } from '../game/armory-catalog';
import { useDistrictFiles } from './use-district-files';
import { worldGatewayAction, findWorldRoute, getWorldZone, WORLD_GATEWAYS, WORLD_ZONES, type WorldZoneId, type ZoneSpawn } from '../game/world-zones';
import { useFpsFullscreen } from '../game/use-fps-fullscreen';
import FpsMinimap from './FpsMinimap';
import FpsWeaponHud from './FpsWeaponHud';
import FpsLootCard from './FpsLootCard';
import FpsWeaponSlider from './FpsWeaponSlider';
import FpsShield from './FpsShield';
import FpsDebugPanel from './FpsDebugPanel';
import FpsPilotPanel from './FpsPilotPanel';
import FpsCommsLog from './FpsCommsLog';
import { FpsRadioVoice } from './FpsRadio';
import FpsHudLayout from './FpsHudLayout';
import FpsCalloutWheel from './FpsCalloutWheel';
import FpsUtilityPicker from './FpsUtilityPicker';
import TouchControls from './TouchControls';
import { PlayMenuButton, PlayPanel } from './PlayPanel';
import { FpsControlGuide, FpsPlayerTools } from './FpsPlayerTools';
import ReloadStyleToggle from './ReloadStyleToggle';
import { useDebugMode } from '../lib/debug-mode';
import { cheatsWithholdRewards, useConsoleGame } from '../lib/console-commands';
import { useTouchControls } from '../game/use-touch-controls';
import { useGamepadFps } from '../game/use-gamepad-fps';
import { useHudHints } from '../game/hud-hints-setting';
import type { MinimapMarker } from '../game/minimap';
import { captureObjectives } from '../game/expedition-objectives';
import './expedition.css';
import './fps-hit-direction.css';
import FpsActionPrompt from './FpsActionPrompt';
import { getArenaFaction, PLAYER_FACTION, SQUAD_FACTIONS } from '../game/arena-factions';

interface ExpeditionScene { zone: WorldZoneId; spawn?: ZoneSpawn; checkpoint?: FpsCheckpoint; revision: number }

export default function ExpeditionGame({ profile, nav, onExit, onBackToDistricts, onVendorPurchase, onConsume, onElimination, onRentalTime, suspended = false, initialZone = 'marina-bay', destination, onZoneChange, onLoaded, loadScreen }: { profile: ArmoryProfile; nav?: ReactNode; onLoaded?: (ready: boolean) => void; loadScreen?: PlayLoadScreen; onExit: () => void; onBackToDistricts?: () => void; onVendorPurchase: (catalogId: string, price: number) => VendorPurchaseResult; onConsume: (catalogId: string) => void; onRentalTime?: (elapsedMs: number) => void; onElimination?: (id: string, bounty?: RaiderBounty) => void; suspended?: boolean; initialZone?: WorldZoneId; destination?: WorldZoneId; onZoneChange?: (zone: WorldZoneId) => void }) {
  const [fieldProfile, setFieldProfile] = useState<ArmoryProfile>(() => structuredClone(profile));
  const fieldProfileRef = useRef(fieldProfile);
  const [startingProfile] = useState(() => structuredClone(fieldProfile));
  const [nextProfile, setNextProfile] = useState(startingProfile), nextProfileRef = useRef(nextProfile);
  const [loadoutOpen, setLoadoutOpen] = useState(false);
  const streaming = useStreamerActive();
  const enter = () => { if (streaming) engine.current?.startPilot(); else { if (touch) fullscreen.enter(); engine.current?.start(); } };
  const openLoadout = () => { engine.current?.pause(); setLoadoutOpen(true); };
  const queueLoadout = async (selection: RespawnLoadoutSelection) => {
    const next = applyRespawnLoadout(profile, selection);
    if (!next || !await engine.current?.queueRespawnLoadout(selection)) return false;
    nextProfileRef.current = next; setNextProfile(next); return true;
  };
  const autoRespawn = useRef(false);
  const [proxyCampaign] = useState(createProxyCampaign);
  const [loot] = useState(() => createExpeditionLoot(`${Date.now()}-${Math.random()}`));
  const [infrastructure] = useState(() => new Map<WorldZoneId, Pick<ArenaSnapshot, 'facilities' | 'vehicles' | 'reinforcementClocks' | 'merlion'>>());
  const [scene, setScene] = useState<ExpeditionScene>(() => ({ zone: initialZone, revision: 0 }));
  const zoneChanged = useRef(onZoneChange); zoneChanged.current = onZoneChange;
  useEffect(() => { zoneChanged.current?.(scene.zone); }, [scene.zone]);
  const [hud, setHud] = useState(initialFpsHud);
  const rentalCallback = useRef(onRentalTime); rentalCallback.current = onRentalTime;
  const eliminationCallback = useRef(onElimination); eliminationCallback.current = onElimination;
  const debug = useDebugMode();
  const host = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), engine = useRef<FpsEngine | null>(null);
  const surface = useRef<FpsSurface | null>(null);
  const fullscreen = useFpsFullscreen(stage, () => engine.current?.pause());
  const fullscreenAction = useRef(fullscreen.toggle); fullscreenAction.current = fullscreen.toggle;
  const activeRun = useRef(false);
  if (hud.arenaStarted) activeRun.current = true;
  useNavigationGuard(!debug && activeRun.current, { title: 'End this expedition?', detail: 'Your current expedition, field equipment and district progress will be lost. Credits, XP and Store purchases already saved are kept.', onRequest: () => engine.current?.pause() });
  const hudNow = useRef(hud); hudNow.current = hud;
  const standby = useRef<ExpeditionStandby<ArmoryProfile> | null>(null), leaving = useRef<{ steps: ReturnType<FpsEngine['putAway']>; from: number } | null>(null);
  /** The district walked out of, let go once the new one has had its first moments. */
  const letGo = () => { const old = leaving.current; leaving.current = null; if (old) takeAllSteps(old.steps); };
  // Its baked ground, and what it looks across the water at, have to be here before it is built.
  const filesReady = useDistrictFiles(scene.zone);
  /** Counts the crossings finished behind the loading screen (`finish`). */
  const [finished, setFinished] = useState(0);
  useEffect(() => {
    if (!filesReady) return;
    const finishing = scene.checkpoint?.continuation && scene.spawn ? standby.current?.finish(scene.zone) : null;
    if (finishing) {
      let gone = false; void finishing.then(() => { if (!gone) setFinished(n => n + 1); });
      return () => { gone = true; };
    }
    /** An engine for a district as entered at `spawn`, whether at once or while its player is still on the way. */
    const engineOptions = (entry: Pick<ExpeditionScene, 'zone' | 'spawn' | 'checkpoint'>): FpsEngineOptions => ({
      surface: surface.current!,
      loadout: resolveLoadout(fieldProfileRef.current, { deferRentalExpiry: true }),
      expedition: {
        autoRespawn: autoRespawn.current, zone: entry.zone, spawn: entry.spawn, checkpoint: entry.checkpoint,
        profile: fieldProfileRef.current, startingProfile: nextProfileRef.current, loot, infrastructure, proxyCampaign,
        onTravel: (transition, checkpoint) => {
          if (!checkpoint.continuation || !standby.current?.ready(transition.to)) setHud(current => ({ ...current, phase: 'loading' }));
          setScene(current => ({ zone: transition.to, spawn: transition.spawn, checkpoint, revision: current.revision + 1 }));
        },
        onEquipment: next => { fieldProfileRef.current = next; setFieldProfile(next); },
        onVendorPurchase, arrivalClear: (to, state) => standby.current?.arrivalClear(to, state),
      },
      onConsume,
      onRentalTime: elapsed => rentalCallback.current?.(elapsed), onElimination: (id, bounty) => { if (!cheatsWithholdRewards()) eliminationCallback.current?.(id, bounty); },
      onFullscreen: () => { void fullscreenAction.current(); },
      beforeFrame: () => {
        // What a district remembers of a visit is written as it is let go, so the way back is not built before then.
        const old = leaving.current;
        if (old) {
          const start = performance.now();
          while (start > old.from && performance.now() - start < 4) if (old.steps.next().done) { leaving.current = null; break; }
          return;
        }
        const { x, z, phase } = hudNow.current;
        standby.current?.frame(entry.zone, { x, z }, phase === 'playing', phase !== 'loading');
      },
    });
    const crossed = scene.checkpoint?.continuation && scene.spawn ? standby.current?.take(scene.zone) : null;
    if (crossed) {
      engine.current = crossed;
      crossed.arrive({ spawn: scene.spawn!, checkpoint: scene.checkpoint!, profile: fieldProfileRef.current, startingProfile: nextProfileRef.current });
    } else {
      // Made anew below: the one there was builds with the settings it was made under.
      letGo(); standby.current?.dispose(); standby.current = null;
      setHud({ ...initialFpsHud, inputMode: scene.checkpoint?.continuation?.inputMode ?? 'mouse' });
      try {
        if (surface.current?.renderer.getContext().isContextLost()) {
          surface.current.dispose();
          surface.current = null;
        }
        surface.current ??= createFpsSurface(host.current!);
        engine.current = createFpsEngine(host.current!, setHud, { ...engineOptions(scene), loadScreen });
      } catch (error) {
        console.error('District startup failed', error);
        if (document.pointerLockElement === surface.current?.renderer.domElement) document.exitPointerLock();
        setHud(current => ({ ...current, phase: 'error', message: error instanceof FpsGraphicsError ? error.message : 'The district could not load. Retry to load it again.' }));
      }
    }
    if (standbySuits()) standby.current ??= createExpeditionStandby({
      kit: () => fieldProfileRef.current, dress: (waiting, profile) => waiting.changeKit(profile),
      options: gateway => ({ host: host.current!, onHud: setHud, options: engineOptions({ zone: gateway.to, spawn: { ...gateway.arrival }, checkpoint: { health: 100, armor: 0, weapon: 0, ammunition: [] } }) }),
    });
    return () => {
      const old = engine.current; engine.current = null; if (!old) return;
      letGo(); old.leave();
      leaving.current = { steps: old.putAway(), from: performance.now() + 1500 };
    };
  }, [scene, filesReady, finished, loot, infrastructure, startingProfile, onVendorPurchase, onConsume]);
  useEffect(() => () => { letGo(); standby.current?.dispose(); standby.current = null; }, []);
  useEffect(() => () => { surface.current?.dispose(); surface.current = null; }, []);
  useEffect(() => { engine.current?.setPilotDestination(destination); }, [destination, scene]);
  useEffect(() => { if (suspended) engine.current?.pause(); }, [suspended]);
  const loadResult = hud.phase === 'loading' ? null : hud.phase !== 'error';
  useEffect(() => { if (loadResult !== null) onLoaded?.(loadResult); }, [loadResult, onLoaded]);

  const zone = getWorldZone(scene.zone), equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true });
  const mounted = hud.vehicle !== 'on-foot';
  const merlionOperating=hud.merlion?.operating;
  const planning = hud.deployment?.canChoose === true;
  // The landing-zone screen's briefing panel. It closes back to the map; leaving the run is the dock's own Leave button.
  const [briefingOpen, setBriefingOpen] = useState(false);
  useEffect(() => {
    if (!briefingOpen || !planning) return;
    // Bubble phase, so the Settings overlay (capture phase) takes Escape first and closes alone.
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setBriefingOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [briefingOpen, planning]);
  const deploying = hud.phase === 'deploying';
  const playing = hud.phase === 'playing', alive = hud.arenaSelf?.alive !== false, canFight = playing && alive;
  // The HUD mounts under the deployment map, all but transparent, so the browser has composited it long before the landing frame.
  const hudWarming = (planning || deploying) && !playing && alive, hudUp = (playing || hudWarming) && alive;
  // Before landing the deployment has the spawn track, then a cue timed so its impact meets the ground.
  const descentPlayed = useRef(false);
  // With reduced motion there is no descent for the cue to land on.
  const firstDescent = deploying && !hud.deploymentIntro?.respawn && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (debug) return;
    if (hud.muted) { setMusicCue(null); stopMusicStinger(); return; }
    if (planning && !deploying && hud.phase !== 'playing') { setMusicCue('spawn'); prepareMusicStinger('descent'); }
    if (deploying || hud.phase === 'playing') setMusicCue(null);
    if (firstDescent && !descentPlayed.current) { descentPlayed.current = true; void playMusicStinger('descent'); }
    if (hud.phase === 'paused') stopMusicStinger();
  }, [debug, planning, deploying, firstDescent, hud.phase, hud.muted]);
  useEffect(() => () => { if (!debug) stopMusicStinger(); }, [debug]);
  const physicalCrossing = !!scene.checkpoint?.continuation;
  const weapon = equipment.weapons[hud.weapon] ?? equipment.weapons[0];
  const gateways = WORLD_GATEWAYS.filter(gateway => gateway.from === scene.zone);
  const plannedRoute = destination ? findWorldRoute(scene.zone, destination) : [];
  const nextCheckpoint = plannedRoute[0];
  const mapMarkers: MinimapMarker[] = [
    ...hud.mapMarkers,
    ...(hud.fieldLoot ?? []).map(item => ({ id: item.id, x: item.x, z: item.z, kind: 'loot' as const, lootType: item.catalogId && itemById(item.catalogId)?.supplyType === 'food' ? 'food' as const : item.kind, label: `${item.name} (${item.tier})${(item.y ?? 0) > 0 ? ` · upper level +${Math.round(item.y!)}m` : ''}` })),
    ...(hud.npcs ?? []).map(npc => ({ id: npc.id, x: npc.x, z: npc.z, kind: 'npc' as const, label: `${npc.name} · ${npc.role}` })),
    ...gateways.map(gateway => ({ id: gateway.id, ...gateway.position, kind: 'checkpoint' as const, label: gateway.name, active: gateway.id === nextCheckpoint?.id })),
  ];
  const objectives = captureObjectives(hud.arena?.facilities?.sites ?? [], hud);
  const nextObjective = objectives[0];
  const objectiveText = nextObjective ? `Secure ${nextObjective.name} · ${Math.round(Math.hypot(nextObjective.x - hud.x, nextObjective.z - hud.z))}m · ${objectives.length} ${objectives.length === 1 ? 'location' : 'locations'} to capture` : 'Active locations secured · Rebuild ruined sites and defend allied equipment';
  const nearbyLoot = [...(hud.fieldLoot ?? [])].sort((a, b) => Math.hypot(a.x - hud.x, a.z - hud.z) - Math.hypot(b.x - hud.x, b.z - hud.z)).slice(0, 5);
  const nearbyNpcs = [...(hud.npcs ?? [])].sort((a, b) => Math.hypot(a.x - hud.x, a.z - hud.z) - Math.hypot(b.x - hud.x, b.z - hud.z)).slice(0, 3);
  const distance = (point: { x: number; z: number }) => Math.round(Math.hypot(point.x - hud.x, point.z - hud.z));
  // A phone's corner holds the weapon slider above and the belt below, so touch lists only the nearest crossings; the map marks them all.
  const nearestGateways = [...gateways].sort((a, b) => distance(a.position) - distance(b.position));
  const touch = useTouchControls(hud.inputMode);
  useGamepadFps(engine.current, hud);
  useConsoleGame('world', engine, hud);
  const hudHints = useHudHints(), showHints = touch || hudHints;
  const hold = (key: string) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); engine.current?.setInput(key, true); },
    onPointerUp: () => engine.current?.setInput(key, false),
    onPointerCancel: () => engine.current?.setInput(key, false),
    onLostPointerCapture: () => engine.current?.setInput(key, false),
  });
  const displayedObjective = mounted ? hud.vehicleSeat !== 0 ? hud.vehicle === 'car' ? 'V switch seat · E bail out · Speed risks injury' : 'V switch seat · E exit when landed' : hud.vehicle === 'car' ? 'W / S throttle · A / D steer · Space brake' : 'W / S cruise · A / D yaw · Space climb · Ctrl descend' : objectiveText;
  return <CastSession presentation={() => ({objective:displayedObjective,route:nextCheckpoint && destination ? 'To '+getWorldZone(destination).name+' via '+nextCheckpoint.name+' · '+distance(nextCheckpoint.position)+'m' : undefined,markers:mapMarkers,bounds:getRegion(scene.zone).bounds,canFight})} mode="expedition" session={0} hud={hud} engine={engine}><div className={`fps-game expedition-game ${fullscreen.immersive ? 'is-immersive' : ''}`} ref={stage} data-touch={touch ? 'on' : undefined} data-hud-hints={hudHints ? 'on' : 'off'}
    data-deployment-planning={planning || playing && !alive} data-arena-started={hud.arenaStarted} data-deployment-choice={hud.deployment?.choice} data-deployment-point={hud.deployment?.resolved ?? undefined}
    data-vehicle-view={hud.vehicleView} data-vehicle-personal-weapon={hud.vehiclePersonalWeapon} data-vehicle={hud.vehicle} data-vehicle-health={hud.vehicleHealth} data-vehicle-ammo={hud.vehicleAmmo} data-speed={hud.vehicleSpeed.toFixed(2)} data-altitude={hud.altitude.toFixed(2)} data-phase={hud.phase} data-pilot={hud.pilotEnabled || undefined} data-pointer-locked={hud.locked} data-zone={scene.zone} data-player-x={hud.x.toFixed(3)} data-player-z={hud.z.toFixed(3)}
    data-objective-hints={hud.objectiveHints} data-facility-count={hud.arena?.facilities?.sites.length ?? 0} data-health={hud.health.toFixed(1)} data-armor={hud.armor.toFixed(1)} data-alive={alive} data-loot-count={hud.fieldLoot?.length ?? 0} data-npc-count={hud.npcs?.length ?? 0} data-bot-count={hud.arena?.actors.filter(actor => actor.bot).length ?? 0} data-friendly-count={hud.arena?.actors.filter(actor => actor.bot && actor.faction === PLAYER_FACTION).length ?? 0}>
    {streaming && <StreamerDock />}
    <div className="viewport fps-viewport">
      <div className="world" ref={host} />
      <FpsDamageFeedback hud={hud} />
      {!debug && playing && !hud.pilotEnabled && (!touch || !alive && hud.deathRecap) && <PlayMenuButton compact={touch} onMenu={() => engine.current?.pause()} />}
      {loadoutOpen && <RespawnLoadoutSelector inventory={profile} selected={nextProfile} onSave={queueLoadout} onClose={() => setLoadoutOpen(false)} />}
      {(debug || fullscreen.notice || hud.message) && <p className="fps-message" role="status">{fullscreen.notice || hud.message || (touch ? 'The left stick moves, dragging the scene looks around, and holding FIRE keeps the aim correctable. The Menu button pauses you; the district stays active.' : 'Drag the scene to look on touchscreens. ESC opens the menu; the district remains active.')}</p>}
      <div className="fps-top"><span className="fps-badge"><span className="status-dot" /> {zone.name.toUpperCase()} / EXPEDITION</span><span className="expedition-wallet">{hud.credits.toLocaleString()} CR · {hud.tokens.toLocaleString()} TK</span><span className={`expedition-risk risk-${zone.risk}`}>{zone.risk.toUpperCase()} THREAT</span></div>
      {fullscreen.immersive && <div className="fps-immersive-hint">ESC · MENU & RELEASE MOUSE</div>}
      {fullscreen.immersive && !playing && <button className="fps-leave-screen" onClick={() => { void fullscreen.toggle(); }}><Minimize size={14} /> Exit fullscreen</button>}
      <FpsHudLayout hud={hud} history={debug && fullscreen.immersive} warming={hudWarming}>
        {hudUp && <>
          {(hud.sector || hud.sectorHeat) && <div className="expedition-sector" role="status"><span>LOCATION</span><strong>{hud.sector || zone.name}</strong>
            {hud.sectorHeat && <div className="expedition-heat" aria-label="Faction heat here">{[...SQUAD_FACTIONS].reverse().map(id =>
              <div key={id} data-faction={id}><small>{getArenaFaction(id)!.short}</small><i style={{ width: `${Math.round(hud.sectorHeat![id] * 100)}%`, background: getArenaFaction(id)!.accent }} /></div>)}</div>}</div>}
          <FpsMinimap zone={scene.zone} player={hud} markers={mapMarkers} facilities={hud.arena?.facilities?.sites} contactRange={hud.mapContactRange} mode="expedition" expanded={hud.mapExpanded} dangers={hud.mapDangers} jammed={hud.mapJammed} onToggle={() => engine.current?.toggleMap()} />
          <ProxyOperationHud hud={hud} engine={engine.current} />
        </>}
      </FpsHudLayout>
      <FpsCalloutWheel hud={hud} engine={engine.current} />
      <FpsUtilityPicker hud={hud} engine={engine.current} />
      {hud.pilotEnabled && playing && (!streaming || hud.pilotStatus.startsWith('Heading to ')) && <div className="fps-pilot-indicator">AI PILOT · {hud.pilotStatus}<span className="fps-hud-hint"> · ESC TO STOP</span></div>}
      {hudUp && <div className="fps-hud-set" data-warming={hudWarming || undefined} inert={hudWarming}>
        {alive && <button type="button" className="expedition-objective-toggle" aria-pressed={hud.objectiveHints} onClick={() => engine.current?.toggleObjectiveHints()}>{!touch && <kbd>H</kbd>} {hud.objectiveHints ? 'Hide objectives' : 'Show objectives'}</button>}
        {alive && hud.objectiveHints && !hud.mapExpanded && <div className="expedition-objective-markers" aria-label="Enemy facility directions">{hud.objectiveMarkers.map(marker => <div key={marker.id} className="expedition-objective-marker" data-objective-id={marker.id} data-edge={marker.edge} style={{ left: `${marker.x}%`, top: `${marker.y}%` }}>
          <span className="expedition-objective-arrow" style={marker.edge ? { transform: `rotate(${marker.bearing}deg)` } : undefined}>{marker.edge ? '↑' : '◆'}</span><strong>{marker.name}</strong><small>{marker.distance}m · CAPTURE / DESTROY</small>
        </div>)}</div>}
        {!touch && <span className="fps-capture-state fps-input-status" aria-label="Mouse capture status">{hud.pilotEnabled ? 'AI PILOT' : hud.locked ? 'MOUSE LOCKED' : 'DRAG TO LOOK'}</span>}
        <FpsVisionChip hud={hud} touch={touch} />
        {hud.hurt && <div className="fps-damage-overlay" aria-hidden="true" />}
        <FpsShield hud={hud} />
        <MerlionHud hud={hud} engine={engine.current} />
        {hud.cloudCover && <div className={`fps-cloud-overlay ${hud.cloudCover.kind}`} style={{ opacity: cloudOpacity(hud.cloudCover.amount, hud.vision?.on === true && hud.vision.kind === 'thermal') }} aria-hidden="true" />}
        {hud.incoming && <div className="fps-incoming">INCOMING · FIND COVER</div>}
        {hud.combatBanner && <div className={`fps-combat-banner ${hud.combatBanner.tone}`} role="status">{hud.combatBanner.text}</div>}
        {hud.hit && <div className="fps-hit-label">HIT −{hud.lastDamage}</div>}
        {hud.callout && <div className="fps-kill-callout" role="status"><span>ELIMINATION CHAIN ×{hud.chain}</span><strong>{hud.callout}</strong></div>}
        {!merlionOperating && (!mounted || hud.vehiclePersonalWeapon) && <FpsWeaponSlider hud={hud} names={equipment.weapons.map(w => w.name.split(' · ')[0])} canSwitch={canFight} onSwitch={family => engine.current?.switchWeapon(family)} />}
        {!merlionOperating && (!mounted || hud.vehiclePersonalWeapon) && <FpsWeaponHud hud={hud} weapon={weapon} canFight={canFight} onUtility={kind => engine.current?.useSelectedUtility(kind)} onPickRecovery={() => engine.current?.toggleRecoveryPicker()} onPickGrenade={() => engine.current?.toggleGrenadePicker()} onInspect={() => engine.current?.inspectWeapon()} onScopeZoom={direction => engine.current?.adjustScopeZoom(direction)} touch={touch} />}
        <FpsVehicleHud hud={hud} />
        <FpsFacilityHud hud={hud} engine={engine.current} touch={touch} />
        <FpsActionPrompt hud={hud} canFight={canFight} touch={touch} />
        {hud.interact && <div className="fps-interact-prompt">{showHints ? hud.interact : hud.interact.replace(/^E · /, '')}</div>}
        {hud.vehicleNotice && <div className="fps-vehicle-notice" role="status">{hud.vehicleNotice}</div>}
        {mounted && hud.vehicleCanFire && hud.vehicleAimVisible && <div className="fps-vehicle-reticle" aria-label="Vehicle gun impact point" style={{ left: `${hud.vehicleAimX}%`, top: `${hud.vehicleAimY}%` }}>⊕</div>}
        <div className={`fps-objective${mounted ? ' fps-hud-hint' : ''}`}>{displayedObjective}<small>{mounted ? hud.vehicle === 'car' ? 'Brake for a safe exit · Crew waits for a stop after driver bailout' : 'Driver dismounts with the crew · Land before exiting' : 'E near a cabinet to capture · Stay close with infantry advantage · H objectives · M control map'}</small></div>
        <FpsLootCard hud={hud} touch={touch} actions={touch && playing && alive && !hud.pilotEnabled && !mounted && !merlionOperating ? { take: () => engine.current?.interactLoot(), swap: hud.lootCard?.swap ? () => engine.current?.interactLoot('swap') : undefined } : undefined} />
        <div className="expedition-prompts" role="status">{hud.npcPrompt && <strong>{showHints ? hud.npcPrompt : hud.npcPrompt.replace(/^E · /, '')}</strong>}{hud.travelPrompt && <strong>{showHints ? hud.travelPrompt : hud.travelPrompt.replace(/^T · /, '')}</strong>}{hud.lootNotice && <span>{hud.lootNotice}</span>}</div>
        <div className="expedition-route-hud">{nextCheckpoint && <strong>ROUTE TO {getWorldZone(destination!).name.toUpperCase()}</strong>}{(nextCheckpoint ? [nextCheckpoint] : touch ? nearestGateways.slice(0, 2) : gateways).map(gateway => <span key={gateway.id}>{getWorldZone(gateway.to).name}{gateway.kind === 'ferry' ? ' · Bumboat' : ''} <b>{distance(gateway.position)}m</b></span>)}</div>
      </div>}
      {playing && !alive && hud.deathRecap && <DeathRecap recap={hud.deathRecap} respawnIn={hud.arenaSelf?.respawnIn ?? 0} touch={touch} onSkip={() => engine.current?.skipDeathScene()} onMenu={() => engine.current?.pause()} />}
      {playing && !alive && !hud.deathRecap && hud.respawn && <ExpeditionRespawn view={hud.respawn} seconds={hud.arenaSelf?.respawnIn ?? 0}
          onLoadout={openLoadout} onMenu={() => engine.current?.pause()} onChoose={id => engine.current?.chooseRespawn(id)}
          onZoom={factor => engine.current?.zoomDeployment(factor)} onResetView={() => engine.current?.resetDeploymentView()}
          onAutomatic={checked => { autoRespawn.current = checked; engine.current?.setAutoRespawn(checked); }} />}
      {touch && !hud.pilotEnabled && (playing && alive || physicalCrossing && hud.phase === 'loading') && <TouchControls hud={hud} engine={engine.current} mode="expedition" crossing={physicalCrossing && hud.phase === 'loading'} onMenu={() => engine.current?.pause()} />}
      {(deploying || playing && alive && hud.deploymentBriefing) && <DeploymentOverlay location={zone.name} intro={hud.deploymentIntro} briefing={hud.deploymentBriefing} clock={() => engine.current?.deploymentBriefingTime() ?? null}>
        {deploying && <div className="expedition-intro-actions"><button onClick={() => engine.current?.pause()}>Menu</button><button onClick={() => engine.current?.skipDeployment()}>Skip intro{!touch && <kbd>SPACE</kbd>}</button></div>}
      </DeploymentOverlay>}
      {planning && <ExpeditionDeployment zone={scene.zone} deployment={hud.deployment} disabled={suspended} onChoose={id => engine.current?.chooseDeployment(id)} onZoom={factor => engine.current?.zoomDeployment(factor)} onResetView={() => engine.current?.resetDeploymentView()}>
        <button data-ai-action="enter-district" data-ai-kind="start" className="primary-button" disabled={suspended} onClick={() => { enter(); }}><Play size={16} />Enter district<ArrowRight size={16} /></button>
        <details className="deployment-settings" open={briefingOpen} onToggle={event => setBriefingOpen(event.currentTarget.open)}><summary>Briefing &amp; settings</summary><div className="deployment-settings-panel" role="dialog" aria-label="Briefing and settings">
          <header className="deployment-settings-head"><strong>Briefing &amp; settings</strong><button type="button" className="deployment-settings-close" aria-label="Close briefing and settings" title="Close (Esc)" onClick={() => setBriefingOpen(false)}><X size={16} /></button></header>
          <p>{zone.description}</p><p>Capture enemy equipment intact, destroy it, or rebuild ruined sites. Command posts reinforce infantry; garages and helipads replace vehicles.</p><EnvironmentControls />
          {debug ? <><FpsDebugPanel hud={hud} engine={engine.current} /><div className="fps-player-tools"><ReloadStyleToggle /></div><FpsPilotPanel hud={hud} engine={engine.current} suspended={suspended} /></> : <FpsPlayerTools hud={hud} engine={engine.current} immersive={fullscreen.immersive} onFullscreen={() => { void fullscreen.toggle(); }} />}
        </div></details>
        <button className="deployment-leave" onClick={onBackToDistricts ?? onExit}>Back to districts</button>
        {hud.message && <p className="fps-capture-error" role="alert">{hud.message}</p>}
      </ExpeditionDeployment>}
      {physicalCrossing && <FpsDistrictCrossing key={scene.revision} name={zone.name} phase={hud.phase} />}
      {!playing && !deploying && !planning && !(physicalCrossing && hud.phase === 'loading') && <PlayPanel label={hud.phase === 'paused' ? 'Open World menu' : 'Open World'}
        paused={hud.phase === 'paused'} navigation={nav} debug={debug}
        primary={<button data-ai-action="enter-game" data-ai-kind="start" className={`primary-button${hud.phase === 'paused' ? ' pause-resume' : ''}`} disabled={hud.phase === 'loading' || suspended} onClick={() => { if (hud.phase === 'error') { setScene(current => ({ ...current, revision: current.revision + 1 })); return; } enter(); }}><Play size={16} />{hud.phase === 'loading' ? 'Loading…' : hud.phase === 'error' ? 'Retry district' : hud.phase === 'paused' ? 'Resume expedition' : 'Enter district'}<ArrowRight size={17} /></button>}
        details={<>
        {debug ? <>
          <FpsDebugPanel hud={hud} engine={engine.current} /><div className="fps-player-tools"><ReloadStyleToggle /></div>
          <FpsRadioVoice hud={hud} engine={engine.current} />
          <FpsPilotPanel hud={hud} engine={engine.current} suspended={suspended} />
        </> : <FpsPlayerTools hud={hud} engine={engine.current} immersive={fullscreen.immersive} onFullscreen={() => { void fullscreen.toggle(); }} />}
        <button type="button" data-ai-action="choose-loadout" data-ai-kind="navigate" className="respawn-loadout-trigger" onClick={openLoadout}>Choose next respawn loadout</button>
        <EnvironmentControls />
        {!nav && <button className="fps-shop-link" onClick={onExit}>{debug ? 'Leave expedition →' : 'Leave to menu →'}</button>}
        <FpsControlGuide debug={debug}><span><kbd>WASD</kbd> Move</span><span><kbd>Shift</kbd> Sprint</span><span><kbd>Ctrl / C</kbd> Hold / toggle crouch</span><span><kbd>Sprint + C</kbd> Slide</span><span><kbd>Sprint + Z</kbd> Dive</span><span><kbd>Space</kbd> at cover: climb / vault</span><span><kbd>Z</kbd> Prone / mount</span><span><kbd>LMB</kbd> Fire</span><span><kbd>Q / RMB</kbd> Toggle / hold aim</span><span><kbd>R</kbd> Reload</span><span><kbd>K</kbd> Inspect weapon</span><span><kbd>E</kbd> Collect / talk / enter / exit vehicle</span><span><kbd>I</kbd> Swap armor inserts</span><span><kbd>V</kbd> Knife · hold to keep it out / switch seat</span><span><kbd>C</kbd> Vehicle view</span><span><kbd>Space / Ctrl</kbd> Fly up / down</span><span><kbd>F / G</kbd> Recovery / combat · tap to use, hold to choose</span><span><kbd>H</kbd> Objective hints</span><span><kbd>M</kbd> Control map</span><span><kbd>Y</kbd> Callouts</span>{equipment.vision && <span><kbd>N</kbd> {visionKeyLabel(equipment.vision.spec)}</span>}{equipment.weapons.some(weapon => hasLaser(weapon.accessories)) && <span><kbd>B</kbd> Laser</span>}{equipment.weapons.some(weapon => hasLight(weapon.accessories)) && <span><kbd>L</kbd> Weapon light</span>}{equipment.weapons.some(weapon => weapon.accessories?.offsetDot) && <span><kbd>X</kbd> Offset dot</span>}<span><kbd>T</kbd> Travel</span></FpsControlGuide>
        {debug && <small className="fps-touch-note">{touch ? 'Thumb controls appear once you enter the district. ' : ''}Field equipment lasts for this expedition. Your permanent Armory stays saved.</small>}
        </>}>
        <span className="eyebrow">SOLO EXPEDITION / {zone.risk.toUpperCase()} THREAT</span>
        <h2>{hud.phase === 'loading' ? `Entering ${zone.name}.` : hud.phase === 'error' ? 'District unavailable.' : hud.phase === 'paused' ? 'Open World menu.' : `Welcome to ${zone.name}.`}</h2>
        <p>{hud.phase === 'loading' ? 'Preparing the district, its patrols and supplies.' : hud.phase === 'error' ? hud.message : hud.phase === 'paused' ? hud.arenaStarted ? 'Your controls are paused. Patrols remain active while the menu is open.' : 'Deployment is on hold. Resume when you are ready.' : `${zone.description} Capture enemy equipment intact, destroy it, or build at ruined sites. Command posts reinforce infantry; garages and helipads replace vehicles. Approach a cabinet and use E or tap its action. Press H for enemy facility beacons, names and distances. Open M for facility control and routes.`}</p>
        {hud.arena?.proxies && <p>Personal proxy favor · Freedom Force {hud.arena.proxies.favor['freedom-force']} · Collective Corps {hud.arena.proxies.favor['collective-cops']}. Favor lasts this expedition, including district travel. Look for tracked prototype cargo on the map.</p>}
        {!['loading', 'error'].includes(hud.phase) && <p className="fps-armor-note">{equipment.rigName} · {equipment.plateName}<br />{BATTLEFIELD_POPULATIONS[DEFAULT_BATTLEFIELD_SIZE].mercenaries} opposing troops · {BATTLEFIELD_POPULATIONS[DEFAULT_BATTLEFIELD_SIZE]['armed-forces']} allied troops · 7 capture locations · No match timer</p>}
        {hud.message && hud.phase !== 'error' && <p className="fps-capture-error" role="alert">{hud.message}</p>}
      </PlayPanel>}
    </div>
    {debug && <>
    <div className="experience-toolbar fps-toolbar"><div className="experience-title"><span className="mode-icon"><Compass size={22} /></span><div><h3>{zone.name} · expedition</h3><p>Connected districts · Random supplies · Solo survival</p></div></div><div className="toolbar-actions">
      <button className="session-button" aria-label={fullscreen.immersive ? 'Exit expedition fullscreen' : 'Fullscreen expedition'} onClick={() => { void fullscreen.toggle(); }}>{fullscreen.immersive ? <Minimize size={16} /> : <Maximize size={16} />} Fullscreen</button>
      <button className="session-button" disabled={['loading', 'error'].includes(hud.phase) || suspended} onClick={() => playing || deploying ? engine.current?.pause() : engine.current?.start()}>{playing || deploying ? <Pause size={15} /> : <Play size={15} />}{playing || deploying ? 'Menu' : 'Resume'}</button>
    </div></div>
    {!fullscreen.immersive && <FpsCommsLog entries={hud.comms} />}
    <FpsRadioVoice hud={hud} engine={engine.current} />
    <FpsPilotPanel hud={hud} engine={engine.current} suspended={suspended} />
    <div className="fps-loadout" aria-label="Field loadout">{equipment.carriedFamilies.map((index, slot) => { const item = equipment.weapons[index]; return <button key={index} disabled={!canFight} aria-pressed={index === hud.weapon} onClick={() => engine.current?.switchWeapon(index)}><kbd>{slot + 1}</kbd><span>{item.name}<small>{item.role}</small></span><span className="fps-selected">{index === hud.weapon ? 'EQUIPPED' : 'EQUIP'}</span></button>; })}</div>
    <div className="fps-inputs" aria-label="Expedition touch controls">
      <div className="fps-dpad">{(['a', 'w', 's', 'd'] as const).map((key, index) => { const Icon = [ArrowLeft, ArrowUp, ArrowDown, ArrowRight][index]; return <button key={key} disabled={!canFight} aria-label={`Expedition ${['left', 'forward', 'backward', 'right'][index]}`} {...hold(key)}><Icon size={18} /></button>; })}</div>
      <button disabled={!canFight} {...hold('shift')}>Sprint</button><button disabled={!canFight} {...(mounted ? hold(' ') : { onClick: () => engine.current?.jump() })}>{mounted ? hud.vehicle === 'car' ? 'Brake' : 'Climb' : 'Jump'}</button>{mounted && hud.vehicle === 'helicopter' && <button disabled={!canFight} {...hold('c')}>Descend</button>}<button disabled={!canFight || !hud.interact} onClick={() => engine.current?.interactVehicle()}>{mounted ? 'Exit vehicle' : 'Board vehicle'}</button>{mounted && <><button disabled={!canFight} onClick={() => engine.current?.switchVehicleSeat()}>Switch seat</button><button disabled={!canFight} onClick={() => engine.current?.toggleVehicleView()}>Switch view</button></>}<button disabled={!canFight} onClick={() => engine.current?.reload()}>Reload</button><button disabled={!canFight} title="Toggle aim (Q)" aria-pressed={hud.aiming} onClick={() => engine.current?.toggleAim()}>Aim</button><button disabled={!canFight || !hud.lootPrompt || !!hud.lootCard?.blocked} onClick={() => engine.current?.interactLoot()}>{hud.lootCard?.action ?? 'Pick up'} · E</button>{hud.lootCard?.swap && <button disabled={!canFight} onClick={() => engine.current?.interactLoot('swap')}>Swap inserts · I</button>}<button disabled={!canFight || !hud.npcPrompt} onClick={() => engine.current?.interactNpc()}>Interact · N</button><button disabled={!canFight || !hud.travelPrompt} onClick={() => engine.current?.travelZone()}>Travel · T</button><button className="fps-fire-button" disabled={!canFight || mounted && !hud.vehiclePersonalWeapon && (!hud.vehicleCanFire || hud.vehicleAmmo === 0)} {...hold('fire')}>Fire</button>
    </div>
    <div className="expedition-intel">
      <section><h3>District network</h3><div className="expedition-network">{WORLD_ZONES.map(item => <div key={item.id} className={item.id === scene.zone ? 'current' : ''}><strong>{item.name}</strong><span className={`risk-${item.risk}`}>{item.risk} threat · Tier {item.lootTier}</span>{item.id === scene.zone && <small>YOU ARE HERE</small>}</div>)}</div><p>Queenstown ↔ Raffles Place ↔ Marina Bay</p><p>Raffles is the contested CBD: stronger patrols, better odds of elite weapons.</p></section>
      <section><h3>District crossings</h3>{destination && <p className="expedition-planned-route" role="status">{scene.zone === destination ? `You are in ${zone.name}.` : `Planned route: ${[zone.name, ...plannedRoute.map(step => getWorldZone(step.to).name)].join(" → ")}`}</p>}{gateways.map(gateway => <p key={gateway.id}><strong>{getWorldZone(gateway.to).name} · {distance(gateway.position)}m</strong><br /><span>{worldGatewayAction(gateway)}. {gateway.border ? 'Walk through the covered pedestrian crossing at the map edge.' : <>Head to X {gateway.position.x}, Z {gateway.position.z}. Press T within 4m{gateway.kind === 'ferry' ? ' while on foot. The game crossing is free.' : '.'}</>}</span></p>)}<small>Your position: X {Math.round(hud.x)}, Z {Math.round(hud.z)}</small></section>
      <section><h3>Local contacts &amp; supplies</h3>{nearbyNpcs.map(npc => <p key={npc.id}><strong>{npc.name} · {distance(npc)}m</strong><br /><span>{npc.interaction.kind === 'vendor' ? `${itemById(npc.interaction.catalogId)?.name} · ${npc.interaction.price} ${npc.interaction.currency === 'tokens' ? 'TK' : 'CR'}` : `${npc.role} · Talk`}</span></p>)}{nearbyLoot.length ? nearbyLoot.map(item => <p key={item.id}><strong>{item.name} · {distance(item)}m</strong><br /><span>{item.tier.toUpperCase()} · X {Math.round(item.x)}, Z {Math.round(item.z)}{(item.y ?? 0) > 0 ? ` · Upper level +${Math.round(item.y!)}m` : ''}</span></p>) : <p>{hud.phase === 'loading' ? 'Scanning the district…' : 'No random supplies remain nearby.'}</p>}<small>NPC interactions are additional to random loot. Press N near a local contact; look at supplies on your level and press E.</small></section>
    </div>
    <div className="expedition-footer"><span>Field gear is temporary · Armory purchases stay saved</span><button onClick={onExit}>Leave expedition <ArrowRight size={14} /></button></div>
    </>}
  </div></CastSession>;
}
