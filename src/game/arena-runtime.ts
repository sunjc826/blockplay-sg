import { cellarFloor, deepestFloor } from './region-collision';
import { isBotHabit } from './bot-manners';
import { takeAllSteps, type Steps } from './district-standby';
import { shownTube, type TubeGeneration } from './bot-night';
import { tubesWorn } from './night-tubes';
import { validRangeView } from './range-host';
import type { RangeDrillId } from './range-drills';
import { namedBotLook } from './bot-looks';
import { castName, heardFrom, kiteMark, kiteOperator } from './kite-operators';
import { validCommander } from './commander-arrival';
import { STAR_GOLD } from './bot-talent';
import { validSecondWind } from './second-wind';
import { isUtility, UTILITY_TIMER_LIMIT } from './utility-recharge';
import { validArenaHorse, RIDER_EYE } from './horse-mount';
import { buildWhiteHorse } from './mobility-models';
import { disposeModel } from './armory-visuals';
import { validLevolutionSnapshot } from './levolution';
import { MAX_MATCH_ARMOR_DROPS, validMatchArmorDrop, validMatchArmorPickup } from './match-recovery';
import { validScoreSnapshot } from './match-score';
import { isStreakId, validStreakSnapshot, type StreakId } from './match-streaks';
import { isCentralWeapon, MAX_MATCH_DROPS, validMatchDrop, validMatchPickup } from './match-weapon-drops';
import { LADDER_RULES, validLadderPlace } from './weapon-ladder';
import { STOCK_RULES, isHeavy, isStockKind, stockRules, validStockSnapshot, type StockKind } from './stock-take';
import { HARDPOINT_RULES, validHardpointSnapshot } from './hardpoint';
import { OVERTIME, TDM_RULES, matchRules, teamFaction, type HardpointAreaId } from './arena-match';
import { looksLikeSlide } from './fps-slide';
import { looksLikeDive } from './fps-dive';
import { getBuildingLifts } from './building-lifts';
import { validMerlionState, validMerlionAction, type MerlionAction } from './merlion-gameplay';
import { SWIMMING } from './swimming';
import { isDragonBoat, MARINA_WATER } from './marina-water';
import { isVehicleKind, VEHICLE_KINDS } from './vehicle-rules';
import { validVehicleImpact } from './vehicle-impact';
import { validProxySnapshot, type ProxyAction } from './proxy-operations';
import { applyRespawnLoadout, type RespawnLoadoutSelection } from './respawn-loadout';
import { createParachute } from './parachute-model';
import { BAILOUT_ROLL_SECONDS } from './bailout-roll';
import { validAircrewRole, aircrewPoint, helicopterCrew, rifleSeat } from './helicopter-crew';
import { validReinforcementClocks } from './naval-landings';
import { validTransport } from './combat-transports';
import { validRaiderBounty } from './combat-rewards';
import { MAX_CONFIRMED_IMPACTS, IMPACT_LIFETIME } from './confirmed-impacts';
import { flinchStrength } from './fps-flinch';
import { createSceneCover } from './scene-cover';
import type { SimClient } from './sim-client';
import { validGrenadeConditions } from './grenade-effects';
import { MAX_GRENADES, MAX_GRENADE_EVENTS, validLiveGrenade, validGrenadeEvent, validThrowGrenade, type ThrowGrenade } from './grenade-system';
import { validLiveProps } from './live-props';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createVerticalMovement } from './vertical-movement';
import { STOCK_SIZE, type StockModels } from './stock-models';
import { createCharacterRig, hashString, type CharacterCarry, type CharacterDrive, type CharacterLook, type CharacterRig, type HeldGun } from './character-rig';
import { DEFAULT_VARIANTS } from './weapon-family-ids';
import type { FigureGuns } from './figure-guns';
import { arenaCharacterLook, arenaRoleColor } from './character-looks';
import { figureTemplateOrLoad, preloadFigureModels } from './character-models';
import { OVERKILL_FROM, OVERKILL_LIMIT, overkillThrow, overkillTier } from './overkill';
import { createOverkillEffects } from './overkill-effects';
import { getArenaFaction, isProxyFaction, PLAYER_FACTION } from './arena-factions';
import { MARINA_BOUNDS } from './marina-collision';
import { PRONE_EYE_HEIGHT } from './fps-stance';
import { validVehicleControls, seatPoint } from './vehicle-seats';
import { VEHICLE_COMBAT } from './vehicle-combat';
import type { VehicleKind, VehicleSpawn, VehicleState } from './vehicle-rules';
import { FPS_WEAPONS, validWeaponIndex } from './fps-rules';
import { MAX_WEAPON_RANGE, weaponRange } from './weapon-range';
import * as THREE from 'three';
import { ARENA_DURATION, ARENA_PLAYER_RESPAWN_SECONDS, createArena, MAX_ARENA_ACTORS, MAX_ARENA_BARKS, MAX_ARENA_ROUNDS, SPAWN_SHIELD_SECONDS, type ArenaActor, type ArenaBark, type ArenaEnvironment, type ArenaFeed, type ArenaInput, type ArenaPoint, type ArenaRaiderState, type ArenaShot, type ArenaSnapshot, type ArenaVitals, type ArenaVehicleOptions, MAX_PASSES } from './arena-rules';
import { spendRentalTime, createProfile, resolveLoadout, restoreProfile, restoreFieldProfile, type ArmoryProfile, type ResolvedLoadout } from './armory-state';
import type { LanSession } from './lan-peer';
import { getArenaRole } from './arena-roles';
import { MAX_COMBAT_EVENTS, validCombatEvent, type CombatPlane } from './combat-events';
import { BARK_EVENTS, BARK_RANGE } from './npc-barks';
import { getPlayerCallout } from './player-callouts';
import { validGesture } from './gestures';
import { hostile } from './arena-factions';
import type { Obstacle } from './marina-collision';
import { FOOD_EFFECTS, type FoodEffectKind } from './food-effects';
import { createInputReconciliation } from './input-reconciliation';
import { createActorPresentation } from './actor-presentation';
import { validFacilitySnapshot } from './facilities';
import { getBotDifficulty } from './bot-difficulty-setting';
import type { WeatherId } from './world-events';

export interface ArenaRuntimeFrame {
  snapshot: ArenaSnapshot | null; self: ArenaActor | null; connected: boolean; started: boolean;
  hit: ArenaShot | null; feed: ArenaFeed[]; spawn: boolean; vehicleNotice?: string; correction?: ArenaPoint; hardCorrection?: boolean;
  /** Barks and callouts said since the last frame, ours included. */
  barks: ArenaBark[];
}
export interface ArenaRuntimeOptions {
  /** True while the player wants less motion: bodies then only ever fall where they stand. */
  reducedEffects?: () => boolean;
  /** New figures stood in the scene this frame, before they are first drawn. */
  onFiguresAdded?: () => void;
  /** Figures made in one frame at most, the nearest first: for a district entered in the middle of play. All at once without it. */
  figuresPerFrame?: number;
  /**
   * How often to pose the figure standing at this point: `FIGURE_POSE.full`
   * every frame, `half` every other frame, `none` not at all (its clocks still
   * run). Without it, every figure is posed every frame.
   */
  figureDetail?: (at: THREE.Vector3) => FigurePose;
  /** The real guns figures are given to hold; without it they keep the plain one they are built with. */
  guns?: Pick<FigureGuns, 'find' | 'work' | 'size'> & { far(at: THREE.Vector3): boolean };
  /** Somebody else fired: `muzzle` is the end of their barrel, posed. Whoever draws it answers true, and the plain flash stays off. */
  onShot?: (muzzle: THREE.Object3D, actor: ArenaActor) => boolean;
  /** What there is to carry in Stock take, for the figures carrying it. */
  stock?: StockModels;
  scene: THREE.Scene; obstacles: readonly Obstacle[]; session: LanSession;
  profile?: ArmoryProfile; botCount: number; composition?: string;
  /** A match link's difficulty for a solo match, in place of the saved setting. */
  difficulty?: import('./bot-difficulty').BotDifficulty;
  environment?: ArenaEnvironment; vehicles?: ArenaVehicleOptions; initialVitals?: Partial<ArenaVitals>;
  /** A simulation hosted on another thread (sim-client.ts), in place of one built here. Solo games and hosts; a guest has none. */
  remote?: SimClient;
}
export const FIGURE_POSE = { none: 0, half: 1, full: 2 } as const;
export type FigurePose = typeof FIGURE_POSE[keyof typeof FIGURE_POSE];
/** After this long unposed, a figure is posed a few extra times on its first frame back, so it doesn't drift in from its old pose. */
const FIGURE_SETTLE_AFTER = .25;
/** Seconds a hosted simulation's figures trail its 20 Hz states by, to move smoothly between them. */
const REMOTE_PRESENTATION_DELAY = .075;
/** A hosted simulation's word on who crosses with a vehicle is acted on within this long, or asked for again. */
const CROSSING_ANSWER_MS = 500;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const RAIDER_STATES: readonly ArenaRaiderState[] = ['landing', 'landed', 'inbound', 'orbit', 'leaving', 'cruise', 'lock', 'dive', 'down', 'wreck', 'exploded'];
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function validArenaInput(value: unknown): value is ArenaInput {
  return object(value) && ['x', 'y', 'z', 'yaw', 'pitch'].every(key => finite(value[key])) &&
    validWeaponIndex(value.weapon) && typeof value.playing === 'boolean' &&
    (value.reloading === undefined || typeof value.reloading === 'boolean') &&
    (value.liftOffset === undefined || finite(value.liftOffset) && value.liftOffset>=.5 && value.liftOffset<=2.75) &&
    (value.waterFire === undefined || typeof value.waterFire==='boolean') &&
    (value.against === undefined || typeof value.against === 'string' && value.against.length <= 80) &&
    (value.horse === undefined || validArenaHorse(value.horse)) &&
    (value.prone === undefined || typeof value.prone === 'boolean') &&
    (value.aiming === undefined || typeof value.aiming === 'boolean') &&
    (value.knife === undefined || typeof value.knife === 'boolean') &&
    (value.letGo === undefined || value.letGo === true) &&
    (value.supply === undefined || finite(value.supply) && value.supply >= 0 && value.supply <= 1) &&
    (value.vehicleControls === undefined || validVehicleControls(value.vehicleControls));
}
export function validArenaSnapshot(value: unknown, environment?: ArenaEnvironment): value is ArenaSnapshot {
  if (object(value) && value.reinforcementClocks !== undefined && !validReinforcementClocks(value.reinforcementClocks)) return false;
  if (object(value) && value.proxies !== undefined && (!environment?.proxies || !validProxySnapshot(value.proxies))) return false;
  if (object(value) && value.merlion !== undefined && !validMerlionState(value.merlion)) return false;
  if (object(value) && value.levolution !== undefined && (!environment?.levolution || !finite(value.elapsed) || !validLevolutionSnapshot(value.levolution, environment.levolution.events, value.elapsed))) return false;
  if (object(value) && value.facilities !== undefined && !validFacilitySnapshot(value.facilities)) return false;
  if (!object(value) || value.type !== 'arena-snapshot' || !finite(value.tick) || value.tick < 0 || !finite(value.elapsed) || value.elapsed < 0 || value.elapsed > (value.overtime === true ? OVERTIME.seconds : 0) + (environment?.endless ? 1e9 : environment?.hardpoint ? HARDPOINT_RULES.duration : environment?.stockTake ? stockRules(environment.stockTake.area).duration : environment?.teamDeathmatch ? matchRules(environment.teamDeathmatch).duration : environment?.ladder ? LADDER_RULES.duration : matchRules(environment?.freeForAll).ffaDuration + 1) ||
    typeof value.finished !== 'boolean' || typeof value.winner !== 'string' || value.winner.length > 80 || !Array.isArray(value.actors) || value.actors.length > MAX_ARENA_ACTORS || !Array.isArray(value.feed) || value.feed.length > 8) return false;
  if (object(value) && value.range !== undefined && !validRangeView(value.range, environment?.range)) return false;
  if (object(value) && value.props !== undefined && !validLiveProps(value.props, environment?.liveProps ?? [], value.elapsed as number)) return false;
  const tdm=environment?.teamDeathmatch, teamArea=tdm??environment?.hardpoint?.area??environment?.stockTake?.area;
  if (environment?.freeForAll ? !object(value.freeForAll) || value.freeForAll.area!==environment.freeForAll.id || value.freeForAll.ladder!==environment.ladder : value.freeForAll!==undefined) return false;
  if(environment?.freeForAll && (value.facilities || value.vehicles || value.transports || value.heat || value.reinforcementClocks || value.proxies)) return false;
  if(tdm) {
    const state=value.teamDeathmatch;
    if(!object(state)||state.area!==tdm.id||!object(state.scores)||!['alpha','bravo'].every(t=>Number.isInteger((state.scores as Record<string,unknown>)[t]) && Number((state.scores as Record<string,unknown>)[t])>=0 && Number((state.scores as Record<string,unknown>)[t])<=matchRules(tdm).scoreLimit))return false;
  } else if(value.teamDeathmatch!==undefined)return false;
  if(teamArea) {
    if(value.actors.length!==matchRules(teamArea).teamSize*2 || value.facilities || value.vehicles || value.transports || value.heat || value.reinforcementClocks || value.proxies)return false;
    for(const team of ['alpha','bravo'])if(value.actors.filter(a=>object(a)&&a.team===team).length!==matchRules(teamArea).teamSize)return false;
  }
  const matchDuration = environment?.hardpoint ? HARDPOINT_RULES.duration : environment?.stockTake ? stockRules(environment.stockTake.area).duration : tdm ? matchRules(tdm).duration : environment?.ladder ? LADDER_RULES.duration : environment?.freeForAll ? matchRules(environment.freeForAll).ffaDuration : ARENA_DURATION;
  if (value.overtime !== undefined && (value.overtime !== true || environment?.endless || environment?.passive || value.elapsed < matchDuration - 1e-6)) return false;
  if (value.weaponDrops !== undefined && (environment?.endless || !Array.isArray(value.weaponDrops) || value.weaponDrops.length > MAX_MATCH_DROPS
    || !value.weaponDrops.every(d => validMatchDrop(d, value.elapsed as number, matchDuration)
      && d.x >= (environment?.bounds.minX ?? -500) && d.x <= (environment?.bounds.maxX ?? 500)
      && d.z >= (environment?.bounds.minZ ?? -500) && d.z <= (environment?.bounds.maxZ ?? 500))
    || new Set(value.weaponDrops.map(d => d.id)).size !== value.weaponDrops.length)) return false;
  if (value.armorDrops !== undefined && (environment?.endless || !Array.isArray(value.armorDrops) || value.armorDrops.length > MAX_MATCH_ARMOR_DROPS
    || !value.armorDrops.every(d => validMatchArmorDrop(d, value.elapsed as number)
      && d.x >= (environment?.bounds.minX ?? -500) && d.x <= (environment?.bounds.maxX ?? 500)
      && d.z >= (environment?.bounds.minZ ?? -500) && d.z <= (environment?.bounds.maxZ ?? 500))
    || new Set(value.armorDrops.map(d => d.id)).size !== value.armorDrops.length)) return false;
  const ids = new Set<string>();
  for (const actor of value.actors) {
    if (!object(actor) || (actor.centralAward !== undefined && (environment?.endless || !isCentralWeapon(actor.centralAward))) || (actor.armorPickup !== undefined && (environment?.endless || actor.bot || !validMatchArmorPickup(actor.armorPickup))) || (actor.weaponPickup !== undefined && (environment?.endless || actor.bot || !validMatchPickup(actor.weaponPickup, environment?.ladder))) || typeof actor.id !== 'string' || actor.id.length > 100 || ids.has(actor.id) || typeof actor.name !== 'string' || actor.name.length > 24 ||
      !['x', 'y', 'z', 'yaw', 'pitch', 'health', 'armor', 'kills', 'deaths', 'respawnIn', 'shots', 'weapon'].every(key => finite(actor[key])) ||
      (environment?.freeForAll ? actor.freeForAll!==true : actor.freeForAll!==undefined) || (environment?.ladder ? !validLadderPlace(actor.ladder) : actor.ladder!==undefined) ||
      (actor.utilityReadyAt !== undefined && (!object(actor.utilityReadyAt) || Object.entries(actor.utilityReadyAt).some(([key, at]) => !isUtility(key) || !finite(at) || at < 0 || at > Number(value.elapsed) + UTILITY_TIMER_LIMIT + 1))) ||
      (actor.controlSeconds!==undefined && (!environment?.hardpoint || !finite(actor.controlSeconds) || actor.controlSeconds<0 || actor.controlSeconds>HARDPOINT_RULES.duration)) ||
      (teamArea ? !['alpha','bravo'].includes(String(actor.team)) || actor.faction!==teamFaction(actor.team as 'alpha'|'bravo',environment?.story) : actor.team!==undefined) || actor.exercise!==(teamArea && environment?.story==='war-games' ? true : undefined) ||
      (isProxyFaction(String(actor.faction)) && (actor.proxyOperation === undefined || actor.proxyTargets === undefined)) ||
      (actor.proxyOperation !== undefined && (!environment?.proxies || !actor.bot || !['freedom-force','collective-cops'].includes(String(actor.faction)) || typeof actor.proxyOperation !== 'string' || actor.proxyOperation !== (value.proxies as import('./proxy-operations').ProxySnapshot)?.operation?.id)) ||
      (actor.proxyTargets !== undefined && (actor.proxyOperation === undefined || !Array.isArray(actor.proxyTargets) || actor.proxyTargets.length > 64 || !actor.proxyTargets.every(id => typeof id === 'string' && id.length <= 100))) ||
      (actor.rentalTimeMs !== undefined && (!finite(actor.rentalTimeMs) || actor.rentalTimeMs < 0)) ||
      (actor.lift !== undefined && (typeof actor.lift !== 'string' || actor.lift.length>80)) ||
      (actor.squad !== undefined && (typeof actor.squad !== 'string' || actor.squad.length > 100)) ||
      (actor.objective !== undefined && (typeof actor.objective !== 'string' || actor.objective.length > 100)) ||
      (actor.duty !== undefined && (!actor.bot || typeof actor.duty !== 'string' || !['attack','sentry','patrol','respond','investigate'].includes(actor.duty))) ||
      (actor.patrolSector !== undefined && (!actor.bot || typeof actor.patrolSector !== 'string' || actor.patrolSector.length > 100)) ||
      (actor.aircrew !== undefined && (!validAircrewRole(actor.aircrew) || typeof actor.transport !== 'string' || !actor.bot)) ||
      (actor.transport !== undefined && (typeof actor.transport !== 'string' || actor.transport.length > 100)) ||
      (actor.parachuting !== undefined && (actor.parachuting !== true || !actor.bot || !actor.alive || actor.transport !== undefined || actor.vehicle !== undefined)) ||
      (actor.merlionSupply!==undefined && !(object(actor.merlionSupply)&&Number.isInteger(actor.merlionSupply.serial)&&(actor.merlionSupply.serial as number)>0&&(actor.merlionSupply.serial as number)<1e7&&validWeaponIndex(actor.merlionSupply.family))) ||
      (actor.secondWind !== undefined && !validSecondWind(actor.secondWind)) ||
      (actor.swimming !== undefined && (actor.swimming!==true || actor.vehicle!==undefined || actor.transport!==undefined || actor.prone===true || (actor.y as number)>SWIMMING.eyeHeight+.01)) ||
      (actor.horse !== undefined && !validArenaHorse(actor.horse)) ||
      (actor.prone !== undefined && typeof actor.prone !== 'boolean') || (actor.aiming !== undefined && actor.aiming !== true) || (actor.scent !== undefined && actor.scent !== true) ||
      (actor.bailoutAt !== undefined && !(finite(actor.bailoutAt) && actor.bailoutAt >= 0 && actor.bailoutAt <= value.elapsed && actor.alive && !actor.vehicle)) ||
      (actor.ground !== undefined && !(finite(actor.ground) && actor.ground >= -50 && actor.ground <= (actor.transport ? 405 : 124))) ||
      (actor.healing !== undefined && !(finite(actor.healing) && actor.healing >= 0 && actor.healing <= 1)) ||
      (actor.overkill !== undefined && !validOverkill(actor.overkill)) ||
      (actor.conditions !== undefined && !validGrenadeConditions(actor.conditions)) || (actor.grenade !== undefined && !['grenade-frag', 'grenade-smoke'].includes(String(actor.grenade))) || (actor.markedBy !== undefined && (!Array.isArray(actor.markedBy) || actor.markedBy.length > 8 || !actor.markedBy.every(id => typeof id === 'string' && id.length <= 100))) || (actor.food !== undefined && !validMeals(actor.food)) || (actor.ahMaSaves !== undefined && !(Number.isInteger(actor.ahMaSaves) && (actor.ahMaSaves as number) >= 0)) ||
      (actor.rank !== undefined && !(Number.isInteger(actor.rank) && (actor.rank as number) >= 1 && (actor.rank as number) <= 3)) ||
      (actor.talent !== undefined && !(Number.isInteger(actor.talent) && (actor.talent as number) >= 0 && (actor.talent as number) <= 5)) ||
      (actor.operator !== undefined && !(actor.bot && actor.talent === undefined && actor.faction === 'mercenaries' && environment?.story === 'not-a-drill' && typeof actor.operator === 'string' && kiteOperator(actor.operator))) ||
      (actor.proud !== undefined && !(finite(actor.proud) && actor.proud > 0 && actor.proud <= 1)) ||
      (actor.away !== undefined && (actor.away !== true || !actor.bot || actor.alive === true)) || (actor.habit !== undefined && !(actor.bot && isBotHabit(actor.habit))) || (actor.carrying !== undefined && !(environment?.stockTake && isStockKind(actor.carrying) && actor.alive === true)) || (actor.gesture !== undefined && !validGesture(actor.gesture, Number(value.elapsed))) ||
      (actor.sore !== undefined && !(object(actor.sore) && typeof actor.sore.id === 'string' && actor.sore.id.length <= 100 && finite(actor.sore.level) && actor.sore.level >= 0 && actor.sore.level <= 1)) ||
      (actor.shield !== undefined && !(finite(actor.shield) && actor.shield > 0 && actor.shield <= SPAWN_SHIELD_SECONDS)) ||
      (actor.reinforceIn !== undefined && !(Number.isInteger(actor.reinforceIn) && (actor.reinforceIn as number) > 0 && (actor.reinforceIn as number) <= 600)) ||
      (actor.knife !== undefined && actor.knife !== true) || (actor.stabs !== undefined && !(object(actor.stabs) && Number.isSafeInteger(actor.stabs.count) && (actor.stabs.count as number) > 0 && (actor.stabs.back === undefined || actor.stabs.back === true))) ||
      (actor.jolt !== undefined && !(object(actor.jolt) && finite(actor.jolt.x) && finite(actor.jolt.z) && finite(actor.jolt.serial) && finite(actor.jolt.strength) && actor.jolt.strength > 0 && actor.jolt.strength <= 1)) ||
      (actor.hurtFrom !== undefined && !(object(actor.hurtFrom) && finite(actor.hurtFrom.x) && finite(actor.hurtFrom.z) && finite(actor.hurtFrom.serial) && (actor.hurtFrom.blast === undefined || actor.hurtFrom.blast === true) && (actor.hurtFrom.by === undefined || typeof actor.hurtFrom.by === 'string' && actor.hurtFrom.by.length <= 100) && (actor.hurtFrom.cause === undefined || typeof actor.hurtFrom.cause === 'string' && actor.hurtFrom.cause.length <= 80))) || (actor.variant !== undefined && (typeof actor.variant !== 'string' || actor.variant.length > 40)) || (actor.skin !== undefined && (typeof actor.skin !== 'string' || actor.skin.length > 40)) || !validWeaponIndex(actor.weapon) || typeof actor.alive !== 'boolean' || typeof actor.bot !== 'boolean' || typeof actor.faction !== 'string' || !getArenaFaction(actor.faction) || typeof actor.role !== 'string' || actor.role.length > 32 ||
      (actor.x as number) < (actor.transport ? -5000 : environment?.bounds.minX ?? -500) || (actor.x as number) > (actor.transport ? 5000 : environment?.bounds.maxX ?? 500) ||
      (actor.z as number) < (actor.transport ? -5000 : environment?.bounds.minZ ?? -500) || (actor.z as number) > (actor.transport ? 5000 : environment?.bounds.maxZ ?? 500) || (actor.y as number) < deepestFloor(environment?.bounds) || (actor.y as number) > (actor.transport ? 405 : 124) ||
      (actor.health as number) < 0 || (actor.health as number) > 300 || (actor.armor as number) < 0 || (actor.armor as number) > 150) return false;
    ids.add(actor.id);
  }
  if (value.streaks !== undefined && (environment?.endless || !validStreakSnapshot(value.streaks, value.actors as ArenaActor[], environment?.hardpoint ? 'hardpoint' : teamArea ? 'team-deathmatch' : 'free-for-all', value.elapsed as number))) return false;
  if (value.score !== undefined && (value.streaks === undefined || !validScoreSnapshot(value.score, value.actors as ArenaActor[], value.elapsed as number))) return false;
  if (teamArea && ((Array.isArray(value.events) && value.events.some(e => !object(e) || !(e.kind === 'collapse-dust' && !!environment?.levolution && value.levolution !== undefined) && !(e.kind === 'commander-drop' && value.commander !== undefined) && (e.kind !== 'drone' || !(value.streaks as import('./match-streaks').StreakSnapshot)?.effects?.some(s => s.kind === 'hunter' && s.event === e.id)))) || (Array.isArray(value.raiders) && value.raiders.some(r => !object(r) || r.kind !== 'drone')))) return false;
  if (value.streaks !== undefined && (value.streaks as import('./match-streaks').StreakSnapshot).effects.some(e => e.event && (!Array.isArray(value.events) || !value.events.some(d => d.id === e.event && d.kind === 'drone')))) return false;
  if (environment?.stockTake ? !validStockSnapshot(value.stockTake, value.actors as ArenaActor[], { area: environment.stockTake.area.id, ...stockRules(environment.stockTake.area) }) : value.stockTake !== undefined) return false;
  if(environment?.hardpoint ? !validHardpointSnapshot(value.hardpoint,value.elapsed,value.actors as ArenaActor[],environment.hardpoint.sites,environment.hardpoint.area.id as HardpointAreaId) : value.hardpoint!==undefined)return false;
  if (value.proxies !== undefined) {
    const op=(value.proxies as import('./proxy-operations').ProxySnapshot).operation;
    if (op && environment && [op.at,...Object.values(op.entries)].some(p=>p.x<environment.bounds.minX || p.x>environment.bounds.maxX || p.z<environment.bounds.minZ || p.z>environment.bounds.maxZ)) return false;
    for (const actor of value.actors as ArenaActor[]) if (actor.proxyOperation) {
      const expected=op?.targets[actor.faction as import('./proxy-operations').ProxyId];
      if (!expected || actor.proxyTargets?.length!==expected.length || actor.proxyTargets.some(id=>!expected.includes(id))) return false;
    }
  }
  if (value.grenades !== undefined && (!Array.isArray(value.grenades) || value.grenades.length > MAX_GRENADES || !value.grenades.every(validLiveGrenade) || new Set(value.grenades.map(g => g.serial)).size !== value.grenades.length)) return false;
  if (value.grenadeEvents !== undefined && (!Array.isArray(value.grenadeEvents) || value.grenadeEvents.length > MAX_GRENADE_EVENTS || !value.grenadeEvents.every(e => validGrenadeEvent(e, value.elapsed as number)) || new Set(value.grenadeEvents.map(e => e.serial)).size !== value.grenadeEvents.length)) return false;
  if (value.impacts !== undefined && !(Array.isArray(value.impacts) && value.impacts.length <= MAX_CONFIRMED_IMPACTS && value.impacts.every(e =>
    object(e) && Number.isSafeInteger(e.id) && (e.id as number) > 0 && finite(e.time) && e.time >= 0 && e.time <= (value.elapsed as number) && (value.elapsed as number) - e.time <= IMPACT_LIFETIME &&
    typeof e.victim === 'string' && e.victim.length <= 100 && point(e.point) && point(e.direction) && Math.abs(Math.hypot(e.direction.x, e.direction.y, e.direction.z) - 1) < .01 &&
    finite(e.calibre) && e.calibre >= 2 && e.calibre <= 25 && finite(e.power) && e.power > 0 && e.power <= 1000) && new Set(value.impacts.map(e => e.id)).size === value.impacts.length)) return false;
  if (value.rounds !== undefined && !(Array.isArray(value.rounds) && value.rounds.length <= MAX_ARENA_ROUNDS && value.rounds.every(r => object(r) && Number.isInteger(r.id) && point(r.origin) && point(r.direction) &&
    finite(r.velocity) && (r.velocity as number) > 0 && (r.velocity as number) <= 2000 && finite(r.drop) && (r.drop as number) >= 0 && (r.drop as number) <= 50 &&
    finite(r.limit) && (r.limit as number) >= 0 && (r.limit as number) <= MAX_WEAPON_RANGE && finite(r.time) && (r.time as number) >= 0 && (r.time as number) <= 10 &&
    finite(r.calibre) && (r.calibre as number) >= 2 && (r.calibre as number) <= 25 && finite(r.power) && (r.power as number) >= 0 && (r.power as number) <= 300 &&
    (r.shooter === undefined || typeof r.shooter === 'string' && r.shooter.length <= 100) && (r.vehicle === undefined || r.vehicle === 'car' || r.vehicle === 'helicopter') &&
    (r.passes === undefined || Number.isInteger(r.passes) && (r.passes as number) > 0 && (r.passes as number) <= MAX_PASSES)))) return false;
  if (value.vehicles !== undefined) {
    if (!Array.isArray(value.vehicles) || value.vehicles.length > VEHICLE_KINDS.length) return false;
    const kinds = new Set<string>(), seated = new Set<string>();
    // A land vehicle rides 0.13 m off its ground, which on a carriageway lies a kerb below the pavement (kerbed-streets).
    for (const v of value.vehicles) {
      if (!object(v) || (v.despawned !== undefined && (typeof v.despawned !== 'boolean' || v.despawned && v.health !== 0)) || (v.faction !== undefined && (typeof v.faction !== 'string' || !getArenaFaction(v.faction))) || !isVehicleKind(v.kind) || kinds.has(v.kind) ||
        !['x', 'y', 'z', 'yaw', 'speed', 'climb', 'health', 'ammo', 'weaponCooldown', 'gunYaw', 'gunPitch', 'shots'].every(k => finite(v[k])) ||
        !['lateralSpeed', 'yawSpeed'].every(k => v[k] === undefined || finite(v[k]) && Math.abs(v[k] as number) <= (k === 'yawSpeed' ? v.health === 0 ? 3 : 1.2 : 40)) ||
        v.steering !== undefined && !(finite(v.steering) && Math.abs(v.steering as number) <= 1) ||
        (v.impact !== undefined && !validVehicleImpact(v.impact)) ||
        !Array.isArray(v.occupants) || v.occupants.length !== 4 || !Number.isInteger(v.ammo) || !Number.isInteger(v.shots) ||
        (v.shots as number) < 0 || (v.shots as number) > VEHICLE_COMBAT[v.kind].ammo ||
        (v.ammo as number) < 0 || (v.ammo as number) > VEHICLE_COMBAT[v.kind].ammo ||
        (v.health as number) < 0 || (v.health as number) > VEHICLE_COMBAT[v.kind].health ||
        (v.y as number) < (isDragonBoat(v.kind) ? MARINA_WATER.surface : Math.min(.13, (environment ? environment.bounds.groundHeight?.(v.x as number, v.z as number) ?? 0 : -.2) + .13) - .01) || (v.y as number) > 120 || Math.abs(v.speed as number) > 31 || Math.abs(v.climb as number) > 100 ||
        (v.weaponCooldown as number) < 0 || (v.weaponCooldown as number) > 3 ||
        (v.x as number) < (environment?.bounds.minX ?? -500) || (v.x as number) > (environment?.bounds.maxX ?? 500) ||
        (v.z as number) < (environment?.bounds.minZ ?? -500) || (v.z as number) > (environment?.bounds.maxZ ?? 500) ||
        !(v.shotEnd === null || point(v.shotEnd))) return false;
      kinds.add(v.kind);
      for (let seat = 0; seat < 4; seat++) {
        const id = v.occupants[seat]; if (id === null) continue;
        if (typeof id !== 'string' || seated.has(id) || v.health === 0) return false;
        const actor = value.actors.find(a => a.id === id);
        if (!actor?.alive || actor.vehicle !== v.kind || actor.seat !== seat) return false;
        seated.add(id);
      }
    }
    if (value.actors.some(a => (a.vehicle !== undefined || a.seat !== undefined) && !seated.has(a.id))) return false;
  } else if (value.actors.some(a => a.vehicle !== undefined || a.seat !== undefined)) return false;
  if (value.heat !== undefined && (!Array.isArray(value.heat) || value.heat.length > 64 || !value.heat.every(row => object(row) && typeof row.sector === 'string' && row.sector.length <= 64 &&
    [row['armed-forces'], row.mercenaries].every(h => finite(h) && h >= 0 && h <= 1)))) return false;
  if (value.commander !== undefined && !(environment?.story === 'not-a-drill' && validCommander(value.commander, value.elapsed as number, name => !!kiteOperator(name)?.commander, new Set(value.actors.map(a => a.id))))) return false;
  if (value.events !== undefined) {
    if (!Array.isArray(value.events) || value.events.length > MAX_COMBAT_EVENTS) return false;
    const eventIds = new Set<string>();
    for (const event of value.events) {
      if (!validCombatEvent(event, value.elapsed as number, environment?.bounds) || eventIds.has(event.id)) return false;
      eventIds.add(event.id);
    }
  }
  if (value.transports !== undefined) {
    if (!Array.isArray(value.transports) || value.transports.length > MAX_COMBAT_EVENTS) return false;
    const owners = new Set<string>(), drivers = new Set<string>();
    for (const t of value.transports) {
      if (!validTransport(t) || owners.has(t.event) || drivers.has(t.driver)) return false;
      const event = Array.isArray(value.events) && value.events.find(e => object(e) && e.id === t.event);
      if (!event || event.kind !== `transport-${t.mode}`) return false;
      const driver = value.actors.find(a => a.id === t.driver);
      if (t.visible && t.driverAlive && (!driver?.alive || driver.transport !== t.event || !driver.bot)) return false;
      if (driver && (driver.alive !== t.driverAlive || driver.transport !== t.event || driver.faction !== (event.faction ?? 'mercenaries'))) return false;
      owners.add(t.event); drivers.add(t.driver);
    }
  }
  if (value.raiders !== undefined) {
    const events = new Set((Array.isArray(value.events) ? value.events : []).map(event => (event as { id: string }).id)), owners = new Set<string>();
    if (!Array.isArray(value.raiders) || value.raiders.length > MAX_COMBAT_EVENTS) return false;
    for (const r of value.raiders) {
      if (!object(r) || typeof r.event !== 'string' || !events.has(r.event) || owners.has(r.event) || (r.kind !== 'gunship' && r.kind !== 'drone') ||
        !['x', 'y', 'z', 'yaw', 'health', 'maxHealth', 'shots'].every(k => finite(r[k])) || !RAIDER_STATES.includes(r.state as ArenaRaiderState) ||
        (r.maxHealth as number) <= 0 || (r.maxHealth as number) > 1000 || (r.health as number) < 0 || (r.health as number) > (r.maxHealth as number) ||
        !Number.isInteger(r.shots) || (r.shots as number) < 0 || Math.abs(r.x as number) > 5000 || Math.abs(r.z as number) > 5000 || (r.y as number) < -50 || (r.y as number) > 400 ||
        (r.kind === 'gunship' ? !Number.isInteger(r.ammo) || (r.ammo as number) < 0 || (r.ammo as number) > VEHICLE_COMBAT.helicopter.ammo : r.ammo !== undefined || ['landing', 'landed'].includes(String(r.state))) ||
        !(r.aim === null || point(r.aim))) return false;
      owners.add(r.event);
    }
  }
  const crewSeats = new Set<string>();
  for (const actor of value.actors) if (actor.transport !== undefined) {
    const t = (value.transports as ArenaSnapshot['transports'])?.find(t => t.event === actor.transport);
    const r = (value.raiders as ArenaSnapshot['raiders'])?.find(r => r.event === actor.transport && r.kind === 'gunship');
    const event = (value.events as ArenaSnapshot['events'])?.find(e => e.id === actor.transport);
    if ((!t && !r) || !event || actor.faction !== (event.faction ?? 'mercenaries') || !actor.bot) return false;
    if (!actor.aircrew) { if (!t || !['land', 'sea'].includes(t.mode) || t.driver !== actor.id) return false; continue; }
    if (!helicopterCrew(event).includes(actor.aircrew)) return false;
    if (t && (t.mode !== 'air' || actor.aircrew === 'pilot' && t.driver !== actor.id || actor.aircrew !== 'pilot' && t.driver === actor.id)) return false;
    const key = `${actor.transport}/${actor.aircrew}`; if (crewSeats.has(key)) return false; crewSeats.add(key);
    const expected = aircrewPoint((t ?? r)!, actor.aircrew);
    if (Math.hypot(expected.x - actor.x, expected.y - actor.y, expected.z - actor.z) > .25) return false;
  }
  for (const r of (value.raiders as ArenaSnapshot['raiders']) ?? []) if (r.kind === 'gunship' && ['inbound', 'orbit', 'leaving'].includes(r.state) && r.health > 0 &&
    !value.actors.some(a => a.transport === r.event && a.aircrew === 'pilot' && a.alive)) return false;
  if (value.barks !== undefined && !(Array.isArray(value.barks) && value.barks.length <= MAX_ARENA_BARKS && value.barks.every(b => object(b) &&
    typeof b.id === 'string' && b.id.length <= 24 && typeof b.actor === 'string' && b.actor.length <= 100 && typeof b.text === 'string' && b.text.length <= 140 &&
    ((BARK_EVENTS as readonly unknown[]).includes(b.kind) || b.kind === 'chat' || b.kind === 'team-chat' || b.kind === 'callout' && !!getPlayerCallout(b.callout)) && (b.callout === undefined || b.kind === 'callout') && (b.at === undefined || point(b.at)) &&
    (b.order === undefined || object(b.order) && Number.isInteger(b.order.allies) && (b.order.allies as number) >= 0 && (b.order.allies as number) <= 20 && (b.order.note === undefined || typeof b.order.note === 'string' && b.order.note.length <= 100))))) return false;
  return value.feed.every(entry => object(entry) && typeof entry.id === 'string' && entry.id.length <= 100 && typeof entry.text === 'string' && entry.text.length <= 160 &&
    (entry.killerId === undefined || typeof entry.killerId === 'string') && (entry.victimId === undefined || typeof entry.victimId === 'string') && (entry.cause === undefined || typeof entry.cause === 'string' && entry.cause.length <= 80) && (entry.overkill === undefined || validOverkill(entry.overkill)) &&
    (entry.gun === undefined || typeof entry.gun === 'string' && entry.gun.length <= 60) && (entry.headshot === undefined || entry.headshot === true) &&
    (entry.bounty === undefined || validRaiderBounty(entry.bounty) && typeof entry.killerId === 'string' && entry.victimId === undefined));
}
function point(value: unknown): value is ArenaPoint { return object(value) && finite(value.x) && finite(value.y) && finite(value.z); }
/** A player's meals as the host publishes them: known effects, each with figures no meal exceeds. */
function validMeals(value: unknown) {
  return object(value) && Object.entries(value).every(([kind, effect]) => Object.hasOwn(FOOD_EFFECTS, kind as FoodEffectKind) && object(effect) &&
    finite(effect.strength) && effect.strength >= 0 && effect.strength <= 100 && finite(effect.remaining) && effect.remaining >= 0 && effect.remaining <= 600 &&
    finite(effect.seconds) && effect.seconds >= 0 && effect.seconds <= 600);
}

/**
 * A figure that has not fired, been hit or aimed for `after` seconds lowers its weapon to a carry (character-rig,
 * `drive.carry`), each soldier its own; the first shot or hit brings it straight back up. Looks only: nothing in the
 * rules reads it.
 */
export const FIGURE_AT_EASE = { after: 4, carries: ['low', 'port', 'low', 'shoulder'] } as const satisfies { after: number; carries: readonly CharacterCarry[] };
interface Avatar {
  /** What the figure wears, for the blocks it breaks into. */
  look: CharacterLook;
  /** How this death is being shown (overkill): in the air while `velocity` is set, and nothing left to draw once `gone`. */
  death: { velocity: THREE.Vector3 | null; thrown: boolean; gone: boolean } | null;
  /** What it was last given to hold, and whether it has fired since it was last posed. */
  gun?: { key: string; held: HeldGun | null }; fired?: boolean;
  rig: CharacterRig; root: THREE.Group; health: THREE.Sprite; label: THREE.Sprite | null; muzzle: THREE.Mesh | null;
  /** The night vision they put on after dark (night-tubes). */
  tube: TubeGeneration;
  /** A rooftop sniper's scope catching the light while they aim. */
  glint: THREE.Sprite | null;
  /** A player's spawn shield: a blue rim of light round the figure while it holds. */
  halo: { mesh: THREE.Mesh; material: THREE.ShaderMaterial; time: number } | null;
  parachute: THREE.Group;
  reveal: THREE.Mesh;
  /** What it is carrying off from the other side's stores. */
  load: { kind: StockKind; mesh: THREE.Mesh } | null;
  shots: number; stabs: number; flash: number; maxHealth: number; resources: { dispose(): void }[];
  alive: boolean; lastHealth: number; lastHurt: number; lastJolt: number; yaw: number; pitch: number; fireTimer: number; ground: number; groundTimer: number;
  /** Seconds since it last fired, was hit or had somebody in its sights, and the carry its weapon comes down to once that is long enough. */
  calm: number; carry: CharacterCarry;
  previous: THREE.Vector3; velocity: THREE.Vector3;
  /** Seconds since the rig was last posed, and which frames it takes at half rate. */
  unposed: number; poseSlot: number;
  /** What the figure and label were built from; a respawn with a new rank or name rebuilds them. */
  key: string;
  /** What they last said, over their head until `until` (performance.now ms); painted on first use. */
  bubble: SpeechBubble | null;
  waterStatus: { sprite: THREE.Sprite; context: CanvasRenderingContext2D; texture: THREE.CanvasTexture; strength: number } | null;
}
interface SpeechBubble { sprite: THREE.Sprite; context: CanvasRenderingContext2D; texture: THREE.CanvasTexture; until: number }
/** Lazily allocated status tag, driven only by the host's actual water condition. */
function updateWaterStatus(avatar: Avatar, actor: ArenaActor) {
  const condition=actor.conditions?.['water-eyes'];
  const strength=actor.alive&&condition&&condition.remaining>0?(condition.strength>.8?1:.48):0;
  if(strength&&!avatar.waterStatus&&typeof document!=='undefined'){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=48;
    const context=canvas.getContext('2d');
    if(context){
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false});
      const sprite=new THREE.Sprite(material);sprite.name='merlion-water-status';sprite.position.set(0,2.6,0);sprite.scale.set(1.9,.34,1);sprite.raycast=noRaycast;avatar.root.add(sprite);
      avatar.resources.push(texture,material);avatar.waterStatus={sprite,context,texture,strength:0};
    }
  }
  const tag=avatar.waterStatus;if(!tag)return;
  tag.sprite.visible=strength>0;
  if(strength&&tag.strength!==strength){
    const ctx=tag.context;ctx.clearRect(0,0,256,48);ctx.fillStyle='#063747';ctx.fillRect(0,0,256,48);
    ctx.strokeStyle='#8fefff';ctx.lineWidth=3;ctx.strokeRect(2,2,252,44);
    ctx.fillStyle='#e5fcff';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(strength>.8?'BLINDED · WATER':'IN MIST',128,25);tag.texture.needsUpdate=true;
  }
  tag.strength=strength;tag.sprite.userData.waterStrength=strength;
}
/** How long a bark stays over a speaker's head, in seconds. */
export const BUBBLE_SECONDS = 3.6;
/**
 * The speech bubble: up to two lines of the text in a rounded box with a tail
 * pointing down at the speaker. `tone` is the speaker's label colour.
 */
export function paintSpeechBubble(context: CanvasRenderingContext2D, text: string, tone: string) {
  const width = context.canvas.width, height = context.canvas.height;
  context.clearRect(0, 0, width, height); context.font = '600 26px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle';
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.length - 1;
    if (last >= 0 && context.measureText(`${lines[last]} ${word}`).width <= width - 36) lines[last] += ` ${word}`;
    else if (lines.length < 2) lines.push(word);
    else { lines[last] = `${lines[last].replace(/…$/, '')}…`; break; }
  }
  const box = 24 + lines.length * 32, top = height - 16 - box;
  context.fillStyle = 'rgba(248,246,236,.94)'; context.strokeStyle = tone; context.lineWidth = 4;
  context.beginPath(); context.roundRect(4, top, width - 8, box, 16); context.fill(); context.stroke();
  context.beginPath(); context.moveTo(width / 2 - 12, top + box - 2); context.lineTo(width / 2, height - 2); context.lineTo(width / 2 + 12, top + box - 2); context.closePath(); context.fill();
  context.fillStyle = '#16211d';
  lines.forEach((line, i) => context.fillText(line, width / 2, top + 12 + 16 + i * 32));
}
function showBubble(avatar: Avatar, text: string, tone: string) {
  if (typeof document === 'undefined') return;
  if (!avatar.bubble) {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 112;
    const context = canvas.getContext('2d'); if (!context) return;
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true, depthWrite: false }); avatar.resources.push(texture, material);
    const sprite = new THREE.Sprite(material); sprite.position.set(0, 2.72, 0); sprite.scale.set(2.4, .525, 1); sprite.raycast = noRaycast; sprite.visible = false; avatar.root.add(sprite);
    avatar.bubble = { sprite, context, texture, until: 0 };
  }
  paintSpeechBubble(avatar.bubble.context, text, tone); avatar.bubble.texture.needsUpdate = true;
  avatar.bubble.until = performance.now() + BUBBLE_SECONDS * 1000; avatar.bubble.sprite.visible = true;
}
/** Seconds over which a lapsing shield's halo fades out. */
const HALO_FADE = .6;
/**
 * A capsule round the figure lit only at its silhouette (a fresnel rim), so a
 * shielded player reads as outlined in blue from any side without hiding the
 * uniform under it.
 */
export function createHalo(resources: { dispose(): void }[]) {
  const geometry = new THREE.CapsuleGeometry(.42, 1, 4, 18);
  const material = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color('#4fb4ff') }, opacity: { value: 1 } },
    vertexShader: 'varying vec3 vNormal; varying vec3 vView; void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vNormal = normalize(normalMatrix * normal); vView = normalize(-view.xyz); gl_Position = projectionMatrix * view; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec3 vNormal; varying vec3 vView; void main() { float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2); gl_FragColor = vec4(color, (rim * .95 + .05) * opacity); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  resources.push(geometry, material);
  const mesh = new THREE.Mesh(geometry, material); mesh.visible = false; mesh.raycast = noRaycast; mesh.renderOrder = 2;
  return { mesh, material, time: 0 };
}
/** The model each kind of actor wears (its look decides it), cached by the parts of the actor that decide the look. */
const figureIds = new Map<string, string>();
/** The soldier model this actor would wear, when models are on and it has loaded (starting it loading if not): a change rebuilds the figure. */
function readyFigure(actor: ArenaActor, figures: boolean) {
  if (!figures) return '';
  const key = `${actor.id}|${actor.faction}|${actor.role}|${actor.rank ?? 0}|${actor.talent ?? actor.operator ?? ''}|${actor.name}${actor.exercise ? `|${actor.team}` : ''}`;
  let id = figureIds.get(key);
  if (id === undefined) { id = namedBotLook(castName(actor), arenaCharacterLook(actor)).figure ?? ''; figureIds.set(key, id); }
  return id && figureTemplateOrLoad(id) ? id : '';
}
const avatarKey = (actor: ArenaActor, figures = false) => `${actor.faction}|${actor.role}|${actor.rank ?? 0}|${actor.talent ?? actor.operator ?? ''}|${actor.name}${actor.exercise ? `|${actor.team}` : ''}|${readyFigure(actor, figures)}`;
const noRaycast = () => {};
/** Several rounds landing in one step read as one marker: the last thing hit, a kill if any was, the damage summed. */
export function mergeHits(hits: readonly ArenaShot[]): ArenaShot | null {
  const struck = hits.filter(hit => hit.hitId && hit.damage > 0);
  if (!struck.length) return null;
  return { hitId: struck[struck.length - 1].hitId, killed: struck.some(hit => hit.killed), damage: Math.min(200, struck.reduce((sum, hit) => sum + hit.damage, 0)), ...(struck.some(hit => hit.headshot) ? { headshot: true } : {}) };
}
/**
 * The 256×48 tag over a figure's head: its name, after one chevron per grade
 * for a ranked bot. A star has one gold star per level of talent there
 * instead, since every star holds the top grade and three chevrons would say
 * the same of all five. One of Black Kite's own has a single orange diamond,
 * and its commander a gold one.
 */
export function paintNameLabel(context: CanvasRenderingContext2D, actor: Pick<ArenaActor, 'name' | 'bot' | 'rank' | 'talent' | 'operator'>, color: string) {
  context.fillStyle = 'rgba(10,19,25,.8)'; context.fillRect(0, 0, 256, 48); context.font = '600 22px sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillStyle = color;
  const name = actor.name.slice(0, 20), stars = actor.bot && actor.talent ? actor.talent : 0, own = !!actor.bot && !!actor.operator, marks = stars || (own ? 1 : actor.bot && actor.rank ? actor.rank : 0);
  // The marks and the name are centred together, and a long name gives way to them.
  const width = Math.min(context.measureText(name).width, 244 - marks * 14 - (marks ? 6 : 0)), left = 128 - (width + marks * 14 + (marks ? 6 : 0)) / 2;
  context.fillText(name, left + marks * 14 + (marks ? 6 : 0) + width / 2, 25, width);
  if (stars) {
    context.fillStyle = STAR_GOLD;
    for (let i = 0; i < stars; i++) {
      const x = left + i * 14 + 6; context.beginPath();
      for (let point = 0; point < 10; point++) { const angle = -Math.PI / 2 + point * Math.PI / 5, r = point % 2 ? 2.9 : 7; context.lineTo(x + Math.cos(angle) * r, 25.5 + Math.sin(angle) * r); }
      context.closePath(); context.fill();
    }
    return;
  }
  if (own) {
    context.fillStyle = kiteMark(actor.operator); context.beginPath();
    for (const [x, y] of [[6, 17], [12, 25], [6, 33], [0, 25]]) context.lineTo(left + x, y);
    context.closePath(); context.fill(); return;
  }
  context.strokeStyle = color; context.lineWidth = 3; context.lineJoin = 'miter';
  for (let i = 0; i < marks; i++) { const x = left + i * 14; context.beginPath(); context.moveTo(x, 31); context.lineTo(x + 6, 19); context.lineTo(x + 12, 31); context.stroke(); }
}
/** Alternates figures between the two half-rate frames. */
let avatarSlot = 0;
function createAvatar(actor: ArenaActor, figures = false): Avatar {
  // One skinned mesh per body: a fight puts twenty-odd figures in view, and per-joint meshes made them half the frame's draw calls.
  const named = namedBotLook(castName(actor), arenaCharacterLook(actor));
  // A soldier model only once it has loaded, and not on reduced effects: until then the built figure.
  const look = readyFigure(actor, figures) ? named : { ...named, figure: undefined }, rig = createCharacterRig(look, `arena-${actor.id}`, { skinned: true });
  const root = rig.root; root.userData.arenaActorId = actor.id;
  // A friendly squad's uniform is plain to see, so the AI pilot may read it off the figure.
  root.userData.arenaFriendly = actor.bot && actor.faction === PLAYER_FACTION;
  const color = arenaRoleColor(actor);
  const parachute = createParachute(actor.faction === 'freedom-force' ? '#d7c8a0' : actor.faction === 'collective-cops' ? '#75968a' : actor.faction === PLAYER_FACTION ? '#718862' : '#a48d60'); root.add(parachute.root);
  const resources: { dispose(): void }[] = [...rig.resources, ...parachute.resources];
  let muzzle: THREE.Mesh | null = null;
  if (rig.muzzle) {
    const glow = new THREE.MeshBasicMaterial({ color: '#ffce72', transparent: true, opacity: 0.9 }), geometry = new THREE.BoxGeometry(0.11, 0.1, 0.18);
    resources.push(glow, geometry);
    muzzle = new THREE.Mesh(geometry, glow); muzzle.position.z = -.08; muzzle.visible = false; muzzle.raycast = noRaycast; rig.muzzle.add(muzzle);
  }
  const barMaterial = new THREE.SpriteMaterial({ color, depthTest: true }); resources.push(barMaterial);
  const health = new THREE.Sprite(barMaterial); health.position.set(0, 2.02, 0); health.scale.set(0.75, 0.055, 1); health.raycast = noRaycast; root.add(health);
  let label: THREE.Sprite | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 48;
    const context = canvas.getContext('2d');
    if (context) {
      paintNameLabel(context, actor, color);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true }); resources.push(texture, material);
      label = new THREE.Sprite(material); label.position.set(0, 2.23, 0); label.scale.set(1.6, 0.3, 1); label.raycast = noRaycast; root.add(label);
    }
  }
  let glint: THREE.Sprite | null = null;
  if (actor.role === 'overwatch') {
    const material = new THREE.SpriteMaterial({ map: glintTexture(), color: '#fff6d8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    resources.push(material);
    glint = new THREE.Sprite(material); glint.position.set(.08, 1.12, -.45); glint.visible = false; glint.raycast = noRaycast; root.add(glint);
  }
  const revealGeo = new THREE.CapsuleGeometry(.34, .9, 4, 8), revealMat = new THREE.MeshBasicMaterial({ color: '#e79b5b', transparent: true, opacity: .28, depthTest: false, depthWrite: false });
  const reveal = new THREE.Mesh(revealGeo, revealMat); reveal.position.y = 1; reveal.visible = false; reveal.raycast = noRaycast; reveal.renderOrder = 10; root.add(reveal); resources.push(revealGeo, revealMat);
  const halo = actor.bot ? null : createHalo(resources);
  if (halo) root.add(halo.mesh);
  return { look, death: null, tube: shownTube(actor), key: avatarKey(actor, figures), parachute: parachute.root, reveal, rig, root, health, label, muzzle, glint, halo, load: null, shots: actor.shots, stabs: actor.stabs?.count ?? 0, flash: 0, maxHealth: actor.bot ? getArenaRole(actor.role)?.health ?? Math.max(100, actor.health) : 100, resources,
    alive: actor.alive, lastHealth: actor.health + actor.armor, lastHurt: actor.hurtFrom?.serial ?? 0, lastJolt: actor.jolt?.serial ?? 0, yaw: actor.yaw, pitch: actor.pitch, fireTimer: 0, calm: 0, carry: FIGURE_AT_EASE.carries[hashString(actor.id) % FIGURE_AT_EASE.carries.length], ground: 0, groundTimer: 0, previous: new THREE.Vector3(), velocity: new THREE.Vector3(), unposed: 0, poseSlot: avatarSlot++ & 1, bubble: null, waterStatus: null };
}
/** Puts something on a figure: a light thing on its back, a heavy one in front of it between its hands. */
export function loadUp(rig: CharacterRig, look: CharacterLook, stock: StockModels, kind: StockKind) {
  const mesh = stock.create(kind), [, height, depth] = STOCK_SIZE[kind];
  if (isHeavy(kind)) { mesh.position.set(0, 1.19 - height * .65, -(.17 + depth / 2)); rig.body.add(mesh); }
  else { mesh.rotation.y = Math.PI; mesh.position.set(0, .16 - height / 2, .1 + depth / 2 + (look.backpack ? .15 : 0)); rig.joints.chest.add(mesh); }
  return mesh;
}
/**
 * Stands one figure of each kind at `at`, for building their shaders before the
 * first real one arrives. Returns what takes them away again.
 */
export function standInFigures(scene: THREE.Scene, at: THREE.Vector3) { return takeAllSteps(standInFigureSteps(scene, at)); }
/** The same a figure at a time. */
export function* standInFigureSteps(scene: THREE.Scene, at: THREE.Vector3): Steps<() => void> {
  const actor = { name: '', x: at.x, y: at.y, z: at.z, yaw: 0, pitch: 0, health: 100, armor: 0, kills: 0, deaths: 0, alive: true, respawnIn: 0, weapon: 0, shots: 0 };
  const figures: Avatar[] = [], remove = () => { for (const { root, resources } of figures.splice(0)) { scene.remove(root); resources.forEach(resource => resource.dispose()); } };
  let finished = false;
  try {
    for (const kind of ['armed-forces', 'mercenaries', 'freedom-force', 'collective-cops', 'player'] as const) {
      const figure = kind === 'player' ? createAvatar({ ...actor, id: kind, bot: false, role: 'player', faction: PLAYER_FACTION }, true)
        : createAvatar({ ...actor, id: kind, bot: true, role: 'overwatch', faction: kind }, true);
      figure.root.position.copy(at); scene.add(figure.root); figures.push(figure);
      figure.root.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = true; });
      // In night vision too, so that dusk does not build its shaders in the middle of a fight.
      figure.rig.wearTube(3);
      yield 'stand-in figure';
    }
    finished = true;
  } finally { if (!finished) remove(); }
  return remove;
}
/** A soft star for scope glint, shared by every sniper and never disposed with one. */
let glintMap: THREE.DataTexture | null = null;
function glintTexture() {
  if (glintMap) return glintMap;
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1, core = Math.max(0, 1 - Math.hypot(u, v) * 2.2), ray = Math.max(0, 1 - Math.abs(u * v) * 40) * Math.max(0, 1 - Math.hypot(u, v));
    const i = (y * size + x) * 4; data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = Math.round(Math.min(1, core + ray * .8) * 255);
  }
  glintMap = new THREE.DataTexture(data, size, size); glintMap.needsUpdate = true; return glintMap;
}
const validOverkill = (value: unknown) => Number.isInteger(value) && (value as number) >= OVERKILL_FROM.thrown && (value as number) <= OVERKILL_LIMIT;
/** Falling bodies stay visible briefly but never stop a shot or read as a target. */
function setAvatarDown(avatar: Avatar, down: boolean) {
  avatar.rig.setDown(down); avatar.root.userData.arenaDown = down;
  avatar.root.traverse(node => { if (node instanceof THREE.Mesh && !node.userData.figureSkin && node !== avatar.muzzle && node !== avatar.halo?.mesh && !isParachutePart(node, avatar.parachute)) node.raycast = down ? noRaycast : THREE.Mesh.prototype.raycast; });
}
function isParachutePart(node: THREE.Object3D, root: THREE.Object3D) { for (let p: THREE.Object3D | null = node; p; p = p.parent) if (p === root) return true; return false; }
const THROWN_GRAVITY = 17;
/** How long a body lies where it fell, whether or not its owner is back on their feet, and how many may at once. */
export const ARENA_BODIES = { seconds: 8, most: 12 } as const;
const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Host owns bots, damage, spawns and score. The renderer submits only local input. */
export function createArenaRuntime(options: ArenaRuntimeOptions) {
  const { scene, session } = options;
  // Soldier models: loaded in the background, worn by each figure once they land (built figures on reduced effects).
  if (!options.reducedEffects?.()) void preloadFigureModels();
  const matchArea=(options.environment?.teamDeathmatch??options.environment?.hardpoint?.area??options.environment?.stockTake?.area??options.environment?.freeForAll)?.id;
  const matchMode=options.environment?.hardpoint?'hardpoint':options.environment?.stockTake?'stock-take':options.environment?.teamDeathmatch?'team-deathmatch':options.environment?.ladder?'weapon-ladder':options.environment?.freeForAll?'free-for-all':undefined;
  const matchTale=options.environment?.story;
  let profile = options.session.role === 'solo' && options.environment?.proxies ? restoreFieldProfile(options.profile ?? createProfile(), { deferRentalExpiry: true }) : restoreProfile(JSON.stringify(options.profile ?? createProfile()));
  const inventory = profile;
  const peerInventories = new Map<string, ArmoryProfile>();
  let loadoutRequest = 0;
  const loadoutRequests = new Map<number, (accepted: boolean) => void>();
  const authority = session.role !== 'guest';
  // A hosted simulation keeps its own time and answers a moment later; its figures are drawn as a guest's are.
  const remote = authority ? options.remote : undefined;
  /** Acts on a simulation call's result: at once for a simulation here, on its real answer for a hosted one. Call straight after the call it follows. */
  const settle = <T,>(provisional: T, then: (result: T) => void) => { if (remote) void remote.lastAnswer().then(real => { if (!disposed) then(real as T); }); else then(provisional); };
  let crossing: { district: string; at: number; crew: import('./arena-rules').VehicleCrewTransfer | null } | null = null, crossingAsked: string | null = null;
  // Every shot and every bot's line of sight is checked against the rendered
  // scene, not only the box footprints: mesh-only walls must stop bot fire.
  const sceneCover = createSceneCover(scene);
  const simulation = remote ? remote.arena : authority ? createArena(options.obstacles, options.botCount, options.composition, options.environment, options.vehicles, { bounds: options.environment?.bounds ?? MARINA_BOUNDS, obstacles: options.obstacles, surfaces: getWalkSurfaces(scene), traversalObstacles: getTraversalObstacles(scene), lifts:getBuildingLifts(scene) },
    Object.assign((origin: ArenaPoint, direction: ArenaPoint, distance: number) => coverLimit(origin, direction, distance), { through: sceneCover.through }), (from, to) => {
      const distance = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z); if (distance < 1e-8) return null;
      const hit = sceneCover.trace(from, { x: (to.x - from.x) / distance, y: (to.y - from.y) / distance, z: (to.z - from.z) / distance }, distance);
      return hit?.face ? { point: hit.point, normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld) } : null;
    }, (origin, direction, distance) => sceneCover.sightDistance(origin, direction, distance), session.role === 'solo' ? options.difficulty ? () => options.difficulty! : getBotDifficulty : () => 'normal') : null;
  const hostId = authority ? session.id : session.getPeers()[0]?.id;
  const avatars = new Map<string, Avatar>();
  // Bodies whose owners have respawned, oldest first, and a second figure for each actor who has died: built while they
  // are down, so that getting up costs nothing.
  const bodies: { id: string; avatar: Avatar }[] = [], spares = new Map<string, Avatar>();
  /** Whoever takes up a gun that is still being made is seen with the last one, or the plain one, for the few frames until it is done. */
  function armFigure(avatar: Avatar, actor: ArenaActor) {
    const variant = actor.variant ?? DEFAULT_VARIANTS[actor.weapon], key = `${variant}|${actor.skin ?? ''}`;
    if (avatar.gun?.key !== key) { const held = options.guns!.find(variant, actor.skin); if (held !== undefined) avatar.gun = { key, held }; }
    if (avatar.gun) avatar.rig.hold(avatar.gun.held, options.guns!.far(avatar.root.position));
  }
  /** Makes the guns of everyone already here, for the loading screen to do before they are seen. */
  function* armSteps(): Steps {
    if (!options.guns) return;
    for (const actor of snapshot?.actors ?? []) if (actor.id !== session.id) options.guns.find(actor.variant ?? DEFAULT_VARIANTS[actor.weapon], actor.skin);
    while (options.guns.work()) yield;
  }
  const discard = (avatar: Avatar) => { scene.remove(avatar.root); avatar.resources.forEach(resource => resource.dispose()); };
  /** Leaves this figure lying where it is. The oldest makes room. */
  function leaveBody(id: string, avatar: Avatar) {
    // Somebody who fell out of sight was never drawn falling.
    if (avatar.unposed > .1) for (let i = 0; i < 3; i++) avatar.rig.update(.1, {});
    bodies.push({ id, avatar });
    while (bodies.length > ARENA_BODIES.most) putBack(bodies.shift()!);
  }
  function putBack({ id, avatar }: { id: string; avatar: Avatar }) {
    avatar.root.visible = false;
    if (spares.has(id) || disposed || !snapshot?.actors.some(actor => actor.id === id)) discard(avatar); else spares.set(id, avatar);
  }
  /** The actor's second figure, if there is one and it still looks like them. */
  function takeSpare(actor: ArenaActor, figures: boolean) {
    const spare = spares.get(actor.id); if (!spare) return undefined;
    spares.delete(actor.id); if (spare.key === avatarKey(actor, figures)) return spare;
    discard(spare); return undefined;
  }
  const presentations = new Map<string, ReturnType<typeof createActorPresentation>>();
  const reconciliation = createInputReconciliation();
  /** When each set of a guest's vehicle controls was sent, and how long they take to come back in a state, in seconds. */
  const controlsSent = new Map<number, number>(); let controlDelay = 0;
  /** Each guest's inputs, oldest first: the last one the newest state follows from, then those it does not yet. */
  const acknowledgements = new Map<string, { sequence: number; deaths: number; vehicle?: VehicleKind; order: number }[]>();
  /** How many inputs the simulation has been given for each player. One on another thread answers for them later. */
  const submitted = new Map<string, number>();
  function submitInput(id: string, input: ArenaInput) {
    const order = (submitted.get(id) ?? 0) + 1;
    submitted.set(id, order); simulation!.setInput(id, input);
    if (id === session.id) reconciliation.record(order, input);
    return order;
  }
  const inputsTaken = (id: string) => remote ? remote.inputsTaken(id) : submitted.get(id) ?? 0;
  const retiredMatches = new Set<string>();
  const newMatchId = () => `${session.id}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;
  let matchId = authority ? newMatchId() : '', inputSequence = 0;
  const registered = new Set<string>();
  let utilityRequest = 0;
  let streakRequest = 0;
  const streakRequests = new Map<number, (accepted: boolean) => void>();
  const utilityRequests = new Map<number, ((accepted: boolean) => void) | undefined>();
  let snapshot: ArenaSnapshot | null = null, started = false, disposed = false, inputTime = 0, helloTime = 3;
  let snapshotAt = performance.now();
  let pendingHit: ArenaShot | null = null, pendingFeed: ArenaFeed[] = [], pendingBarks: ArenaBark[] = [], spawnPending = false, localAdopted = false;
  let lastInput: ArenaInput | null = null, vehicleNotice = '';
  let previousSelf: ArenaActor | null = null, lastTick = -1;
  const seenFeed = new Set<string>(), seenBarks = new Set<string>();
  const initial = resolveLoadout(profile, { deferRentalExpiry: session.role === 'solo' });
  function coverLimit(origin: ArenaPoint, direction: ArenaPoint, supplied: number) {
    if (!point(origin) || !point(direction)) return 0;
    return sceneCover.distance(origin, direction, finite(supplied) ? Math.max(0, Math.min(MAX_WEAPON_RANGE, supplied)) : MAX_WEAPON_RANGE);
  }
  simulation?.setPlayerRespawnSeconds(options.environment?.stockTake ? STOCK_RULES.respawn : (options.environment?.teamDeathmatch || options.environment?.hardpoint) ? TDM_RULES.respawnSeconds : ARENA_PLAYER_RESPAWN_SECONDS);
  if (simulation) { simulation.addPlayer(session.id, session.name, initial.armor, initial.absorption, initial.weapons, options.initialVitals, session.role === 'solo', initial.carriedFamilies, initial.insert); simulation.setPlayerEquipmentRentals(session.id, initial.equipmentRentals, initial.mobilityAid); simulation.setPlayerSupplies(session.id, initial.supplies); registered.add(session.id); }
  function accept(next: ArenaSnapshot) {
    if (next.tick < lastTick) { for (const body of bodies.splice(0)) putBack(body); seenFeed.clear(); seenBarks.clear(); localAdopted = false; }
    lastTick = next.tick; snapshot = next; snapshotAt = performance.now();
    const self = next.actors.find(actor => actor.id === session.id) ?? null;
    if (self && (!previousSelf || (!previousSelf.alive && self.alive) || (previousSelf.deaths !== self.deaths && self.alive) || !localAdopted)) spawnPending = true;
    if (spawnPending || self?.alive !== previousSelf?.alive || self?.vehicle !== previousSelf?.vehicle || self?.seat !== previousSelf?.seat) reconciliation.reset();
    previousSelf = self ? { ...self } : null;
    if (!authority || remote) {
      const present = new Set<string>();
      for (const actor of next.actors) if (actor.id !== session.id) {
        present.add(actor.id);
        let presentation = presentations.get(actor.id);
        if (!presentation) { presentation = createActorPresentation(remote ? REMOTE_PRESENTATION_DELAY : undefined); presentations.set(actor.id, presentation); }
        presentation.accept(actor, next.elapsed, performance.now() / 1000);
      }
      for (const id of presentations.keys()) if (!present.has(id)) presentations.delete(id);
    }
    for (const event of next.feed) if (!seenFeed.has(event.id)) { seenFeed.add(event.id); pendingFeed.push(event); }
    if (seenFeed.size > 300) { seenFeed.clear(); for (const event of next.feed) seenFeed.add(event.id); }
    for (const said of next.barks ?? []) if (!seenBarks.has(said.id)) { seenBarks.add(said.id); pendingBarks.push(said); }
    if (seenBarks.size > 300) { seenBarks.clear(); for (const said of next.barks ?? []) seenBarks.add(said.id); }
  }
  // A hosted simulation hands back the same state until its next one arrives; accepting it twice would stall the figures.
  const refresh = () => {
    if (!simulation) return;
    const next = simulation.snapshot(); if (remote && next === snapshot) return;
    accept(next);
    // A state is always a little old. It is held against the input it follows from, not against where the player has got to since.
    if (previousSelf?.alive && !previousSelf.vehicle && !spawnPending) reconciliation.acknowledge(inputsTaken(session.id), previousSelf);
  };
  const publish = () => {
    refresh();
    if (session.role !== 'host' || !snapshot) return;
    const acknowledgedInputs: Record<string, number> = {};
    for (const actor of snapshot.actors) {
      const acks = acknowledgements.get(actor.id), taken = inputsTaken(actor.id);
      while (acks && acks.length > 1 && acks[1].order <= taken) acks.shift();
      const ack = acks && acks[0].order <= taken ? acks[0] : undefined;
      if (ack && ack.deaths === actor.deaths && ack.vehicle === actor.vehicle) acknowledgedInputs[actor.id] = ack.sequence;
    }
    session.send({ type: 'arena-state', snapshot, started, matchId, acknowledgedInputs });
  };
  if (simulation) { simulation.preparePlayer(session.id); accept(simulation.snapshot()); }
  const peersChanged = () => {
    if (!simulation) return;
    const present = new Set(session.getPeers().map(peer => peer.id));
    for (const id of registered) if (id !== session.id && !present.has(id)) { simulation.removePlayer(id); registered.delete(id); acknowledgements.delete(id); peerInventories.delete(id); }
    publish();
  };
  const unsubscribePeers = session.onPeers(peersChanged);
  const unsubscribe = session.subscribe((from, payload) => {
    if (disposed || !object(payload)) return;
    if (simulation) {
      const peer = session.getPeers().find(candidate => candidate.id === from); if (!peer) return;
      if (payload.type === 'arena-hello' && payload.area === matchArea && (payload.mode??(options.environment?.teamDeathmatch?'team-deathmatch':undefined)) === matchMode && payload.story === matchTale && !registered.has(from)) {
        let raw: string;
        try { raw = JSON.stringify(payload.profile); } catch { return; }
        if (typeof raw !== 'string' || raw.length > 16_000) return;
        const guest = restoreProfile(raw), loadout = resolveLoadout(guest);
        peerInventories.set(from, guest);
        simulation.addPlayer(from, peer.name, loadout.armor, loadout.absorption, loadout.weapons, undefined, false, loadout.carriedFamilies, loadout.insert);
        simulation.preparePlayer(from);
        simulation.setPlayerEquipmentRentals(from, loadout.equipmentRentals, loadout.mobilityAid);
        // The host spends a guest's supplies from what they brought, as it already trusts the kit they brought.
        simulation.setPlayerSupplies(from, loadout.supplies); registered.add(from); publish();
      } else if (registered.has(from) && payload.type === 'arena-loadout' && Number.isSafeInteger(payload.request)) {
        const admitted = peerInventories.get(from), next = admitted && applyRespawnLoadout(spendRentalTime(admitted, snapshot?.actors.find(actor => actor.id === from)?.rentalTimeMs ?? 0), payload.selection);
        const loadout = next && resolveLoadout(next);
        const request = payload.request, deployment = payload.deployment === true;
        const reply = (accepted: boolean) => { if (accepted && deployment) publish(); session.send({ type: 'arena-loadout-result', request, accepted }, from); };
        if (!loadout) reply(false);
        else settle(deployment ? simulation.setStartingWeapons(from, loadout.weapons, loadout.carriedFamilies) : simulation.queuePlayerWeapons(from, loadout.weapons, loadout.carriedFamilies), accepted => reply(accepted === true));
      } else if (registered.has(from) && started && payload.type === 'arena-vehicle' && ['enter', 'exit', 'switch'].includes(String(payload.action)) && (payload.kind === undefined || isVehicleKind(payload.kind))) {
        settle(simulation.vehicleAction(from, payload.action as 'enter' | 'exit' | 'switch', payload.kind as VehicleKind | undefined), result => {
          const accepted = !!result;
          if (accepted) acknowledgements.delete(from);
          session.send({ type: 'arena-vehicle-result', accepted }, from); publish();
        });
      } else if (registered.has(from) && payload.type === 'arena-input' && validArenaInput(payload.input)) {
        const actor = snapshot?.actors.find(actor => actor.id === from);
        if (payload.sequence !== undefined) {
          if (!Number.isSafeInteger(payload.sequence) || (payload.sequence as number) <= 0 || payload.matchId !== matchId ||
            !actor?.alive || payload.deaths !== actor.deaths || payload.vehicle !== actor.vehicle ||
            (payload.sequence as number) <= (acknowledgements.get(from)?.at(-1)?.sequence ?? 0)) return;
          const order = submitInput(from, payload.input), acks = acknowledgements.get(from) ?? [];
          acks.push({ sequence: payload.sequence as number, deaths: actor.deaths, vehicle: actor.vehicle, order });
          if (acks.length > 256) acks.shift();
          acknowledgements.set(from, acks);
        } else { submitInput(from, payload.input); acknowledgements.delete(from); }
      }
      else if (registered.has(from) && started && payload.type === 'arena-pickup' && typeof payload.id === 'string' && payload.id.length <= 40) { if (simulation.pickupWeapon(from, payload.id)) publish(); }
      else if (registered.has(from) && started && payload.type === 'arena-shutter' && Number.isInteger(payload.i)) simulation.pullShutter(from, payload.i as number);
      else if (registered.has(from) && started && payload.type === 'arena-armor-pickup' && typeof payload.id === 'string' && payload.id.length <= 40) { if (simulation.pickupArmor(from, payload.id)) publish(); }
      else if (registered.has(from) && payload.type === 'arena-reload' && validWeaponIndex(payload.weapon)) simulation.reloadPlayer(from, payload.weapon, typeof payload.capacity === 'number' ? payload.capacity : undefined);
      else if (registered.has(from) && started && payload.type === 'throwGrenade' && validThrowGrenade(payload.grenade)) {
        const request = payload.request;
        settle(simulation.throwGrenade(from, payload.grenade), result => {
          const accepted = result === true;
          if (Number.isSafeInteger(request)) session.send({ type: 'grenade-result', request, accepted }, from);
          if (accepted) publish();
        });
      }
      else if (registered.has(from) && started && payload.type === 'arena-supply' && typeof payload.item === 'string' && payload.item.length <= 64) {
        const request = payload.request;
        settle(simulation.useSupply(from, payload.item), accepted => {
          if (Number.isSafeInteger(request)) session.send({ type: 'utility-result', request, accepted: accepted === true }, from);
          if (accepted) publish();
        });
      }
      else if (registered.has(from) && started && payload.type === 'merlion-action' && validMerlionAction(payload.action)) { if(simulation.merlionAction(from,payload.action))publish(); }
      else if (registered.has(from) && started && payload.type === 'facility-action' && typeof payload.site === 'string' && payload.site.length <= 100) { if (simulation.facilityAction(from, payload.site)) publish(); }
      else if (registered.has(from) && payload.type === 'streak-loadout') { if (simulation.configureStreaks(from, payload.loadout)) publish(); }
      else if (registered.has(from) && started && payload.type === 'streak-use' && isStreakId(payload.kind) && (payload.at === undefined || point(payload.at))) {
        const request = payload.request;
        settle(simulation.activateStreak(from, payload.kind, payload.at as ArenaPoint | undefined), result => {
          const accepted = result === true;
          if (Number.isSafeInteger(request)) session.send({ type: 'streak-result', request, accepted }, from);
          if (accepted) publish();
        });
      }
      else if (registered.has(from) && started && payload.type === 'arena-callout' && getPlayerCallout(payload.callout) && (payload.at === undefined || point(payload.at))) {
        if (simulation.callout(from, payload.callout as string, payload.at as ArenaPoint | undefined)) publish();
      }
      else if (registered.has(from) && started && payload.type === 'arena-stab' && point(payload.origin) && point(payload.direction)) {
        settle(simulation.stab(from, payload.origin, payload.direction), hit => { if (hit?.hitId) session.send({ type: 'arena-hit', hit }, from); publish(); });
      }
      else if (registered.has(from) && started && payload.type === 'arena-shot' && point(payload.origin) && point(payload.direction) && validWeaponIndex(payload.weapon)) {
        // Rounds fly, so the hit is usually sent when one lands (see deliverHits); an instant one is sent now.
        settle(simulation.shoot(from, payload.origin, payload.direction, payload.weapon, payload.maxDistance === undefined ? undefined : finite(payload.maxDistance) ? payload.maxDistance : 0), hit => {
          if (hit?.hitId) session.send({ type: 'arena-hit', hit }, from);
          refresh();
        });
      }
    } else if (from === hostId) {
      if (payload.type === 'streak-result' && Number.isSafeInteger(payload.request) && typeof payload.accepted === 'boolean') { const callback = streakRequests.get(payload.request as number); streakRequests.delete(payload.request as number); callback?.(payload.accepted); }
      if ((payload.type === 'grenade-result' || payload.type === 'utility-result') && Number.isSafeInteger(payload.request) && typeof payload.accepted === 'boolean' && utilityRequests.has(payload.request as number)) { const callback = utilityRequests.get(payload.request as number); utilityRequests.delete(payload.request as number); callback?.(payload.accepted); }
      if (payload.type === 'arena-vehicle-result' && payload.accepted === false) vehicleNotice = 'Seat unavailable. Board stopped vehicles; exits need clear ground. Land helicopters first.';
      if (payload.type === 'arena-loadout-result' && Number.isSafeInteger(payload.request) && typeof payload.accepted === 'boolean') {
        const done = loadoutRequests.get(payload.request as number);
        loadoutRequests.delete(payload.request as number); done?.(payload.accepted);
      }
      else if (payload.type === 'arena-state' && validArenaSnapshot(payload.snapshot, options.environment) && typeof payload.started === 'boolean') {
        if (typeof payload.matchId === 'string' && payload.matchId.length <= 100) {
          if (retiredMatches.has(payload.matchId)) return;
          if (matchId && payload.matchId === matchId && payload.snapshot.tick < lastTick) return;
          if (payload.matchId !== matchId) {
            if (matchId) retiredMatches.add(matchId);
            if (retiredMatches.size > 8) retiredMatches.delete(retiredMatches.values().next().value!);
            matchId = payload.matchId; localAdopted = false; reconciliation.reset(); presentations.clear();
          }
        }
        started = payload.started; accept(payload.snapshot);
        const self = payload.snapshot.actors.find(actor => actor.id === session.id);
        const ack = object(payload.acknowledgedInputs) ? payload.acknowledgedInputs[session.id] : undefined;
        if (self?.alive && !self.vehicle && !spawnPending && Number.isSafeInteger(ack)) reconciliation.acknowledge(ack as number, self);
        const sent = controlsSent.get(ack as number);
        if (sent !== undefined) {
          for (const key of controlsSent.keys()) if (key < (ack as number)) controlsSent.delete(key);
          // Controls go out twenty times a second, so on average half of that has passed since the last that are in.
          const taken = Math.max(0, Math.min(.5, (performance.now() - sent) / 1000 - .025)); controlDelay = controlDelay ? controlDelay + (taken - controlDelay) * .1 : taken;
        }
      }
      if (payload.type === 'arena-hit' && object(payload.hit) && (payload.hit.hitId === null || typeof payload.hit.hitId === 'string') && typeof payload.hit.killed === 'boolean' && finite(payload.hit.damage) && payload.hit.damage >= 0 && payload.hit.damage <= 200) pendingHit = payload.hit as unknown as ArenaShot;
    }
  });
  /** Hands each player the hits their rounds landed this step: ours to the HUD, a guest's over the wire. */
  function deliverHits() {
    if (!simulation) return;
    const own = mergeHits(simulation.takeHits(session.id)); if (own) pendingHit = own;
    for (const id of registered) if (id !== session.id) { const hit = mergeHits(simulation.takeHits(id)); if (hit) session.send({ type: 'arena-hit', hit }, id); }
  }
  let ownCorpse = false, ownCorpseShown = false, selfWasAlive = false;
  let lastTime = performance.now(), broadcastTime = 0;
  /** The tick a hosted simulation stood at when it was asked to reset, until its fresh state arrives. */
  let resetFrom: number | null = null;
  const timer = simulation ? setInterval(() => {
    const now = performance.now(); const dt = Math.min(3, (now - lastTime) / 1000); lastTime = now;
    if (disposed || !started) return;
    // The range is the player's own: its drill waits while they are in a menu.
    if (options.environment?.range && !lastInput?.playing) return;
    for (let remaining = dt; remaining > 0.000001; remaining -= Math.min(0.25, remaining)) simulation.step(Math.min(0.25, remaining));
    deliverHits();
    broadcastTime += dt;
    if (broadcastTime >= 0.1 - 1e-6) { broadcastTime = Math.max(0, broadcastTime - .1 * Math.floor((broadcastTime + 1e-6) / .1)); publish(); }
    else refresh();
  }, 50) : undefined;

  /** Ground under an actor, probed as the simulation stands bots, so crouching and jumping read on any deck. */
  let footing: ReturnType<typeof createVerticalMovement> | null = null;
  function groundBelow(x: number, z: number, eye: number) {
    footing ??= createVerticalMovement({ bounds: options.environment?.bounds ?? MARINA_BOUNDS, obstacles: options.obstacles, surfaces: getWalkSurfaces(scene), traversalObstacles: getTraversalObstacles(scene) });
    return footing.supportHeight(x, z, eye - .5, .35, .6) ?? cellarFloor(options.environment?.bounds ?? MARINA_BOUNDS, x, z, eye - 1.75) ?? 0;
  }
  const destination = new THREE.Vector3(), local = { x: 0, z: 0 };
  const overkillEffects = createOverkillEffects(scene, { ground: (x, z, y) => groundBelow(x, z, y + 1.1) });
  function startDeath(avatar: Avatar, actor: ArenaActor): NonNullable<Avatar['death']> {
    const still = { velocity: null, thrown: false, gone: false };
    const tier = options.reducedEffects?.() || actor.swimming || actor.vehicle || actor.transport || actor.horse?.mounted ? 'down' : overkillTier(actor.overkill);
    if (tier === 'down') return still;
    const at = avatar.root.position, from = actor.hurtFrom && Math.hypot(actor.hurtFrom.x - at.x, actor.hurtFrom.z - at.z) < 400 ? actor.hurtFrom : undefined;
    if (tier === 'thrown') { const launch = overkillThrow(actor.overkill ?? 0, { x: at.x, z: at.z, yaw: avatar.yaw }, from); return { velocity: new THREE.Vector3(launch.x, launch.y, launch.z), thrown: true, gone: false }; }
    overkillEffects.burst(tier, at, avatar.yaw, avatar.look, from);
    return { ...still, gone: true };
  }
  let frameParity = 0;
  const remoteHorses = new Map<string, ReturnType<typeof buildWhiteHorse>>();
  function animateAvatar(avatar: Avatar, actor: ArenaActor, dt: number) {
    const { rig, root } = avatar;
    avatar.parachute.visible = actor.alive && actor.parachuting === true;
    if (!actor.alive && avatar.alive) setAvatarDown(avatar, true);
    else if (actor.alive && !avatar.alive) { setAvatarDown(avatar, false); avatar.groundTimer = 0; }
    const respawned = actor.alive && !avatar.alive;
    avatar.alive = actor.alive;
    root.visible = actor.alive || (actor.id === session.id ? ownCorpseShown : rig.down && rig.downTime < ARENA_BODIES.seconds && !actor.vehicle && !actor.transport);
    // The first frame a body is seen down decides how it goes (overkill): where it stands, thrown, or in pieces.
    if (actor.alive) avatar.death = null;
    else if (root.visible && !avatar.death) avatar.death = startDeath(avatar, actor);
    if (avatar.death?.gone) root.visible = false;
    const viewer = snapshot?.actors.find(a => a.id === session.id);
    root.userData.arenaFriendly = !!viewer && !hostile(viewer,actor);
    avatar.reveal.visible = actor.alive && !!viewer && !!actor.markedBy?.some(id => { const caller = snapshot?.actors.find(a => a.id === id); return caller && (caller.id === viewer.id || !hostile(viewer, caller)); });
    updateWaterStatus(avatar,actor);
    if(avatar.bubble)avatar.bubble.sprite.position.y=avatar.waterStatus?.sprite.visible?3.1:2.72;
    avatar.health.visible = actor.alive; if (avatar.label) avatar.label.visible = actor.alive;
    if (!root.visible) { avatar.shots = actor.shots; avatar.stabs = actor.stabs?.count ?? 0; avatar.lastHealth = actor.health + actor.armor; avatar.lastHurt = actor.hurtFrom?.serial ?? 0; avatar.lastJolt = actor.jolt?.serial ?? 0; return; }
    avatar.groundTimer -= dt;
    if (actor.ground !== undefined) avatar.ground = actor.ground;
    else if (avatar.groundTimer <= 0) { avatar.groundTimer = .12; avatar.ground = groundBelow(actor.x, actor.z, actor.y); }
    const gunner = actor.vehicle === 'car' && actor.seat === 1, seated = !!actor.horse?.mounted || !!actor.transport || !!actor.vehicle && !gunner;
    const eyeAbove = actor.y - avatar.ground;
    const crouch = actor.swimming || actor.transport || actor.vehicle || actor.prone ? 0 : Math.max(0, Math.min(1, (1.75 - eyeAbove) / (1.75 - 1.15)));
    const airborne = !actor.horse?.mounted && !actor.transport && !actor.vehicle && !actor.prone && eyeAbove > 1.95;
    const feet = actor.swimming ? actor.y-1.75 : seated ? actor.y - 1.2 : actor.vehicle ? actor.y - 1.75 : actor.prone ? actor.y - PRONE_EYE_HEIGHT : crouch > .02 ? avatar.ground : Math.max(avatar.ground, actor.y - 1.75);
    destination.set(actor.x, feet, actor.z);
    avatar.previous.copy(root.position);
    if (actor.alive) {
      if (!authority || actor.transport) root.position.copy(destination);
      else root.position.lerp(destination, respawned || root.position.distanceTo(destination) > 7 ? 1 : 1 - Math.exp(-15 * dt));
    } else if (avatar.death?.velocity) {
      const flight = avatar.death.velocity;
      flight.y -= THROWN_GRAVITY * dt; root.position.addScaledVector(flight, dt);
      const floor = groundBelow(root.position.x, root.position.z, root.position.y + 1.7);
      if (flight.y <= 0 && root.position.y <= floor) { root.position.y = floor; avatar.death.velocity = null; }
    }
    // Velocity from what is rendered, so the stride matches the glide.
    const moved = avatar.previous.distanceTo(root.position);
    if (dt > 0) avatar.velocity.lerp(moved > 3 ? destination.set(0, 0, 0) : destination.subVectors(root.position, avatar.previous).divideScalar(dt), 1 - Math.exp(-10 * dt));
    const turnStep = wrapAngle(actor.yaw - avatar.yaw) * (respawned || !authority ? 1 : 1 - Math.exp(-14 * dt));
    avatar.yaw = wrapAngle(avatar.yaw + turnStep);
    root.rotation.set(0, avatar.yaw, 0);
    // Pitch eases as yaw does, so a correction between snapshots is a nod, not a jerk.
    avatar.pitch += (actor.pitch - avatar.pitch) * (respawned || !authority ? 1 : 1 - Math.exp(-14 * dt));
    const cos = Math.cos(avatar.yaw), sin = Math.sin(avatar.yaw);
    local.x = avatar.velocity.x * cos - avatar.velocity.z * sin; local.z = avatar.velocity.x * sin + avatar.velocity.z * cos;
    if (actor.shots > avatar.shots) { avatar.fired = true; avatar.fireTimer = 1.6; rig.fire(); }
    if ((actor.stabs?.count ?? 0) > avatar.stabs) rig.stab(actor.stabs!.back); avatar.stabs = actor.stabs?.count ?? 0;
    // Plates count: a round the armour takes still rocks whoever wears it. Gas and other small ticks do not.
    const vitals = actor.health + actor.armor, hurt = actor.hurtFrom, fresh = !!hurt && hurt.serial !== avatar.lastHurt;
    const wounded = actor.alive ? flinchStrength(avatar.lastHealth - vitals, avatar.maxHealth, fresh && !!hurt.blast) : 0;
    // A teammate's round takes nothing off them, so it says for itself how hard it landed. A real hit outranks it.
    const jolt = !wounded && actor.alive && actor.jolt && actor.jolt.serial !== avatar.lastJolt ? actor.jolt : undefined;
    const strength = jolt?.strength ?? wounded, from = jolt ?? (fresh ? hurt : undefined);
    if (strength > 0) {
      // Where it came from in the body's frame, clockwise from straight ahead (-z), when this hit says.
      const dx = from ? from.x - root.position.x : 0, dz = from ? from.z - root.position.z : 0;
      rig.flinch(strength, from && Math.hypot(dx, dz) > .05 ? Math.atan2(dx * cos - dz * sin, -(dx * sin + dz * cos)) : undefined);
    }
    avatar.shots = actor.shots; avatar.lastHealth = vitals; avatar.lastHurt = hurt?.serial ?? 0; avatar.lastJolt = actor.jolt?.serial ?? 0;
    avatar.fireTimer = Math.max(0, avatar.fireTimer - dt); avatar.flash = Math.max(0, avatar.flash - dt);
    // Nothing fired, nothing taken and nobody in the sights for a while: the weapon comes down to a carry.
    avatar.calm = avatar.fireTimer > 0 || strength > 0 || actor.knife || actor.aiming || !actor.alive ? 0 : avatar.calm + dt;
    const speed = Math.hypot(local.x, local.z);
    if (avatar.halo) {
      const { mesh, material } = avatar.halo, shield = actor.alive ? actor.shield ?? 0 : 0;
      mesh.visible = shield > 0;
      if (mesh.visible) {
        avatar.halo.time += dt;
        // Standing, it wraps the body; crouched, it sinks with it; prone, it lies along the body behind the head.
        if (actor.prone) { mesh.rotation.set(Math.PI / 2, 0, 0); mesh.position.set(0, .3, .5); mesh.scale.set(1, 1, .8); }
        else { mesh.rotation.set(0, 0, 0); mesh.scale.set(1, 1 - crouch * .3, 1); mesh.position.set(0, .92 * (1 - crouch * .3), 0); }
        material.uniforms.opacity.value = Math.min(1, shield / HALO_FADE) * (.8 + .2 * Math.sin(avatar.halo.time * 6));
      } else avatar.halo.time = 0;
    }
    if (rig.weapon) rig.weapon.visible = actor.aircrew !== 'pilot' && (!actor.swimming || actor.weapon===2 && speed<.12);
    if (avatar.load?.kind !== actor.carrying) {
      avatar.load?.mesh.removeFromParent();
      avatar.load = actor.carrying && options.stock ? { kind: actor.carrying, mesh: loadUp(rig, avatar.look, options.stock, actor.carrying) } : null;
    }
    const laden = isHeavy(actor.carrying);
    if (options.guns && rig.weapon?.visible) armFigure(avatar, actor);
    // Off screen, or far enough to be a few pixels tall, the pose is skipped or halved. The root still moves every frame.
    const detail = options.figureDetail?.(root.position) ?? FIGURE_POSE.full;
    avatar.unposed += dt;
    if (detail === FIGURE_POSE.none || detail === FIGURE_POSE.half && ((frameParity ^ avatar.poseSlot) & 1) === 1 && avatar.unposed < .1) rig.age(dt);
    else {
      // Prone and crouched it stays on the weapon: somebody down behind cover is not standing about.
      const atEase = avatar.calm >= FIGURE_AT_EASE.after && !actor.prone && crouch < .3 && !seated && !airborne;
      const posing = actor.gesture?.id;
      const drive: CharacterDrive = {
        velocity: actor.transport || actor.vehicle ? { x: 0, z: 0 } : local, turn: actor.transport || actor.vehicle ? 0 : turnStep / Math.max(dt, 1e-3), pitch: avatar.pitch,
        water: actor.bot && (actor.conditions?.['water-eyes']?.remaining??0)>0 ? ((actor.conditions?.['water-eyes']?.strength??0)>.8?'cannon':'mist') : undefined,
        swimming:actor.swimming && !(actor.weapon===2 && speed<.12),
        crouch: posing === 'sit' ? 0 : crouch, prone: !!actor.prone, slide: !actor.bot && !seated && looksLikeSlide(crouch, speed) ? 1 : 0, seated, driving: seated && (actor.seat === 0 || !!actor.transport && !rifleSeat(actor.aircrew)),
        // A diving figure keeps its flat pose along the ground rather than crawling at a sprint.
        airborne: airborne || !actor.bot && looksLikeDive(!!actor.prone, speed),
        aim: posing || laden || actor.healing !== undefined || (actor.conditions?.['water-eyes']?.strength??0)>.8 || atEase ? 0 : avatar.fireTimer > 0 || speed < 1.2 || actor.prone ? 1 : .15,
        ...(atEase ? { carry: avatar.carry } : {}),
        ...(laden ? { gesture: 'carry' as const, handsFree: true } : posing === 'sit' ? { sitting: true } : posing ? { gesture: posing, handsFree: true } : {}),
        ...(actor.healing !== undefined ? { healing: actor.healing } : {}), ...(actor.knife ? { knife: true } : {}),
        bailoutAge: actor.bailoutAt === undefined ? undefined : Math.min(BAILOUT_ROLL_SECONDS, (snapshot?.elapsed ?? 0) - actor.bailoutAt + (performance.now() - snapshotAt) / 1000),
      };
      // Back in view after a while: the smoothed pose catches up now, not over the next few frames.
      if (avatar.unposed - dt >= FIGURE_SETTLE_AFTER) { rig.update(.1, drive); rig.update(.1, drive); rig.update(dt, drive); }
      else rig.update(avatar.unposed, drive);
      avatar.unposed = 0;
    }
    avatar.health.scale.x = Math.max(0.01, 0.75 * actor.health / avatar.maxHealth);
    if (avatar.fired) { avatar.fired = false; if (actor.alive && rig.muzzle && rig.weapon?.visible && !options.onShot?.(rig.muzzle, actor)) avatar.flash = .085; }
    if (avatar.muzzle) avatar.muzzle.visible = avatar.flash > 0 && actor.alive && !!rig.weapon?.visible;
    if (avatar.glint) {
      // A flicker, not a lamp: bright enough to find on a skyline, brief enough to miss.
      avatar.glint.visible = !!actor.aiming && actor.alive;
      if (avatar.glint.visible) { const pulse = .6 + .4 * Math.sin(performance.now() / 90); avatar.glint.scale.setScalar(.55 + pulse * .5); avatar.glint.material.opacity = .55 + pulse * .45; }
    }
  }
  function update(dt: number, input: ArenaInput): ArenaRuntimeFrame {
    if (disposed) return { snapshot: null, self: null, connected: false, started: false, hit: null, feed: [], spawn: false, barks: [] };
    dt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.25)) : 0;
    const connected = (session.isConnected?.() ?? true) && (authority || !!hostId && session.getPeers().some(peer => peer.id === hostId));
    if (!connected) { for (const done of loadoutRequests.values()) done(false); loadoutRequests.clear(); }
    inputTime += dt; helloTime += dt;
    // A hosted simulation's states arrive between frames; take the newest now, not at the next 50 ms timer.
    if (remote) {
      deliverHits(); const had = snapshot; refresh();
      // A hosted simulation's state after a reset arrives a moment after the call. Only then does the new match
      // get its id: a guest drops any state of a match that is older than one it has seen, so the last state of
      // the old match must not go out under the new one's name.
      if (resetFrom !== null && snapshot && snapshot.tick < resetFrom) { resetFrom = null; matchId = newMatchId(); publish(); }
      // Before a match starts nothing broadcasts on a timer: guests are sent a roster change when its state arrives.
      else if (!started && snapshot !== had) publish();
    }
    let self = snapshot?.actors.find(actor => actor.id === session.id) ?? null;
    if (!authority && !self && connected && helloTime >= 1) { helloTime = 0; session.send({ type: 'arena-hello', profile, area:matchArea,mode:matchMode,...(matchTale?{story:matchTale}:{}) }); }
    self = snapshot?.actors.find(actor => actor.id === session.id) ?? null;
    if (validArenaInput(input)) lastInput = { ...input };
    if (simulation && input.playing && !started) { started = true; lastTime = performance.now(); remote?.setRunning(true); publish(); }
    // Never overwrite an authoritative spawn with the renderer's previous position.
    if (localAdopted && !spawnPending && validArenaInput(input)) {
      if (simulation) submitInput(session.id, input);
      else if (self && connected && inputTime >= 1 / 20) { inputTime %= 1 / 20; sendInput(input); }
    }
    const activeIds = new Set<string>(); frameParity ^= 1;
    overkillEffects.update(dt);
    // The player has no figure of their own, except the body the death camera looks at. Loading in dead has none.
    ownCorpse = !!self && !self.alive && (ownCorpse || selfWasAlive); selfWasAlive = !!self?.alive;
    if (!ownCorpse) ownCorpseShown = false;
    let figuresAdded = false, tubesLeft = 1; const gunsBefore = options.guns?.size; options.guns?.work();
    const figures = !options.reducedEffects?.();
    let figuresLeft = options.figuresPerFrame ?? Infinity, shownActors = snapshot?.actors ?? [];
    if (self && shownActors.filter(actor => !avatars.has(actor.id)).length > figuresLeft) {
      const away = (actor: { x: number; z: number }) => Math.hypot(actor.x - self.x, actor.z - self.z);
      shownActors = [...shownActors].sort((a, b) => away(a) - away(b));
    }
    for (const actor of shownActors) {
      if (actor.id === session.id && !ownCorpse) continue;
      activeIds.add(actor.id);
      const shown = actor.transport ? actor : presentations.get(actor.id)?.sample(performance.now() / 1000) ?? actor;
      let avatar = avatars.get(actor.id);
      // Back on their feet somewhere else: the body stays, and another figure gets up.
      if (avatar && shown.alive && !avatar.alive && avatar.root.visible) { avatars.delete(actor.id); leaveBody(actor.id, avatar); avatar = undefined; }
      if (!avatar && (avatar = takeSpare(actor, figures))) avatars.set(actor.id, avatar);
      if (!avatar && figuresLeft-- <= 0) continue;
      if (avatar && avatar.key !== avatarKey(actor, figures)) { discard(avatar); avatars.delete(actor.id); avatar = undefined; }
      if (!avatar) { avatar = createAvatar(actor, figures); avatars.set(actor.id, avatar); scene.add(avatar.root); avatar.root.position.set(actor.x, actor.y - 1.75, actor.z); avatar.previous.copy(avatar.root.position); figuresAdded = true; }
      if (actor.id === session.id && !avatar.rig.down) { setAvatarDown(avatar, true); avatar.root.position.y = actor.swimming ? actor.y - 1.75 : actor.ground ?? groundBelow(actor.x, actor.z, actor.y); avatar.previous.copy(avatar.root.position); }
      animateAvatar(avatar, shown, dt);
      // One a frame: the first with each head has to be fitted.
      if (tubesLeft && avatar.rig.wearTube(tubesDown ? avatar.tube : 0)) { tubesLeft--; figuresAdded = true; }
      if (!shown.alive && avatar.root.visible && actor.id !== session.id && !spares.has(actor.id) && !bodies.some(body => body.id === actor.id) && figuresLeft-- > 0) {
        const spare = createAvatar(actor, figures); spare.alive = false; setAvatarDown(spare, true); spare.root.visible = false;
        spares.set(actor.id, spare); scene.add(spare.root); figuresAdded = true;
      }
    }
    for (let i = bodies.length - 1; i >= 0; i--) {
      const { avatar } = bodies[i]; avatar.rig.age(dt);
      if (avatar.rig.downTime >= ARENA_BODIES.seconds) putBack(bodies.splice(i, 1)[0]);
    }
    for (const actor of snapshot?.actors ?? []) {
      if (!actor.horse || actor.id === session.id) continue;
      const h = actor.horse, avatar = avatars.get(actor.id);
      let model = remoteHorses.get(actor.id);
      if (!model) { model = buildWhiteHorse(); scene.add(model.root); remoteHorses.set(actor.id, model); }
      const ridden = h.mounted && avatar && actor.alive;
      model.root.position.set(ridden ? avatar.root.position.x : h.x, ridden ? avatar.root.position.y + 1.2 - RIDER_EYE : h.y, ridden ? avatar.root.position.z : h.z);
      model.root.rotation.y = ridden ? avatar.yaw : h.yaw;
      model.update(ridden ? avatar.velocity.length() : 0, dt);
    }
    for (const [id, model] of remoteHorses) if (!snapshot?.actors.some(a => a.id === id && a.horse)) {
      model.root.removeFromParent(); disposeModel(model.root); remoteHorses.delete(id);
    }
    if (figuresAdded || options.guns?.size !== gunsBefore) options.onFiguresAdded?.();
    const listener = self ?? (validArenaInput(input) ? { ...input, bot: false, faction: 'armed-forces' } : null), now = performance.now();
    for (const said of pendingBarks) {
      const speaker = snapshot?.actors.find(actor => actor.id === said.actor), avatar = avatars.get(said.actor);
      if (!speaker || !avatar || !speaker.alive || !listener || self?.conditions?.deafened) continue;
      // Over a friendly head anywhere in sight; an enemy's only when near enough to overhear.
      const range = said.kind !== 'callout' && hostile(listener, speaker) ? heardFrom(speaker, said.text, BARK_RANGE.overheard) : BARK_RANGE.bubble;
      if (Math.hypot(speaker.x - listener.x, speaker.z - listener.z) <= range) showBubble(avatar, said.text, arenaRoleColor(speaker));
    }
    for (const avatar of avatars.values()) if (avatar.bubble?.sprite.visible && (self?.conditions?.deafened || now > avatar.bubble.until || !avatar.alive)) avatar.bubble.sprite.visible = false;
    for (const [id, avatar] of avatars) if (!activeIds.has(id)) {
      avatars.delete(id);
      // The player's own body, once they are up again.
      if (id === session.id && self?.alive && avatar.rig.down && avatar.root.visible) leaveBody(id, avatar); else discard(avatar);
    }
    for (const [id, spare] of spares) if (!snapshot?.actors.some(actor => actor.id === id)) { spares.delete(id); discard(spare); }
    const correction = self?.alive && !self.vehicle && localAdopted && !spawnPending
      ? reconciliation.correct(input, dt, authority)
      : null;
    const frame = { snapshot, self, connected, started, hit: pendingHit, feed: pendingFeed, spawn: spawnPending, correction: correction && authority ? self! : correction?.point, hardCorrection: correction?.hard, vehicleNotice, barks: pendingBarks };
    vehicleNotice = '';
    pendingHit = null; pendingFeed = []; pendingBarks = []; if (spawnPending) localAdopted = true; spawnPending = false;
    return frame;
  }
  function sendInput(input: ArenaInput) {
    const self = snapshot?.actors.find(actor => actor.id === session.id);
    if (!self || !matchId) return;
    const sequence = ++inputSequence;
    if (!self.vehicle) { reconciliation.record(sequence, input); controlsSent.clear(); }
    else { controlsSent.set(sequence, performance.now()); if (controlsSent.size > 64) controlsSent.delete(controlsSent.keys().next().value!); }
    session.send({ type: 'arena-input', input, sequence, matchId, deaths: self.deaths, vehicle: self.vehicle });
  }
  function vehicleAction(action: 'enter' | 'exit' | 'switch', kind?: VehicleKind) {
    if (disposed || !started || !localAdopted) return;
    if (simulation) {
      const refused = () => { vehicleNotice = 'Seat unavailable. Board stopped vehicles; exits need clear ground. Land helicopters first.'; };
      if (!simulation.vehicleAction(session.id, action, kind)) refused();
      else if (remote) void remote.lastAnswer().then(accepted => { if (!accepted && !disposed) refused(); });
      publish();
    } else session.send({ type: 'arena-vehicle', action, kind });
  }
  function triggerProxyOperation() {
    if (disposed || session.role!=='solo' || !simulation) return false;
    const accepted=simulation.triggerProxyOperation(); publish(); return accepted;
  }
  /**
   * `settled` hears the simulation's own answer: at once from one on this thread, a moment later from a hosted
   * one, whose provisional yes is what this returns. Whatever must not happen on a refusal belongs in `settled`.
   */
  function proxyAction(action: ProxyAction, settled?: (accepted: boolean) => void) {
    if (disposed || !started || !localAdopted || session.role !== 'solo' || !simulation) { settled?.(false); return false; }
    const accepted=simulation.proxyAction(session.id,action);
    if (remote) void remote.lastAnswer().then(ok => { if (!disposed) settled?.(ok === true); }); else settled?.(accepted);
    publish(); return accepted;
  }
  function merlionAction(action: MerlionAction) {
    if(disposed||!started||!localAdopted||!validMerlionAction(action))return;
    if(simulation){simulation.merlionAction(session.id,action);publish();}
    else session.send({type:'merlion-action',action});
  }
  function facilityAction(site: string) {
    if (disposed || !started || !localAdopted || typeof site !== 'string' || site.length > 100) return;
    if (simulation) { simulation.facilityAction(session.id, site); publish(); }
    else session.send({ type: 'facility-action', site });
  }
  function chooseRespawn(zone: string) {
    if (disposed || !started || session.role !== 'solo' || !simulation) return false;
    const accepted = simulation.choosePlayerRespawn(session.id, zone); publish(); return accepted;
  }
  function setAutoRespawn(automatic: boolean) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    const accepted = simulation.setPlayerAutoRespawn(session.id, automatic); publish(); return accepted;
  }
  function selectDeployment(pointId: string) {
    if (disposed || started || session.role !== 'solo' || !simulation || !simulation.setPlayerDeployment(session.id, pointId)) return false;
    previousSelf = null; spawnPending = true; localAdopted = false; reconciliation.reset(); publish();
    return true;
  }
  function shoot(origin: ArenaPoint, direction: ArenaPoint, weapon: number, maxDistance = weaponRange(FPS_WEAPONS[weapon]), prone = lastInput?.prone ?? false) {
    if (disposed || !started || !localAdopted) return;
    // A shot means the reload is over: say so first, or the host would still be
    // reloading this frame (an interrupted reload) and refuse the round.
    const freshInput = lastInput ? { ...lastInput, prone, weapon, reloading: false, x: origin.x, y: origin.y, z: origin.z } : null;
    if (simulation) {
      if (freshInput && validArenaInput(freshInput)) submitInput(session.id, freshInput);
      const shot = simulation.shoot(session.id, origin, direction, weapon, maxDistance); if (shot.hitId) pendingHit = shot;
      if (remote) void remote.lastAnswer().then(landed => { const hit = mergeHits([...(pendingHit ? [pendingHit] : []), landed as ArenaShot]); if (hit && !disposed) pendingHit = hit; });
      refresh();
    } else {
      if (freshInput && validArenaInput(freshInput)) sendInput(freshInput);
      session.send({ type: 'arena-shot', origin, direction, weapon, maxDistance });
    }
  }
  /** One jab of the knife from where the player stands. What it lands on comes back as a hit does. */
  function stab(origin: ArenaPoint, direction: ArenaPoint) {
    if (disposed || !started || !localAdopted) return;
    const freshInput = lastInput ? { ...lastInput, reloading: false, x: origin.x, y: origin.y, z: origin.z } : null;
    if (simulation) {
      if (freshInput && validArenaInput(freshInput)) submitInput(session.id, freshInput);
      settle(simulation.stab(session.id, origin, direction), hit => { const merged = mergeHits([...(pendingHit ? [pendingHit] : []), hit]); if (merged) pendingHit = merged; });
      refresh();
    } else { if (freshInput && validArenaInput(freshInput)) sendInput(freshInput); session.send({ type: 'arena-stab', origin, direction }, hostId); }
  }
  function pickupArmor(id: string) {
    if (disposed || !started || !localAdopted || options.environment?.endless) return;
    if (lastInput) { if (simulation) submitInput(session.id, lastInput); else sendInput(lastInput); }
    if (simulation) { if (simulation.pickupArmor(session.id, id)) publish(); }
    else session.send({ type: 'arena-armor-pickup', id }, hostId);
  }
  /** Pulls down or lifts the shutter at `i` in the match's list of props. */
  function pullShutter(i: number) {
    if (disposed || !started || !localAdopted) return;
    if (lastInput) { if (simulation) submitInput(session.id, lastInput); else sendInput(lastInput); }
    if (simulation) simulation.pullShutter(session.id, i); else session.send({ type: 'arena-shutter', i }, hostId);
  }
  function pickupWeapon(id: string) {
    if (disposed || !started || !localAdopted || options.environment?.endless) return;
    // Submit the latest legal movement before the reach check.
    if (lastInput) { if (simulation) submitInput(session.id, lastInput); else sendInput(lastInput); }
    if (simulation) { if (simulation.pickupWeapon(session.id, id)) publish(); }
    else session.send({ type: 'arena-pickup', id }, hostId);
  }
  function reload(weapon: number, capacity?: number) {
    if (disposed || !localAdopted) return;
    const freshInput = lastInput ? { ...lastInput, weapon, reloading: true } : null;
    if (simulation) {
      if (freshInput && validArenaInput(freshInput)) submitInput(session.id, freshInput);
      simulation.reloadPlayer(session.id, weapon, capacity);
    } else {
      if (freshInput && validArenaInput(freshInput)) sendInput(freshInput);
      session.send({ type: 'arena-reload', weapon, capacity });
    }
  }
  /** A callout from the wheel, by id; `at` is where a pinging one points. The host says it, so it arrives back in a frame's barks. */
  function configureStreaks(loadout: StreakId[]) {
    if (disposed) return false;
    if (simulation) { const ok = simulation.configureStreaks(session.id, loadout); if (ok) publish(); return ok; }
    session.send({ type: 'streak-loadout', loadout }); return true;
  }
  function activateStreak(kind: StreakId, at?: ArenaPoint, result?: (accepted: boolean) => void) {
    if (disposed || !started || !localAdopted || !isStreakId(kind) || streakRequests.size >= 8) { result?.(false); return false; }
    if (remote) { simulation!.activateStreak(session.id, kind, at); void remote.lastAnswer().then(ok => { if (!disposed) result?.(ok === true); }); return true; }
    if (simulation) { const ok = simulation.activateStreak(session.id, kind, at); if (ok) publish(); result?.(ok); return ok; }
    const request = ++streakRequest; if (result) streakRequests.set(request, result);
    session.send({ type: 'streak-use', kind, request, ...(at ? { at } : {}) }); return true;
  }
  function callout(id: string, at?: ArenaPoint) {
    if (disposed || !started || !localAdopted || !getPlayerCallout(id) || (at !== undefined && !point(at))) return;
    if (simulation) { if (simulation.callout(session.id, id, at)) publish(); }
    else session.send({ type: 'arena-callout', callout: id, ...(at ? { at } : {}) });
  }
  function reset() { if (!simulation || disposed) return; const from = snapshot?.tick ?? 0; simulation.reset(); for (const actor of simulation.snapshot().actors) simulation.preparePlayer(actor.id); if (remote && from > 0) resetFrom = from; else matchId = newMatchId(); acknowledgements.clear(); reconciliation.reset(); broadcastTime = 0; started = false; remote?.setRunning(false); localAdopted = false; previousSelf = null; seenFeed.clear(); seenBarks.clear(); publish(); }
  function queueRespawnLoadout(selection: RespawnLoadoutSelection, deployment = false): Promise<boolean> {
    const next = applyRespawnLoadout(spendRentalTime(inventory, snapshot?.actors.find(actor => actor.id === session.id)?.rentalTimeMs ?? 0), selection);
    if (disposed || !next) return Promise.resolve(false);
    const loadout = resolveLoadout(next);
    if (simulation) {
      const accepted = deployment ? simulation.setStartingWeapons(session.id, loadout.weapons, loadout.carriedFamilies) : simulation.queuePlayerWeapons(session.id, loadout.weapons, loadout.carriedFamilies);
      if (accepted && deployment) publish();
      // A hosted simulation's own word follows its provisional yes; this caller can wait for it.
      return remote ? remote.lastAnswer().then(ok => ok === true) : Promise.resolve(accepted);
    }
    if (!hostId || !snapshot?.actors.some(actor => actor.id === session.id) || !(session.isConnected?.() ?? true)) return Promise.resolve(false);
    return new Promise(resolve => { const request = ++loadoutRequest; loadoutRequests.set(request, resolve); session.send({ type: 'arena-loadout', request, selection, deployment }, hostId); });
  }
  function updateLoadout(nextProfile: ArmoryProfile, fieldSupplies?: Record<string, number>) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    profile = options.environment?.proxies ? restoreFieldProfile(nextProfile, { deferRentalExpiry: true }) : restoreProfile(JSON.stringify(nextProfile));
    const loadout = resolveLoadout(profile, { deferRentalExpiry: session.role === 'solo' });
    simulation.setPlayerEquipmentRentals(session.id, loadout.equipmentRentals, loadout.mobilityAid);
    simulation.setPlayerSupplies(session.id, fieldSupplies ?? loadout.supplies);
    simulation.setPlayerLoadout(session.id, loadout.armor, loadout.absorption, loadout.weapons, loadout.carriedFamilies, loadout.insert); publish(); return true;
  }
  /** The range only: what the player now carries, a gun off the wall included, which no saved profile holds. */
  function wearRange(loadout: ResolvedLoadout, supplies: Record<string, number>) {
    if (disposed || !options.environment?.range || !simulation) return;
    simulation.setPlayerEquipmentRentals(session.id, loadout.equipmentRentals, loadout.mobilityAid); simulation.setPlayerSupplies(session.id, supplies);
    simulation.setPlayerLoadout(session.id, loadout.armor, loadout.absorption, loadout.weapons, loadout.carriedFamilies, loadout.insert); publish();
  }
  /** Debug, solo only: puts the player somewhere without their walking there. */
  function placePlayer(at: ArenaPoint) { if (!disposed && session.role === 'solo' && point(at)) { simulation?.placePlayer(session.id, at); refresh(); } }
  function endRangeDrill() { if (!disposed) { simulation?.endRangeDrill(); refresh(); } }
  function setRangeDrill(drill: RangeDrillId) { if (!disposed) { simulation?.setRangeDrill(drill); refresh(); } }
  function stationVehicle(kind: VehicleKind, spawn: VehicleSpawn) { if (!disposed) { simulation?.stationVehicle(kind, spawn); refresh(); } }
  function setVitals(vitals: Partial<ArenaVitals>) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    simulation.setPlayerVitals(session.id, vitals); publish(); return true;
  }
  /** Expedition pickups come from the local solo loot ledger. */
  function setFieldSupplies(held: Record<string, number>, rechargeItem?: string) {
    if (session.role === 'solo' && simulation) simulation.setPlayerSupplies(session.id, held, rechargeItem);
  }
  function throwGrenade(grenade: ThrowGrenade, result?: (accepted: boolean) => void) {
    if (disposed || !started || !localAdopted || !validThrowGrenade(grenade) || utilityRequests.size >= 24) { result?.(false); return false; }
    if (remote) { simulation!.throwGrenade(session.id, grenade); void remote.lastAnswer().then(accepted => { if (!disposed) result?.(accepted === true); }); return true; }
    if (simulation) { const accepted = simulation.throwGrenade(session.id, grenade); if (accepted) publish(); result?.(accepted); return accepted; }
    const request = ++utilityRequest; utilityRequests.set(request, result);
    session.send({ type: 'throwGrenade', grenade, request }); return true;
  }
  function useSupply(itemId: string, result?: (accepted: boolean) => void) {
    if (disposed || !started || !localAdopted || utilityRequests.size >= 24) { result?.(false); return; }
    if (simulation) {
      settle(simulation.useSupply(session.id, itemId), accepted => {
        if (accepted) publish();
        result?.(accepted === true);
      });
    } else {
      const request = ++utilityRequest;
      utilityRequests.set(request, result);
      session.send({ type: 'arena-supply', item: itemId, request });
    }
  }
  function setHealthMultiplier(multiplier: 1 | 5 | 10, regeneration = false) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    simulation.setPlayerHealthMultiplier(session.id, multiplier, regeneration); publish(); return true;
  }
  /** Debug, solo only: remove a living bot, as the console's `rm` does. */
  function eliminateActor(id: string, overkill = 0) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    simulation.eliminateActor(session.id, id, overkill); publish(); return true;
  }
  /** Debug, solo only: start one of this map's Levolution events now. */
  function triggerLevolution(binding: string, refused?: () => void): unknown {
    if (disposed || session.role !== 'solo' || !simulation) return null;
    const event = simulation.triggerLevolution(binding); publish();
    // A hosted simulation says a moment later whether it began; `refused` is told if it did not.
    if (remote) { void remote.lastAnswer().then(began => { if (!began && !disposed) refused?.(); }); return true; }
    return event;
  }
  /** Solo only: guests could not see an event a private host started for itself. */
  function triggerEvent(kind: string, target?: CombatPlane, refused?: () => void): unknown {
    if (disposed || session.role !== 'solo' || !simulation) return null;
    const event = simulation.triggerEvent(kind, target); publish();
    if (remote) { void remote.lastAnswer().then(began => { if (!began && !disposed) refused?.(); }); return true; }
    return event;
  }
  let told = '', tubesDown = false;
  /** What the hour and weather on this screen do to the bots, and whether those with night vision are seen in it. Only a host has bots to tell, and only a change is worth telling. */
  function setConditions(darkness: number, weather: WeatherId) {
    tubesDown = tubesWorn(darkness, tubesDown);
    const dark = Math.round(darkness * 20) / 20, now = `${dark} ${weather}`;
    if (!simulation || disposed || now === told) return;
    told = now; simulation.setConditions({ darkness: dark, weather });
  }
  function setCombatEvents(enabled: boolean) {
    if (disposed || session.role !== 'solo' || !simulation) return false;
    simulation.setCombatEvents(enabled); return true;
  }
  function dispose() {
    for (const done of loadoutRequests.values()) done(false); loadoutRequests.clear();
    for (const callback of streakRequests.values()) callback(false); streakRequests.clear();
    for (const callback of utilityRequests.values()) callback?.(false); utilityRequests.clear();
    if (disposed) return; disposed = true; clearInterval(timer); unsubscribe(); unsubscribePeers();
    remote?.setRunning(false); remote?.dispose?.();
    overkillEffects.dispose();
    for (const avatar of [...avatars.values(), ...bodies.map(body => body.avatar), ...spares.values()]) discard(avatar);
    bodies.length = 0; spares.clear();
    for (const model of remoteHorses.values()) { model.root.removeFromParent(); disposeModel(model.root); }
    remoteHorses.clear();
    avatars.clear(); presentations.clear(); reconciliation.reset();
  }
  function presentVehicleRiders(states: readonly VehicleState[]) {
    for (const actor of snapshot?.actors ?? []) {
      if (!actor.vehicle || actor.seat === undefined) continue;
      const avatar = avatars.get(actor.id), vehicle = states.find(v => v.kind === actor.vehicle);
      if (!avatar || !vehicle) continue;
      const eye = seatPoint(vehicle, actor.seat);
      avatar.root.position.set(eye.x, eye.y - (actor.vehicle === 'car' && actor.seat === 1 ? 1.75 : 1.2), eye.z);
    }
  }
  return {
    armSteps,
    /** Seconds between giving a vehicle its controls and seeing them in a state; nothing for whoever hosts. */
    get controlDelay() { return controlDelay; },
    placePlayer, wearRange, endRangeDrill, setRangeDrill, stationVehicle,
    navigationGraphStatus: () => simulation?.navigationGraphStatus() ?? null,
    /**
     * The crew that crosses with the player's vehicle, or null if they cannot cross. A hosted simulation answers
     * a frame or two after it is asked: until then this is `undefined`, and the caller asks again next frame.
     */
    vehicleTravel(district: string): import('./arena-rules').VehicleCrewTransfer | null | undefined {
      if (session.role !== 'solo' || !simulation) return null;
      if (!remote) return simulation.vehicleTravel(session.id, district);
      if (crossing && crossing.district === district && performance.now() - crossing.at < CROSSING_ANSWER_MS) { const { crew } = crossing; crossing = null; return crew; }
      crossing = null;
      if (crossingAsked !== district) {
        crossingAsked = district; simulation.vehicleTravel(session.id, district);
        void remote.lastAnswer().then(crew => { crossingAsked = null; if (!disposed) crossing = { district, at: performance.now(), crew: (crew ?? null) as import('./arena-rules').VehicleCrewTransfer | null }; });
      }
      return undefined;
    },
    detachVehicle: () => { if (session.role === 'solo') simulation?.detachVehicle(session.id); },
    restoreVehicleTravel(transfer: import('./arena-rules').VehicleCrewTransfer) {
      // A hosted simulation was handed the crew when it was made and seats them as the player joins (sim-host.ts).
      const accepted = session.role === 'solo' && (remote ? true : simulation?.restoreVehicleTravel(transfer, session.id));
      if (accepted) refresh(); // Adopt seats before the renderer restores held crossing controls.
      return accepted;
    },
    configureBots: (count: number, composition: string) => {
      if (!simulation || disposed || started || !simulation.configureBots(count, composition)) return false;
      publish(); return true;
    },
    triggerLevolution, eliminateActor, configureStreaks, activateStreak, merlionAction, triggerProxyOperation, proxyAction, chooseRespawn, setAutoRespawn, /** Builds the cover index the first bot sight line or blast check would otherwise build on the frame the match starts. */
    warmCover: () => { sceneCover.trace({ x: 0, y: 2, z: 0 }, { x: 0, y: -1, z: 0 }, 1); },
    pullShutter,
    setConditions, getDeployments: () => simulation?.playerDeployments(session.id) ?? [], getRespawn: () => simulation?.playerRespawn(session.id) ?? null, ownCorpseFeet: () => ownCorpse ? avatars.get(session.id)?.root.position.y ?? null : null, showOwnCorpse: (shown: boolean) => { ownCorpseShown = shown; }, holdSpawnShield: (seconds: number) => simulation?.holdPlayerShield(session.id, seconds), selectDeployment, getWorldState: () => { const s = simulation?.snapshot() ?? snapshot; return s ? { merlion: s.merlion, facilities: s.facilities, vehicles: s.vehicles, reinforcementClocks: s.reinforcementClocks } : undefined; }, facilityAction, presentVehicleRiders, vehicleAction, update, shoot, stab, reload, pickupArmor, pickupWeapon, callout, reset, dispose, updateLoadout, queueRespawnLoadout, setVitals, setFieldSupplies, throwGrenade, useSupply, setHealthMultiplier, triggerEvent, setCombatEvents };
}
export type ArenaRuntime = ReturnType<typeof createArenaRuntime>;
