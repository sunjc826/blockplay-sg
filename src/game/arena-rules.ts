import { restoreUtility, spendUtility, utilityCharges, type UtilityTimers } from './utility-recharge';
import { SECOND_WIND, advanceSecondWind, hitSecondWind, validSecondWind, type SecondWind } from './second-wind';
import { FPS_REGEN_DELAY, regenerateHealth } from './fps-debug';
import { WHITE_HORSE } from './mobility-aids';
import { HORSE_HEIGHT, HORSE_RADIUS, RIDER_EYE, validArenaHorse, type ArenaHorse } from './horse-mount';
import { BOT_STRIKE, PRECISION_STRIKE, precisionStrikeDamage, precisionStrikePlacement } from './precision-strike';
import { matchRegeneratedHealth, matchBotArmor, matchArmorGain, MAX_MATCH_ARMOR_DROPS, type MatchArmorDrop, type MatchArmorPickup } from './match-recovery';
import { createMatchScore, type ScoreSnapshot } from './match-score';
import { createLevolutionHost } from './levolution-host';
import type { LevolutionSnapshot, ResolvedLevolution } from './levolution';
import { BARRAGE, GUNSHIP, barrageDamage, barragePoints, createMatchStreaks, isStreakId, STREAKS, type StreakId, type StreakEffect, type StreakSnapshot } from './match-streaks';
import { guardianPlacement } from './guardian-placement';
import { CENTRAL_DROP, contestsCentralDrop, rollCentralWeapon, MATCH_DROP_LIFETIME, MAX_MATCH_DROPS, matchPickupCarry, type MatchWeaponDrop, type MatchWeaponPickup } from './match-weapon-drops';
import { hardpointArena, createHardpoint, controlAt, controlGoal, inControlSite, HARDPOINT_RULES, type ControlSite, type HardpointSnapshot } from './hardpoint';
import { BOT_STOCK, STOCK_ITEMS, STOCK_RULES, createStockTake, isHeavy, stockErrands, stockRules, type StockErrand, type StockKind, type StockRooms, type StockSnapshot } from './stock-take';
import { TEAM_NAMES, ARENA_TEAMS, FFA_RULES, OVERTIME, TDM_RULES, matchRules, mostBots, overtimeRule, teamFaction, teamWinner, type MatchStory, type HardpointAreaId, type ArenaTeam, type TeamDeathmatchArea, type FreeForAllArea } from './arena-match';
import { createRangeHost, RANGE_FIRE, rangeHitId, type RangeSetup, type RangeView } from './range-host';
import type { RangeDrillId } from './range-drills';
import { BOT_SHUTTER, LIVE_PROP, atShutter, createLiveProps, shutterClosed, shutterSolid, throughShutter, underRack, type LivePropSite, type LivePropState } from './live-props';
import { isPropBurst } from './grenade-catalog';
import { BODY, bodySolid, steerPastBodies, stepPastBodies } from './body-blocking';
import { fromBehind, KNIFE, knifePoint, knifeReach } from './knife';
import { LADDER_BOT_GUNS, LADDER_RULES, LADDER_START, ladderClimbed, ladderFamily, ladderGun, ladderKill, ladderKnifed, ladderStep, type LadderPlace } from './weapon-ladder';
import { BULLET_OVERKILL, OVERKILL_TAGS, overkillTier, publishedOverkill } from './overkill';
import { createVehicleCollisionBuffers } from './vehicle-collision-buffers';
import { refillAmmo } from './ammo-refill';
import { insideLift, liftBodies, liftDeparture, liftSample } from './building-lifts';
import { BOAT_AI, BOAT_BERTHS, BOAT_FOOT_ANCHORS, boatAutopilot, planBoatRoute, type BoatRoute, type BoatPoint } from './dragon-boat-autopilot';
import { createMerlionController, inMerlionMist, mistBetween, nearMerlion, merlionMouth, MERLION, type MerlionState, type MerlionAction } from './merlion-gameplay';
import { createSwimmingMovement, SWIMMING, swimmingCanFire, swimmingShotDirection } from './swimming';
import { isDragonBoat, canPaddle } from './marina-water';
import { HELICOPTER_AI, chooseAirMission, createHelicopterMission, helicopterMissionControls, planAirRoute, returnHelicopter, updateBoardingReservations, type HelicopterMission } from './helicopter-autopilot';
import { launcherVariant, OICW_GRENADE, isLauncherMode, primaryWeaponFamily, withWeaponModes, launcherOf } from './weapon-modes';
import { createProxyOperations, PROXY_IDS, PROXY_RULES, proxyName, type ProxyAction, type ProxyCampaign, type ProxyId, type ProxyOperation, type ProxyParticipant, type ProxyPoint, type ProxySnapshot } from './proxy-operations';
import { PARATROOPERS, dropPoints, planParatroopers } from './paratroopers';
import { NAVAL, navalRampPoint, planNavalLanding, validReinforcementClocks, type ReinforcementClocks } from './naval-landings';
import type { NavalLandingSite } from './naval-landing-sites';
import { AIRCREW, aircrewFacing, aircrewPoint, helicopterCrew, helicopterGunPoint, helicopterGunRay, rifleSeat, type AircrewRole } from './helicopter-crew';
import { TRANSPORT_HULL, TRANSPORT_CRITICAL, TRANSPORT_EXIT_SECONDS, transportDriverPoint, transportPoint, transportRayDistance, type ArenaTransport } from './combat-transports';
import { validRaiderBounty, type RaiderBounty } from './combat-rewards';
import { MAX_CONFIRMED_IMPACTS, IMPACT_LIFETIME, type ConfirmedImpact } from './confirmed-impacts';
import { createGrenadeSystem, validThrowGrenade, type ThrowGrenade, type GrenadeBurst, type LiveGrenade, type GrenadeEvent } from './grenade-system';
import { applyGrenadeConditions, advanceGrenadeConditions, arenaConditionModifiers, type ActiveGrenadeConditions } from './grenade-effects';
import { heldSupplies } from './utility-belt';
import { WORLD_VEHICLES, clearVehicleSpawn } from './world-vehicles';
import { verticalVehicleObstacles } from './vertical-vehicle-obstacles';
import { createVerticalNavigator, type NavigationPoint } from './vertical-navigation';
import { createVerticalMovement, MAX_STEP_HEIGHT, type VerticalWorld } from './vertical-movement';
import { type RegionBounds, cellarFloor, groundUnder, footprintRayInterval, overlapsObstacle, overlapsObstacleRect } from './region-collision';
import { surfaceContains } from './vertical-routes';
import { validVehicleControls, createSharedVehicle, seatOf, seatPoint, gunnerId, vehicleGunRay, vehicleRayDistance, type SharedVehicle, type VehicleControls } from './vehicle-seats';
import { VEHICLE_KINDS, hullSize, paddleVehicle, vehicleName, vehicleSpeed, stopVehicle, driveVehicle, flyVehicle, stepVehicleWreck, vehicleBounds, vehicleExit, type VehicleSpawns, type VehicleKind, type VehicleSpawn, type FlightObstacle } from './vehicle-rules';
import { BAILOUT_ROLL_SECONDS } from './bailout-roll';
import { besideHull } from './vehicle-hull';
import { GUN_ON_MARK, swingGun } from './vehicle-gun';
import { recordVehicleImpact } from './vehicle-impact';
import { RUN_OVER, runOverDamage, damageVehicle, fireVehicleWeapon, hullShare, vehicleCollisionDamage, vehicleExitDamage, VEHICLE_COMBAT } from './vehicle-combat';
import { applyArmorDamage } from './armory-state';
import { insertTraits, sightRangeAgainst, smokeHides, type InsertTraits } from './armor-inserts';
import { PRONE_EYE_HEIGHT, weaponBraced, unsupportedRecoilDamage } from './fps-stance';
import { MARINA_BOUNDS, moveInMarina, type Obstacle } from './marina-collision';
import { advanceWeapon, beginReload, createLoadout, DEFAULT_VARIANTS, findTrait, FPS_WEAPONS, fireWeapon, hitDamage, interruptReload, LIMB_DAMAGE, reloadCommit, reloadProgress, roundReady, type WeaponSpec, type WeaponTrait, type WeaponState } from './fps-rules';
import { armamentFamilies, chooseArmament, FORCES_ARMAMENT, getArenaRole, type ArenaRolePlugin } from './arena-roles';
import { fittedVariantSpec } from './armory-state';
import { BOT_AIM, BOT_FLINCH, BOT_HEAL, BOT_TURN, addBotFlinch, advanceBotAimFocus, botAimScale, botAligned, botTurn, botBurstEase, botBurstRounds, botHoses, BOT_HOSE, botFireCadence, botFlinchSpread, botFlinchStrength, botShotSpread, botTransverseSpeed, botWantsHeal, type BotAimFocus, type BotFlinch } from './arena-bot-combat';
import { DRONE, DRONE_BLAST, MORTAR, OVERWATCH, RAID, SUPPLY } from './combat-event-catalog';
import { combatPhase, combatTimeline, getCombatEvent, orbitPose, transportPose, MAX_COMBAT_EVENTS, MAX_TROOPS, type CloudPayload, type CombatEventDescriptor, type CombatOutcome, type CombatPlane, type CratePayload, type MunitionPayload, type OrbitPayload, type TransportPayload } from './combat-events';
import { createCombatDirector, planTransport, type CombatRisk } from './combat-director';
import { OVERHEAD_SHELTER, resolveBlast, type BlastTarget } from './combat-blast';
import { alongside, DEFAULT_BOT_FACTION, getArenaFaction, hostile, isProxyFaction, PLAYER_FACTION, SQUAD_FACTIONS, type SquadFaction } from './arena-factions';
import { BARK_RANGE, BARK_TUNING, createBarkDirector, type BarkEvent } from './npc-barks';
import { CALLOUT_COOLDOWN, getPlayerCallout, type CalloutChat } from './player-callouts';
import { answerTo, GENTLEMEN, GESTURE, GESTURE_SECONDS, type ActorGesture, type GestureId } from './gestures';
import { ORDER_ACKS, ORDER_TUNING, orderGoal, orderStep, standingOrder, type OrderKind, type StandingOrder } from './squad-orders';
import { RANK_IDS } from './npc-barks';
import { TRANSPORT_DROP_RANGE } from './combat-director';
import { ballisticPoint, isInstant, muzzleBallistics, type BallisticSpec } from './fps-ballistics';
import type { PublishedRound } from './fps-projectiles';
import { weaponRange } from './weapon-range';
import { BOT_THREAT, nearBullet, type BotThreat } from './bot-threat';
import { BOT_PACE, botPace } from './bot-moves';
import { MANTLE_GROUND_MIN, MANTLE_REACH, advanceMantle, createMantle, planMantle, startMantle, type MantleState } from './fps-mantle';
import { advanceGroundMotion, createMovementMotion, INFANTRY_JUMP_SPEED, type MovementMotion } from './fps-movement';
import { STANCE_RECOIL_MULTIPLIERS } from './fps-stance';
import { CLEAR_DAY, battleConditions, botHearing, botSight, botTube, flashInTheDark, type BattleConditions } from './bot-night';
import { BOT_SENSES, advanceBotGlance, botAttentionOn, botCloseReaction, botHearsSteps, botStartle, createBotGlance, type BotGlance } from './bot-senses';
import { bearingError } from './arena-bot-combat';
import { FRIENDLY_FLINCH, flinchStrength } from './fps-flinch';
import { castKiteCommander, castKiteOperators, type KiteOperator } from './kite-operators';
import { COMMANDER, type CommanderView } from './commander-arrival';
import { botPrefix, castBotLobby, togetherLobby, type BotLobby, type BotTalent } from './bot-talent';
import { CALLSIGNS, FORCES_NAMES } from './bot-names';
import { BOT_GRUDGE, BOT_GRUDGES, soreAfter, soreAfterMatch, type GrudgeCause } from './bot-memory';
import { BOT_HOLD, holdStep, leavesForNext, runsToStation } from './bot-hold';
import { ACCUSE, BAIT, BLOCKING, CLOCK, COACH, COMPLIMENT, coachRemark, DISGUISE, DOORWAY, HOG, HOP, MANNERS, NUDGE, QUIRKS, RAGE_QUIT, SOLO, STEAL, TOILET, type BotHabit, type BotQuirk } from './bot-manners';
import { BOT_CHARACTERS, BOT_CHAT, BOT_TILT, createChatDirector, isFeeding, rivalLines, temperedAggression, tiltAfterDeath, tiltAfterKill, type BotCharacter, type ChatEvent, type ChatOffer } from './bot-characters';
import { BOT_ERRANDS, BOT_MOODS, BOT_PRIDE, moodPlay, type BotErrand, type PrideCause, type PrideEnd } from './bot-moods';
import { BOT_MOVES, advanceBotFooting, balkBotFooting, botJiggle, botJiggleSide, chooseBotFightMove, createBotFooting, flinchBotFooting, type BotFooting } from './bot-moves';
import { BOT_COVER, advanceBotCoverStance, botCoverPost, botPeek, createBotCoverField, createBotCoverStance, duckBotCoverStance, rankBotCover, type BotCoverSpot, type BotCoverStance } from './bot-cover';
import { BOT_GAS, gasBeside, gasBelly, gasThought, gasTwice, type BotGas } from './bot-gas';
import { arriveBotSearch, beginBotSearch, botFlankPoints, botSearchGaze, botSearchPoints, continueBotSearch, finishBotFlank, setBotFlank } from './bot-tactics';
import { BOT_ROUTES, routeLeaning } from './bot-routes';
import { BOT_TACTICS, abandonBotPosition, takeBotPosition, advanceBotTactics, botComfortRange, botHearsShot, botTacticMovement, createBotTactics, decideBotTactic, frightenBot, suppressBot, type BotTacticState } from './bot-tactics';
import type { BotDifficulty } from './bot-difficulty';
import { BOT_INTEL, createBotSpotting, spottingStance, type BotSpotting, type SpottingCandidate } from './bot-spotting';
import { objectiveApproach, objectiveStep, spacedObjectiveStep } from './bot-objectives';
import { assignBattlefieldFronts, BATTLEFIELD_POPULATIONS, type BattlefieldSize } from './battlefield';
import { commandPatrolStops, guardPatrolGoal, type GuardPatrol } from './command-camp';
import { advancePatrolInvestigation, createSectorPatrols, SECTOR_PATROL, type BattlefieldDuty, type PatrolInvestigation, type PatrolSector } from './sector-patrols';
import { createHeatField, HEAT_TUNING, type HeatBand, type HeatSector } from './faction-heat';
import { BOT_RANKS, drawRank, type BotRank } from './arena-ranks';
import { ELITE_SQUAD, commandHuntWeapons, eliteRoster, eliteSquadPoints, isEliteEvent, isEliteRole } from './elite-squads';
import { muzzleSignature, sanitizeMuzzle, type MuzzleDevice } from './weapon-accessories';
import { advanceFoodEffects, applyFoodEffects, arenaFoodModifiers, NO_FOOD, survivesWithAhMa, type ActiveFoodEffects } from './food-effects';
import { itemById } from './armory-catalog';
import { createFacilities, facilityActionFor, facilityOperational, facilityRayDistance, FACILITY_RULES, type FacilitySite, type FacilitySnapshot, type FacilityState } from './facilities';
import type { DeploymentPoint } from './expedition-deployment';
import { DEFAULT_RESPAWN_ZONE, type PlayerRespawnView } from './player-respawn';

/** All coordinates use metres; actor y is eye height, not the feet. */
export interface ArenaActor {
  utilityReadyAt?: UtilityTimers;
  secondWind?: SecondWind;
  horse?: ArenaHorse;
  centralAward?: string;
  weaponPickup?: MatchWeaponPickup;
  armorPickup?: MatchArmorPickup;
  team?: ArenaTeam;
  freeForAll?: true;
  /** How far up the weapon ladder. */
  ladder?: LadderPlace;
  /** In an exercise, both sides of which wear the one uniform: this one has its team's colours tied on. */
  exercise?: true;
  /** Host-carried passenger in an authored building lift. */
  lift?: string;
  /** Match time of a surviving moving bailout, for a synchronized landing roll. */
  bailoutAt?: number;
  proxyTargets?: string[];
  proxyOperation?: string;
  parachuting?: true;
  id: string; name: string; bot: boolean; x: number; y: number; z: number; yaw: number; pitch: number;
  controlSeconds?: number;
  health: number; armor: number; kills: number; deaths: number; alive: boolean; rentalTimeMs?: number; respawnIn: number; weapon: number;
  swimming?: boolean;
  merlionSupply?: { serial: number; family: number };
  shots: number; /** The knife is out in place of the gun. */ knife?: true; /** Jabs this life, and whether the last was from behind, so screens can show each one. */ stabs?: { count: number; back?: true }; role: string; prone?: boolean; vehicle?: VehicleKind; seat?: number;
  /** Who they fight for (arena-factions): players and friendly squads the armed forces, enemy squads the mercenaries, event crews their event's side. */
  faction: string;
  /** The catalog variant in their hands, which is what they drop. */
  variant?: string;
  /** Players: the skin on it, for everyone else to see. Looks only. */
  skin?: string;
  /** Share of a dressing applied while a bot patches up, or of a supply a player is using, so others see them busy. */
  healing?: number;
  /** Where the last thing that hurt this actor came from; `serial` changes with every hit. */
  hurtFrom?: { x: number; z: number; serial: number; blast?: boolean; /** Players only: who and what did it, for the death recap. */ by?: string; cause?: string };
  /** The last round from their own side to land: no damage, only a flinch of `strength` 0 to 1 (fps-flinch, FRIENDLY_FLINCH). */
  jolt?: { x: number; z: number; serial: number; strength: number };
  /** While down: the damage left over by what killed them, where it was enough to show (overkill). */
  overkill?: number;
  /** Players: how many times Ah Ma's tingkat has kept them up (food-effects), so their engine can say so. */
  ahMaSaves?: number;
  /** Players: the meals still working on them, as the host runs them (food-effects). */
  food?: ActiveFoodEffects;
  conditions?: ActiveGrenadeConditions;
  /** The grenade still on this bot, also used for expedition drops. */
  grenade?: string;
  /** Which actors can see this actor through cover after a spotter reveal. */
  markedBy?: string[];
  /** A rooftop sniper with someone in their scope: renderers show the glint. */
  aiming?: boolean;
  /** Feet height of an actor held on a perch the walk surfaces do not describe, such as a roof. */
  ground?: number;
  /** Bots: grade 1 (recruit) to 3 (veteran), drawn at each spawn; see arena-ranks. */
  rank?: number;
  /** The odd bot in a match: 0 a dud, 1 to 5 a star's level (bot-talent). Unset for everyone else. */
  talent?: number;
  /** One of Black Kite's own, by name (kite-operators), in Not a Drill. */
  operator?: string;
  /** A named bot that has quit in a rage: on the list, not on the field, and back before long (bot-manners). */
  away?: true;
  /** The gesture they are making (gestures.ts). */
  gesture?: ActorGesture;
  /** Stock take: what it has of the other side's, on its back or in both hands. */
  carrying?: StockKind;
  /** What a named bot has just been caught doing (bot-manners). */
  habit?: BotHabit;
  /** A named bot that is full of itself, and how much, 0 to 1 (bot-moods). */
  proud?: number;
  /** A named bot: the player it is sorest at, and how sore, 0 to 1 (bot-memory). In a finished match, what it takes away with it. */
  sore?: { id: string; level: number };
  /** Players: seconds left on the spawn shield, present only while it holds. */
  shield?: number;
  /** What is on the muzzle of the gun they last fired, which is how loud it was. */
  muzzle?: MuzzleDevice;
  /** Their inserts smell (armor-inserts): opponents' minimaps show where they are. */
  scent?: true;
  /** Players: seconds until HQ will send them another transport (squad-orders), present while they wait. */
  reinforceIn?: number;
  squad?: string;
  /** Current squad objective, for the tactical snapshot and diagnostics. */
  objective?: string;
  duty?: BattlefieldDuty;
  patrolSector?: string;
  /** An occupant of a scripted transport or raid helicopter, separate from the drivable fleet. */
  transport?: string;
  /** Helicopter pilot or a passenger firing their own rifle. */
  aircrew?: AircrewRole;
}
export type ArenaRaiderState = 'landing' | 'landed' | 'inbound' | 'orbit' | 'leaving' | 'cruise' | 'lock' | 'dive' | 'down' | 'wreck' | 'exploded';
/**
 * A combat event's machine that can be shot: a raid helicopter or a drone.
 * Its event says where it was meant to go; this is where it is and what it
 * is doing, because the host flies, aims and damages it.
 */
export interface ArenaRaider {
  event: string; kind: 'gunship' | 'drone';
  x: number; y: number; z: number; yaw: number; health: number; maxHealth: number;
  state: ArenaRaiderState;
  /** Where its gun or its dive is pointed, if anywhere. */
  aim: ArenaPoint | null;
  /** Rounds fired so far; a change is a shot for the renderer to draw. */
  shots: number;
  /** Finite mounted-gun stock; absent on drones. */
  ammo?: number;
}
export interface ArenaFeed { id: string; text: string; killerId?: string; victimId?: string; bounty?: RaiderBounty; /** What did it, where that is more than the killer's gun. */ cause?: string; /** The gun it was fired from, as it was then: the killer may have another by now. */ gun?: string; headshot?: true; /** Damage left over after the kill, where it was enough to show (overkill). */ overkill?: number }
/**
 * Something said aloud: a bot's bark (npc-barks) or a player's callout from the
 * wheel (player-callouts). Screens decide who is near enough to hear it.
 */
export interface ArenaBark {
  id: string; actor: string; text: string;
  /**
   * The bark's reason, or 'callout' for a player's. 'chat' and 'team-chat' are not said aloud: they are a named
   * bot's lines in the match chat (bot-characters), read by everybody or by its own team wherever they are.
   */
  kind: BarkEvent | 'callout' | 'chat' | 'team-chat';
  /** A player's callout id. */
  callout?: string;
  /** Where a pinging callout points. */
  at?: ArenaPoint;
  /** An order's outcome: how many allies took it, and what HQ said. */
  order?: { allies: number; note?: string };
}
/** Barks a snapshot carries; screens keep the ones they have not shown yet. */
export const MAX_ARENA_BARKS = 8;
export interface ArenaSnapshot {
  /** The clock ran out on a level score and the match is playing on (OVERTIME). */
  overtime?: true;
  streaks?: StreakSnapshot;
  /** Black Kite's commander, from the moment he is sent for (commander-arrival). */
  commander?: CommanderView;
  /** Levolution events begun this match; the map's stage follows from them and `elapsed`. */
  levolution?: LevolutionSnapshot;
  /** Match score beyond eliminations, and the awards the HUD is still showing. */
  score?: ScoreSnapshot;
  weaponDrops?: MatchWeaponDrop[];
  armorDrops?: MatchArmorDrop[];
  hardpoint?: HardpointSnapshot;
  stockTake?: StockSnapshot;
  freeForAll?: { area: string; /** Fought as a weapon ladder. */ ladder?: true };
  teamDeathmatch?: { area: string; scores: Record<ArenaTeam, number> };
  merlion?: MerlionState;
  proxies?: ProxySnapshot;
  facilities?: FacilitySnapshot;
  grenades?: LiveGrenade[]; grenadeEvents?: GrenadeEvent[];
  /** Every street prop somebody has hit (live-props); the rest are as they were. */
  props?: LivePropState[];
  /** The training range's dummies and how its drill stands. */
  range?: RangeView;
  type: 'arena-snapshot'; tick: number; elapsed: number; actors: ArenaActor[];
  reinforcementClocks?: ReinforcementClocks;
  feed: ArenaFeed[]; finished: boolean; winner: string; vehicles?: SharedVehicle[];
  /** Combat events still running or lingering; each one's rounds follow from its descriptor. */
  events?: CombatEventDescriptor[];
  /** Raid helicopters and drones in the air, or coming down. */
  raiders?: ArenaRaider[];
  transports?: ArenaTransport[];
  /** Each sector's heat per faction, with '' for the district; only where the environment has heat. */
  heat?: ArenaHeat[];
  /** Rounds in the air, for screens to draw; the host alone decides what they hit. */
  rounds?: ArenaRoundView[];
  /** Wounds produced only after the host applied health damage. */
  impacts?: ConfirmedImpact[];
  /** The latest things said, oldest first. */
  barks?: ArenaBark[];
}
export type ArenaHeat = { sector: string } & Record<SquadFaction, number>;
export interface ArenaInput {
  horse?: ArenaHorse;
  x: number; y: number; z: number; yaw: number; pitch: number; weapon: number; playing: boolean; reloading?: boolean; prone?: boolean; vehicleControls?: VehicleControls;
  /** The knife is held out: no gun in the hands. */
  knife?: boolean;
  /** Sights up. Only a still swimmer's sidearm reads it, for the steadier aimed shot. */
  aiming?: boolean;
  /** Wants both hands: whatever heavy thing is in them is put down. */
  letGo?: true;
  /** How far through using a supply the player is (0..1), so everyone else sees them patching up or eating. */
  supply?: number;
  waterFire?: boolean;
  /** Whoever this player is walking into, stopped by them (body-blocking). */
  against?: string;
  /** Eye position relative to the shared car floor; avoids consuming walking budget on lift travel. */
  liftOffset?: number;
}
export type ArenaWeapon = Pick<WeaponSpec, 'damage' | 'interval' | 'capacity' | 'reload' | 'requiresMount' | 'bolt' | 'handling'> & Partial<Pick<WeaponSpec, 'ballistics' | 'traits'>> & { accessories?: { muzzle?: MuzzleDevice }; rentalRemainingMs?: number; equipment?: { variant: string; skin?: string } };
/** The most any round goes through. */
export const MAX_PASSES = 3;
type ShotWorth = Pick<WeaponSpec, 'damage' | 'traits'> & { /** The catalog's gun it left, for the kill feed. */ gun?: string };
export interface ArenaPoint { x: number; y: number; z: number }
export interface ArenaShot { hitId: string | null; killed: boolean; damage: number; /** The round went through the head, for the shooter's hit sound. */ headshot?: boolean }
export interface ArenaVitals { secondWind?: SecondWind; health: number; armor: number }
export interface ArenaEnvironment {
  /** The training range's dummies and drill. */
  range?: RangeSetup;
  /** Props the host owns: cylinders, drums, extinguishers and sacks. */
  liveProps?: readonly LivePropSite[];
  /** Where the match's dice start. Left out, every match of an arena rolls the same, which tests want and play does not: the game gives each match its own. */
  seed?: number;
  hardpoint?: {area:TeamDeathmatchArea;sites:readonly ControlSite[]};
  stockTake?: { area: TeamDeathmatchArea; rooms: StockRooms };
  /** Map-changing events bound to this arena's stage parts (docs/LEVOLUTION.md). */
  levolution?: { events: readonly ResolvedLevolution[] };
  teamDeathmatch?: TeamDeathmatchArea;
  freeForAll?: FreeForAllArea;
  /** The Free for All is a weapon ladder (weapon-ladder.ts). */
  ladder?: true;
  /**
   * What the match is about (arena-match). War games: everybody is the Armed Forces, the two sides apart by their
   * colours. Not a Drill: every player and every named bot is on Alpha, against Black Kite. Left out, players are
   * shared between the sides, Bravo is Black Kite and named bots may be on either.
   */
  story?: MatchStory;
  /** Solo expedition only; shared campaign object retains favor and pacing across travel. */
  proxies?: ProxyCampaign;
  battlefield?: { size: BattlefieldSize };
  bakedNavigation?: import('./navigation-bake').NavigationBake;
  navigationAnchors?: readonly { x: number; z: number }[];
  /** Geographical patrol areas, independent of camp footprints and heat. */
  patrolSectors?: readonly PatrolSector[];
  paratroopers?: boolean;
  /** Built-scene canopy clearance, including foliage; never supplied by guests. */
  dropColumnClear?: (p: CombatPlane, floor: number) => boolean;
  navalSites?: readonly NavalLandingSite[];
  savedReinforcementClocks?: ReinforcementClocks;
  savedMerlion?: MerlionState;
  departedCrew?: readonly string[];
  departedVehicles?: readonly VehicleKind[];
  deployments?: readonly DeploymentPoint[];
  facilities?: { sites: readonly FacilitySite[]; saved?: FacilitySnapshot; savedVehicles?: SharedVehicle[] };
  bounds: RegionBounds;
  move: (position: { x: number; z: number }, dx: number, dz: number, radius: number, obstacles: readonly Obstacle[]) => { x: number; z: number };
  spawns: readonly { x: number; z: number }[];
  endless?: boolean;
  /** Training's passive bots: they move and take hits as any bot does but never fire or throw, and the match has no end. */
  passive?: boolean;
  /** Authority-owned accuracy preference, read live; shared matches use Normal. */
  botDifficulty?: () => BotDifficulty;
  /**
   * A bounded match's draw for its odd bots, and the player's settings for it: whether its bots include named stars
   * or duds, and which (bot-talent). With one, the bots are the same soldiers all match: each keeps the rank it
   * first drew. Without one every bot is ordinary and draws a rank each life.
   */
  lobby?: BotLobby;
  playerSpawn?: { x: number; z: number; yaw?: number; pitch?: number; y?: number };
  /** This side's permanent district entry, independent of gateway arrivals. */
  defaultPlayerSpawn?: { x: number; z: number; yaw?: number; pitch?: number };
  /** Random combat events scheduled by a director, paced by district risk. */
  combatEvents?: { risk: CombatRisk };
  /** Fallen bots wait for a troop transport instead of reappearing at a spawn point. */
  reinforcements?: boolean;
  /**
   * With reinforcements, transports fill their empty seats with fresh
   * contractors until this many bots are in the district; defaults to the
   * starting garrison, so only the fallen come back.
   */
  population?: number;
  /**
   * Faction heat by sector (faction-heat.ts). With it, heat replaces
   * `population`: each side's headcount, top-up pace, drop sectors and kit
   * follow its heat, and the forces field small friendly squads of their own.
   */
  heat?: { sectors: readonly HeatSector[]; defaults: Record<SquadFaction, HeatBand> };
}
/**
 * Distance along a unit ray to the first piece of rendered cover, or anything
 * at least `distance` when nothing is in the way. Box obstacles only describe
 * footprints; this is what knows about shop walls, railings and terrain meshes.
 */
export type ArenaCoverDistance = ((origin: ArenaPoint, direction: ArenaPoint, distance: number) => number) & {
  /** How deep the cover met at a point is, or null when an armour-piercing round stops in it. Without this, all cover stops it. */
  through?: (point: ArenaPoint, direction: ArenaPoint) => number | null;
};
export interface ArenaVehicleOptions {
  spawns: VehicleSpawns; flightObstacles?: readonly FlightObstacle[];
  /** Persistent district fleet and autonomous car crews; training keeps its match rules. */
  openWorld?: boolean;
  /** Kept for callers that predate `createArena`'s own `coverDistance` argument. */
  coverDistance?: ArenaCoverDistance;
}
/** How long a bot keeps after whoever last hurt it, even someone it would not otherwise look for (a sniper on a roof). */
export const GRUDGE_SECONDS = 8;
/** Recent fighting decays with this time constant, in seconds; the director aims world events at what is left. */
export const HEAT_DECAY = 45;
/** How long a patrol with nobody in sight keeps going to look at a wreck. */
export const WRECK_INTEREST = 45;
/** A lone fallen bot waits this long for company before a transport is sent for it. */
export const REINFORCEMENT_WAIT = 6;
/** A bot no transport has come for by now reappears at a spawn point, as before. */
export const REINFORCEMENT_FALLBACK = 45;
/** Troops per transport: a truck's two benches, a helicopter's two ropes. */
export const REINFORCEMENT_SEATS = { land: MAX_TROOPS, air: 6 } as const;
/** A garrison below strength, with nobody waiting, is topped up no sooner than this after the start or the last ride. */
export const REINFORCEMENT_TOP_UP = 20;
/** How much each side's surge (0–1) speeds the combat director: at both sides' ceilings, strikes come 2.4 times as often. */
export const HEAT_PACE: Readonly<Record<SquadFaction, number>> = { mercenaries: 1, 'armed-forces': .4 };
/** Most bots one match fields, recruits and friendly squads included. */
export const MAX_ARENA_BOTS = 64;
/** A bot with a home sector only answers contacts this close and otherwise patrols home; a surging side ranges up to twice as far. */
export const HOME_LEASH = 90;
/** Infantry, room players and up to three attached crew for each bounded combat event. */
export const MAX_ARENA_ACTORS = MAX_ARENA_BOTS + 8 + MAX_COMBAT_EVENTS * 3;
/** Every bot's planned route shares this many milliseconds of search per tick. */
const NAVIGATION_BUDGET = 6;
/** Friendly soldiers' surnames, after their rank's title. */
/** How long a bot trusts its last mesh line-of-sight check before casting again. */
export const ARENA_SIGHT_RECHECK = .2;
export const ARENA_DURATION = FFA_RULES.duration;
export const ARENA_KILL_LIMIT = FFA_RULES.killLimit;
export const ARENA_RESPAWN_SECONDS = 3;
/** The played game keeps players down longer than bots, so the scene of death can play out (death-recap); see setPlayerRespawnSeconds. */
export const ARENA_PLAYER_RESPAWN_SECONDS = 6;
/** Seconds after spawning that bots' rounds do a player no harm; the player's own first shot ends it. */
export const SPAWN_SHIELD_SECONDS = 3;
const EMPTY_SHOT: ArenaShot = { hitId: null, killed: false, damage: 0 };
/** Most small-arms rounds the host keeps in the air at once; the oldest gives way. */
export const MAX_ARENA_ROUNDS = 96;
/**
 * A carried gun's round in flight on the host. Cover, people, vehicles and
 * raiders are tested along each tick's stretch of its arc, so targets can
 * step into it or out of its way, including beyond the damage falloff band.
 */
interface ArenaRound {
  id: number; origin: ArenaPoint; direction: ArenaPoint; position: ArenaPoint; ballistics: BallisticSpec; damage: number; /** A carried gun's worth by zone and distance; a vehicle's gun has none and does its flat damage. */ spec?: ShotWorth; limit: number; time: number; travelled: number;
  /** What its strike looks like, published with it: the gun's bore in mm and the damage its look is sized by. */
  calibre: number; power: number;
  /** Who fired it and is credited, if anyone; a raider's round names its `cause` instead. */
  shooter?: InternalActor; cause?: string;
  /** A vehicle gun's own hull, which its rounds leave rather than strike. */
  vehicle?: VehicleKind;
  ignoreHull?: VehicleKind;
  /** An armour-piercing round: what it may still go through, what each leaves of its damage, whom it has been through
   * and how far along its flight it comes out of the last cover. */
  pierce?: { passes: number; left: number; decay: number; met: Set<string>; clear: number };
}
/** A round in flight as snapshots carry it, so every screen can fly a copy to draw. */
export type ArenaRoundView = PublishedRound;
/** Share of a reload by which a guest's own commit point may run ahead of the host's. */
const RELOAD_COMMIT_GRACE = .12;
const SPAWNS = [
  { x: -44, z: 68 }, { x: -65, z: 72 }, { x: -20, z: 73 }, { x: -52, z: 55 },
  { x: -8, z: 64 }, { x: -73, z: 60 }, { x: -34, z: 58 }, { x: 4, z: 74 },
];
export interface VehicleCrewTransfer {
  vehicle: SharedVehicle;
  playerId: string;
  sourceCrewIds: string[];
  elapsed: number;
  crew: Omit<InternalActor, 'role' | 'navigation' | 'spotting'>[];
}
interface InternalActor {
  spawnWeapons?: { weapons: ArenaWeapon[]; allowed: number[] };
  /** On the weapon ladder: the guns a player set out with, which say which rifle is theirs, and a bot's own gun for each step. */
  brought?: readonly number[]; ladderGuns?: Record<string, ReturnType<typeof chooseArmament>>;
  swimBudget?:number; lastSwimInput?:number; swimmingUntil?:number; swimAiming?:boolean;
  vehicleBoardAfter?: number;
  boatIslandUntil?: number; boatGuard?: number;
  evacuating?: { x: number; z: number; until: number };
  velocityY?: number;
  navigation?: { path: NavigationPoint[]; target: NavigationPoint; retry: number; stuck?: number; pending?: Generator<undefined, NavigationPoint[]> };
  horseEquipped?: boolean;
  equipmentRentals?: Record<string, number>;
  spawnArmor?: { armorMax: number; absorption: number; insert: InsertTraits };
  actor: ArenaActor; healthMax: number; armorMax: number; absorption: number; insert: InsertTraits; weapons: ArenaWeapon[]; nextWeapons?: { weapons: ArenaWeapon[]; allowed: number[] }; allowedWeapons: number[]; role?: ArenaRolePlugin;
  /**
   * Per weapon, the same ammunition state and rules as the player's own gun
   * (fps-rules), with an unlimited reserve: magazine, chamber, cooldown and an
   * interruptible, resumable reload.
   */
  ammo: WeaponState[]; playing: boolean; movementBudget: number; wasReloading: boolean;
  usePlayerSpawn: boolean;
  reaction: number; target: string; strafe: number; patrol: { x: number; z: number }; patrolTime: number;
  /** The last sight check on `target`; `point` is which of `sightPointsOf` it showed, so the aim can go there. */
  sight?: { target: string; clear: boolean; wait: number; point: number };
  /** Reinforcements: when this fallen bot started waiting for a ride, and the seat it was given. */
  waiting?: number; ride?: { event: string; slot: number };
  parachute?: { event: string; since: number; floor: number; height?: number; seconds?: number };
  proxyExit?: ProxyPoint;
  proxyUnseenSince?: number;
  navalTransit?: { site: NavalLandingSite; event: string; since: number };
  /**
   * Bots: the drawn variant's own figures, so a G36 hits, cycles, falls off and
   * reloads like a G36 rather than like whatever the role was balanced on.
   */
  spec?: WeaponSpec;
  /** Bots: rounds left in the burst under way, and how many it has fired. */
  burst: number; burstFired: number;
  /** Bots: the burst under way is aimed at the head (a star's, bot-talent). */
  headAim?: boolean;
  /** Bots: the burst under way, at someone showing only a head over a wall, goes at the head and not into the wall. */
  overHead?: boolean;
  /** Bots: dressings carried, the dressing being applied, and when they were last hit. */
  debugRegen?: boolean;
  medkits: number; heal?: { time: number; feet: number; started: number }; lastHurt: number;
  /** Arena time until which bots' rounds pass a freshly spawned player by. */
  shieldUntil?: number;
  /** Players: the meals working on them (food-effects). The host runs the timers and the healing. */
  meals?: ActiveFoodEffects;
  /**
   * Guests: the supplies they joined with, which the host spends, so a guest
   * uses only what they brought. Unset for a player whose own engine counts
   * them (the host's, a solo player's).
   */
  supplies?: Record<string, number>;
  /** When this player last used a supply, against a client that sends them faster than hands can. */
  grenadeSupplies?: Record<string, number>; initialGrenades?: Record<string, number>; lastGrenadeAt?: number; lastMissionAt?: number; lastContact?: ArenaPoint & { time: number; id?: string; life?: number };
  /** Bots: the gas cylinder beside somebody it lost sight of (bot-gas). */
  gas?: BotGas;
  /** Ground velocity and speed in m/s, smoothed over a few ticks, and where they were last measured from. */
  velocity?: { x: number; z: number }; speed?: number; lastAt?: { x: number; z: number };
  spotting?: BotSpotting;
  /** Accepted host shots only; clients cannot submit a flash or spotting confidence. */
  shotFlash?: { at: number; flare: number };
  /** Exposure to the same target life, with short-lived aim memory after losing sight. */
  aimFocus?: BotAimFocus;
  /** Bots: the last hit's flinch, which throws the aim for a moment (BOT_FLINCH). */
  flinch?: BotFlinch;
  /** When a teammate's round last made this actor flinch (FRIENDLY_FLINCH). */
  joltedAt?: number;
  /** When it last jabbed, and until when the gun is still on its way back up. */
  stabbedAt?: number;
  /** A bot's turn to fire on a player, held while it keeps a shot; see BOT_AIM.shooters. */
  turn?: { target: string; until: number };
  /** A bot's rank this life, and the name it goes by after its rank's title. */
  rank?: BotRank; callsign?: string;
  /** The odd bot that is a star or a dud, all match; everyone else has none (bot-talent). */
  talent?: BotTalent; matchRank?: BotRank;
  /**
   * One of Black Kite's own (kite-operators), the place in the side it fills, when it last called before firing, and
   * the player's gun it has in mind to go and get: where it fell, and until when.
   */
  operator?: KiteOperator; slot?: string; calledAt?: number; spoils?: { x: number; z: number; until: number };
  /**
   * A named bot's character (bot-characters): how sore it is, 0 to 1; who last killed it, how many times running
   * and from where; its kills this life; and the aggression it drew before its character was added.
   */
  character?: BotCharacter; tilt?: number; feud?: { id: string; count: number; from?: ArenaPoint }; run?: number; boldness?: number;
  /** A named bot: how sore it is at each player, how sore it came into the match, and how often each has got the other. */
  sore?: Map<string, number>; soreBefore?: Map<string, number>; duels?: Map<string, { got: number; fell: number; unanswered: number }>;
  /** A named bot: when it last looked round for the one it is sore at, and whether it saw them. */
  soreLook?: { at: number; seen: boolean };
  /** What it is full of itself about (bot-moods): how many of its causes this life, since when it has been up high unhurt, and the last word anybody had for it. */
  pride?: { count: number; highSince?: number; answered?: number; led?: true }; moodCheck?: number;
  /** Something it has set off to do with no gun in its hands, and the life of whoever it last thought of doing it to. */
  errand?: BotErrand; errandFor?: string;
  /** Seconds left before one that quit is back; its deaths since its last kill; how long it has stood still. */
  away?: number; losing?: number; still?: number; habitUntil?: number;
  /** A named bot: what it has done to its own side this match, who it last hit, who finished them for it, and whom it owes a round. */
  manners?: { quit?: true; block: number; nudge: number }; lastHit?: { id: string; life: number; at: number }; robbed?: { by: string; at: number }; owed?: { id: string; at: number };
  /** A named bot: how it is this life (bot-manners), and last time; and what each of those needs to know. */
  quirk?: BotQuirk; lastQuirk?: BotQuirk; bait?: { id: string; near: number; fell?: { at: number; by: string } }; hopAt?: number; shutterNext?: number; doorUntil?: number; doorNext?: number; complainAt?: number;
  /** Not at its keyboard until then. */
  toilet?: number;
  /** The ordinary name it was signed up under, and the one it is going by in place of its own. */
  plain?: string; alias?: string; accused?: true;
  /** A player: the named bot they last killed, where it lies, and how often they have stood up and down over it since. */
  felled?: { id: string; at: number; x: number; z: number; low: boolean; bobs: number; rubbed?: true };
  /** A named bot: who it last killed, and how many times running. */
  prey?: { id: string; count: number };
  /** Fielded by a combat event: never respawns, holds fire until `from` (the event's warning), and leaves when the event does. */
  temporary?: { event: string; from: number };
  /** Holds this spot. With `y`, at that feet height whatever the walk surfaces say (a roof). */
  anchor?: { x: number; z: number; y?: number };
  /** Who last hurt this actor, and until when that is worth turning round for. */
  grudge?: { id: string; until: number };
  threat?: BotThreat;
  /** Bots: what they have decided to do about the fight they are in (bot-tactics). */
  tactics?: BotTacticState;
  /** Bots: the cover they have claimed, whether they are out firing from it, and how long they have been back behind it. */
  cover?: { spot: BotCoverSpot; stance: BotCoverStance; hidden: number }; lowered?: number; stanceNext?: 'crouch' | 'prone'; stance?: 'crouch' | 'prone';
  /** Bots: a climb or vault under way (fps-mantle), and until when one that could not be made keeps them to walked routes. */
  mantle?: MantleState; noClimbUntil?: number;
  /** The seed of this life's leaning among routes (bot-routes). A number, since a crew is copied whole when it crosses districts. */
  way?: number;
  /** Bots: the velocity they carry, built up and shed as a player's is (fps-movement). */
  motion?: MovementMotion;
  /** Bots: how they are moving their feet in the firefight they are in (bot-moves). */
  footing?: BotFooting;
  /** Bots: surprise at a shot from someone unseen, footsteps noticed close by, looks to the side while walking, and the way they face while standing. */
  startledAt?: number; startleUntil?: number; noticed?: { x: number; z: number; until: number; checked: number }; glance?: BotGlance; rest?: number;
  /** Bots: until when the gun is still coming up from a sprint. */
  sprintOut?: number;
  /** Bots: which way the enemy they last had in view was moving, for where to look once it is lost. */
  lostRun?: { x: number; z: number };
  /** Bots: where they think gunfire they heard came from, until when that is worth walking to, and when they last listened. */
  heard?: { point?: ArenaPoint; until: number; checked: number };
  /** Bots: the last car alarm it made up its mind about. */
  alarm?: string;
  /** Bots: seconds the scenery has been taking back a walk they have no route for, and until when they route instead. */
  /** Whose cylinder set this one alight. */
  burnedBy?: string;
  /** Somebody of its own side keeps walking into this bot: who, for how long, and then which way it steps aside. */
  pressed?: { by: string; time: number; at: number; until: number; x: number; z: number };
  blocked?: { time: number; until: number; last: number; tries: number; side: number; dodge: number };
  /** Enlisted by a transport beyond the starting garrison; `reserve` until it first steps off one, and left out of snapshots. */
  recruit?: boolean; reserve?: boolean;
  /** With heat: the sector this bot was dropped into, which it patrols and defends. */
  home?: string;
  mission?: { x: number; z: number; y?: number };
  assignment?: { site: string; via?: ArenaPoint; until: number };
  guardPatrol?: GuardPatrol;
  investigation?: PatrolInvestigation;
  /** Bots: when they last saw an enemy or were hit, which decides whether a sighting is a fresh contact and whether they are calm enough to chat. */
  lastFight?: number;
  /** Bots: reloading, or running from a marked barrage, as of the last tick, so the bark goes with the start of it. */
  barkReload?: boolean; barkFleeing?: boolean;
  /** Personal-weapon passenger burst timing, independent of the mounted gun. */
  airNext?: number; airBurst?: number;
  /** The gesture under way: shots fired when it began, where, and how high the eye was once sat down. */
  /** Its shots when last looked at, to tell a hand has gone to the trigger. */
  carryShots?: number;
  posing?: { shots: number; x: number; z: number; low?: number };
  /** Bots: a gesture to make in answer, and the life in which a gentleman last waved to an enemy. */
  gestureDue?: { id: GestureId; at: number }; greeted?: number;
  /** Bots: whom it is answering, to look at them; `hold` keeps a gentleman off the trigger until it is done or somebody hurts it. */
  greeting?: { id: string; since: number; until: number; hold?: true };
  /** Players: when they last used the callout wheel. */
  lastCallout?: number;
  /** Bots: a player's standing order (squad-orders), when it was given, and the enemy a player told them to focus on. */
  order?: StandingOrder & { since: number }; focus?: { id: string; until: number; since: number };
  /** Bots off a player's transport: who to gather on once they land. */
  reportTo?: string;
  /** Players: when HQ last sent them a transport. */
  reinforcedAt?: number;
}
interface Raider extends ArenaRaider {
  vx: number; vy: number; vz: number;
  /** Gunship: the burst under way. Drone: who it is locked on to. */
  victim?: string; since: number; fired: number; walk?: ArenaPoint;
  /** Next time it may look for someone; seconds without a line to its victim; when it is cleared away. */
  next: number; lost: number; until: number; angle: number;
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
/** A full gun; the host keeps no reserve, so every reload refills it. */
const hostAmmo = (weapon: ArenaWeapon): WeaponState => createLoadout([{ ...weapon, reserve: Infinity }])[0];
const finitePoint = (p: ArenaPoint) => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z);
const distance = (a: ArenaPoint, b: ArenaPoint) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const UP = { x: 0, y: 1, z: 0 }, DOWN = { x: 0, y: -1, z: 0 };
/** Where a round aimed at someone's middle goes: the chest standing, the back lying down. */
const chestOf = (actor: ArenaActor): ArenaPoint => ({ x: actor.x, y: actor.prone ? actor.y - PRONE_EYE_HEIGHT + .35 : actor.y - .62, z: actor.z });
/**
 * The parts of someone a bot looks for, in the order it would rather aim at them: the chest, then the head, then the
 * top of it. Kneeling behind a waist-high wall a player's chest is hidden while their head and gun clear the top, so a
 * bot looking only for the chest could be shot at without ever seeing who was shooting.
 */
const sightPointsOf = (actor: ArenaActor): ArenaPoint[] => {
  const head = actor.prone ? actor.y - PRONE_EYE_HEIGHT + .45 : actor.y - .06;
  return [chestOf(actor), { x: actor.x, y: head, z: actor.z }, { x: actor.x, y: head + .11, z: actor.z }];
};

/** Distance to solid scene cover, or Infinity. Unspecified height means a tall wall. */
export function arenaWallDistance(origin: ArenaPoint, direction: ArenaPoint, obstacles: readonly (Obstacle & { minY?: number })[]) {
  let closest = Infinity;
  for (const obstacle of obstacles) {
    let near = 0; let far = Infinity;
    const limits = [[obstacle.minX, obstacle.maxX], [obstacle.minY ?? 0, obstacle.maxY ?? 200], [obstacle.minZ, obstacle.maxZ]];
    const starts = [origin.x, origin.y, origin.z]; const rays = [direction.x, direction.y, direction.z];
    for (let axis = 0; axis < 3; axis++) {
      const [min, max] = limits[axis]; const d = rays[axis]; const o = starts[axis];
      if (Math.abs(d) < 1e-8) { if (o < min || o > max) { far = -1; break; } }
      else { const t1 = (min - o) / d; const t2 = (max - o) / d; near = Math.max(near, Math.min(t1, t2)); far = Math.min(far, Math.max(t1, t2)); }
    }
    if (obstacle.footprint && far >= near) [near,far]=footprintRayInterval(obstacle.footprint,origin,direction,near,far);
    if (far >= near) closest = Math.min(closest, near);
  }
  return closest;
}
function sphereDistance(origin: ArenaPoint, direction: ArenaPoint, center: ArenaPoint, radius: number) {
  const x = origin.x - center.x; const y = origin.y - center.y; const z = origin.z - center.z;
  const b = x * direction.x + y * direction.y + z * direction.z;
  const determinant = b * b - (x * x + y * y + z * z - radius * radius);
  if (determinant < 0) return Infinity;
  const t = -b - Math.sqrt(determinant); return t >= 0 ? t : Infinity;
}
/** Whether a ray that reaches `actor` passes through the head rather than the torso. */
function headHit(origin: ArenaPoint, direction: ArenaPoint, actor: ArenaActor, distance: number) {
  const head = actor.prone ? { x: actor.x, y: actor.y - PRONE_EYE_HEIGHT + .45, z: actor.z } : { x: actor.x, y: actor.y - .06, z: actor.z };
  return Math.abs(sphereDistance(origin, direction, head, .15) - distance) < .35;
}
/**
 * Someone showing only their head over a wall: the share of a bot's bursts that go at the head rather than, by habit,
 * at the body behind the wall, on first sight and once the bot has had `settle` seconds on target. A star's own pick of
 * the head (bot-talent) is added. The rest go into the wall.
 */
const OVER_COVER_HEAD = { first: .15, settled: .5, settle: 3 } as const;
/** Metres from where a bot aims on a standing body up to its head. */
const BOT_HEAD_ABOVE_CHEST = .59;
/** How far below the eye the legs begin, and how far a round must pass from the body's upright axis to find an arm. */
const LEG_BELOW_EYE = 1, ARM_FROM_AXIS = .3, ARM_BELOW_EYE = .3;
/**
 * Whether a ray that reaches `actor` strikes an arm or a leg rather than the
 * trunk. Only someone upright on foot has limbs to pick out: lying down, in a
 * seat or in the water the body is one target, as it always was.
 */
export function limbHit(origin: ArenaPoint, direction: ArenaPoint, actor: ArenaActor, distance: number) {
  if (actor.prone || actor.swimming || actor.vehicle || actor.transport || actor.horse?.mounted || !Number.isFinite(distance)) return false;
  const y = origin.y + direction.y * distance;
  if (y < actor.y - LEG_BELOW_EYE) return true;
  // A round coming almost straight down has no side to pass on.
  const flat = Math.hypot(direction.x, direction.z);
  if (flat < .2 || y > actor.y - ARM_BELOW_EYE) return false;
  return Math.abs((actor.x - origin.x) * direction.z - (actor.z - origin.z) * direction.x) / flat > ARM_FROM_AXIS;
}
export function actorRayDistance(origin: ArenaPoint, direction: ArenaPoint, actor: ArenaActor) {
  if (actor.prone) return Math.min(...[0, .55, 1.1].map(back =>
    sphereDistance(origin, direction, { x: actor.x + Math.sin(actor.yaw) * back, y: actor.y - PRONE_EYE_HEIGHT + .35, z: actor.z + Math.cos(actor.yaw) * back }, .3)));

  return Math.min(...[[0.13, 0.29], [0.62, 0.43], [1.12, 0.4]].map(([offset, radius]) =>
    sphereDistance(origin, direction, { x: actor.x, y: actor.y - offset, z: actor.z }, radius)));
}

export function arenaNavigationAnchors(obstacles: readonly Obstacle[], environment?: ArenaEnvironment, vehicleOptions?: ArenaVehicleOptions) {
  return [...(obstacles.some(o=>o.water)?[...BOAT_FOOT_ANCHORS,...[-2.6,2.6].flatMap(x=>[-15,-9].map(z=>({x,z})))]:[]),...(environment?.navigationAnchors??[]),...(environment?.battlefield && vehicleOptions ? Object.values(vehicleOptions.spawns).flatMap(p=>[-6,6].flatMap(dx=>[-6,6].map(dz=>({x:p.x+dx,z:p.z+dz})))) : [])];
}

/** Host-owned match. Clients may submit movement and aim, never damage or scores. */
export function createArena(obstacles: readonly Obstacle[], botCount: number, composition = 'mixed', environment?: ArenaEnvironment, vehicleOptions?: ArenaVehicleOptions, traversalWorld?: VerticalWorld, coverDistance?: ArenaCoverDistance, grenadeCoverTrace?: import('./grenade-flight').GrenadeTrace, sightDistance?: ArenaCoverDistance, difficulty: () => BotDifficulty = () => environment?.botDifficulty?.() ?? 'normal') {
  // Rendered cover stops every round, with or without vehicles in the match.
  // A shutter that is down hides and shelters whatever is behind it, and is in no scene: it is laid over what the scene says.
  let shutters: ReturnType<typeof createLiveProps> | undefined;
  const hasShutters = !!environment?.liveProps?.some(s => s.kind === 'shutter');
  /** `far` along a ray, or a shutter sooner. A hair past it, so that a round meets the shutter itself first. */
  const curtained = (origin: ArenaPoint, ray: ArenaPoint, far: number) => { if (!shutters?.states.size) return far; const d = shutters.curtain(origin, ray, far, elapsed); return d < far ? Math.min(far, d + .03) : far; };
  const behindShutters = (seen?: ArenaCoverDistance): ArenaCoverDistance | undefined => seen && hasShutters ? Object.assign((origin: ArenaPoint, ray: ArenaPoint, range: number) => curtained(origin, ray, seen(origin, ray, range)), { through: seen.through }) : seen;
  const cover = behindShutters(coverDistance ?? vehicleOptions?.coverDistance), sightThrough = behindShutters(sightDistance);
  /** The hour and weather on the host's screen, for the bots' eyes and ears; a clear day until it says. */
  let conditions: Readonly<BattleConditions> = CLEAR_DAY;
  const weaponDrops: MatchWeaponDrop[] = [];
  const armorDrops: MatchArmorDrop[] = [];
  let centralDrop: MatchWeaponDrop | undefined;
  let incomingDrop: ArenaPoint | undefined;
  /** Black Kite's commander: who, and once he has been sent for, whose place he has, who that was, and when he next looks round. */
  let boss: { cast: KiteOperator; entry?: InternalActor; was?: Partial<InternalActor>; view?: CommanderView; next?: number } | undefined;
  let shakenUntil = -Infinity;
  let nextCentralAt: number = CENTRAL_DROP.first;
  let claimStart: { x: number; y: number; z: number; shots: number; started: number; grenade?: number } | undefined;
  const contenders = new Set<string>();
  let dropSerial = 0, pickupSerial = 0;
  const teamArea = environment?.teamDeathmatch ?? environment?.hardpoint?.area ?? environment?.stockTake?.area;
  const ladder = !!environment?.ladder && !!environment.freeForAll;
  /** On the last step of the ladder, where there is the knife and nothing else. */
  const onBlade = (entry: InternalActor) => ladder && !!ladderStep(entry.actor.ladder).knife;
  const story = environment?.story, exercise = teamArea && story === 'war-games' ? true as const : undefined;
  /** On the side of whoever hosts this: their own bots play the same whatever difficulty they set for the others. In an exercise both sides are the Armed Forces, and in a Free for All of them nobody is on it. */
  const onHostSide = (actor: ArenaActor) => actor.faction === PLAYER_FACTION && (story !== 'war-games' || !!teamArea && actor.team === 'alpha');
  /** Armed Forces bots carry what they are issued: the plain weapon, or in an exercise a version of it by rank (FORCES_ARMAMENT). Alone, in a Free for All, each brings what it likes. */
  const issuedWeapon = (faction?: string) => faction === PLAYER_FACTION && !(environment?.freeForAll && story);
  const hardpoint = environment?.hardpoint ? createHardpoint(environment.hardpoint.sites,environment.hardpoint.area.id as HardpointAreaId) : undefined;
  const teamScores: Record<ArenaTeam, number> = {alpha:0,bravo:0};
  let stockSeed = ((environment?.seed ?? 92371) ^ 0x57a4c1) >>> 0;
  const stockRandom = () => { stockSeed = (Math.imul(stockSeed, 1664525) + 1013904223) >>> 0; return stockSeed / 4294967296; };
  const stockTake = environment?.stockTake, stockLimits = stockRules(stockTake?.area), stock = stockTake ? createStockTake(stockTake.area.id, stockTake.rooms, stockLimits, stockRandom) : undefined;
  /** The team score, whatever the match keeps it in, and what wins it. */
  const sideScores = () => hardpoint ? hardpoint.scores() : stock ? stock.scores() : teamScores;
  const sideLimit = () => hardpoint ? HARDPOINT_RULES.scoreLimit : stock ? stockLimits.scoreLimit : sized.scoreLimit;
  const sized = matchRules(teamArea ?? environment?.freeForAll), killLimit = environment?.freeForAll ? sized.ffaKillLimit : ARENA_KILL_LIMIT;
  const duration = hardpoint ? HARDPOINT_RULES.duration : stock ? stockLimits.duration : teamArea ? sized.duration : ladder ? LADDER_RULES.duration : environment?.freeForAll ? sized.ffaDuration : ARENA_DURATION;
  const bounds: RegionBounds = environment?.bounds ?? MARINA_BOUNDS;
  let swimmer = traversalWorld?.obstacles.some(o=>o.water) ? createSwimmingMovement(traversalWorld) : null;
  let traversal = traversalWorld ? createVerticalMovement({...traversalWorld,surfaces:traversalWorld.surfaces.filter(s=>!s.lift)}) : null;
  let deviceMovement = traversal ?? createVerticalMovement({ bounds, obstacles, surfaces: [], traversalObstacles: [] });
  const vehicleGround = [...obstacles, ...(traversalWorld ? verticalVehicleObstacles({...traversalWorld,bounds}) : [])];
  const navigationAnchors = arenaNavigationAnchors(obstacles, environment, vehicleOptions);
  // Only bots plan routes. A practice range has none, and working its map out takes most of a second, at the border while walking in.
  let navigator = traversalWorld && !environment?.range && (traversalWorld.surfaces.length || navigationAnchors.length) ? createVerticalNavigator(traversalWorld, navigationAnchors, environment?.bakedNavigation) : null;
  const regularLimit = environment?.battlefield?.size ?? 20;
  let liftGeometryAt=-Infinity,liftGeometry:ReturnType<typeof liftBodies>=[];
  const liveLiftBodies=()=>{if(liftGeometryAt!==elapsed){liftGeometryAt=elapsed;liftGeometry=liftBodies(traversalWorld?.lifts??[],elapsed);}return liftGeometry;};
  const floorAt = (point: ArenaPoint) => traversal?.supportHeight(point.x, point.z, point.y - .5, .35, .6,traversalWorld?.lifts?.some(l=>insideLift(l,point,-.5))?liveLiftBodies():[]) ?? cellarFloor(bounds, point.x, point.z, point.y - 1.75) ?? 0;
  /** Where somebody's feet are, never under the ground they are on: the street, or the floor of a cellar for one down there. */
  const feetOf = (at: ArenaPoint) => Math.max(groundUnder(bounds, at.x, at.z, at.y - 1.75), at.y - 1.75);
  const move = environment?.move ?? moveInMarina;
  const coverObstacles = [...obstacles.filter(o=>!o.water), ...(traversalWorld?.traversalObstacles ?? [])];
  const worldWallDistance = (origin: ArenaPoint, ray: ArenaPoint, range = 240) => {
    // Scene-backed games use rendered triangles as their sole shot/sight cover.
    // Footprints and full-height rail guards are movement approximations only.
    if (cover) return cover(origin, ray, range);
    let distance = arenaWallDistance(origin, ray, coverObstacles);
    for (const s of traversalWorld?.surfaces ?? []) {
      const low = s.axis === 'x' ? s.minX : s.minZ, high = s.axis === 'x' ? s.maxX : s.maxZ;
      const slope = (s.endHeight - s.startHeight) / (high - low);
      const denominator = ray.y - slope * ray[s.axis];
      if (s.solidBelow) {
        // Clip the sloped prism, including its authored terrain boundary.
        let near = 0, far = distance;
        const planes = [[origin.x - s.minX, ray.x], [s.maxX - origin.x, -ray.x],
          [origin.z - s.minZ, ray.z], [s.maxZ - origin.z, -ray.z], [origin.y, ray.y],
          [s.startHeight + slope * (origin[s.axis] - low) - origin.y, -denominator]];
        for (const [offset, direction] of planes) {
          if (Math.abs(direction) < 1e-8) { if (offset < 0) { far = -1; break; } }
          else if (direction > 0) near = Math.max(near, -offset / direction);
          else far = Math.min(far, -offset / direction);
        }
        if (s.footprint && far >= near) [near,far]=footprintRayInterval(s.footprint,origin,ray,near,far);
        if (far >= near) distance = Math.min(distance, near);
      }
      if (Math.abs(denominator) < 1e-8) continue;
      const t = (s.startHeight + slope * (origin[s.axis] - low) - origin.y) / denominator;
      const x = origin.x + ray.x * t, z = origin.z + ray.z * t;
      if (t >= 0 && surfaceContains(s,x,z)) distance = Math.min(distance, t);
    }
    return hasShutters ? curtained(origin, ray, distance) : distance;
  };
  function merlionTrace(origin:ArenaPoint,ray:ArenaPoint,range:number){
    let end=worldWallDistance(origin,ray,range);
    for(const v of vehicles)if(!v.despawned)end=Math.min(end,vehicleRayDistance(v,origin,ray));
    for(const t of transports.values())if(t.visible)end=Math.min(end,transportRayDistance(t,origin,ray));
    return end;
  }
  const merlion = obstacles.some(o=>o.water) ? createMerlionController(merlionTrace,environment?.savedMerlion) : null;
  const members = new Map<string, InternalActor>();
  // Faction heat (who pushes how hard where), not the activity grid `heat` further down that aims world events.
  const factionHeat = environment?.reinforcements && environment.heat ? createHeatField(environment.heat) : null;
  const isSquad = (faction: string): faction is SquadFaction => (SQUAD_FACTIONS as readonly string[]).includes(faction);
  const inside = (p: { x: number; z: number }, b: HeatSector['bounds']) => p.x >= b.minX && p.x <= b.maxX && p.z >= b.minZ && p.z <= b.maxZ;
  let vehicles: SharedVehicle[] = environment?.facilities?.savedVehicles ? structuredClone(environment.facilities.savedVehicles) : vehicleOptions ? VEHICLE_KINDS.filter(kind=>vehicleOptions.spawns[kind]).map(kind => createSharedVehicle(kind, vehicleOptions.spawns[kind]!)) : [];
  if (environment?.facilities?.savedVehicles) for (const v of vehicles) { v.occupants = [null, null, null, null]; stopVehicle(v); }
  vehicles = vehicles.filter(v => !environment?.departedVehicles?.includes(v.kind));
  const controls = new Map<string, { input: VehicleControls; expires: number }>();
  let airSortie: { pilot: string; mission: HelicopterMission; created: number; boarded: boolean } | undefined;
  const airDecisionAt = new Map<string, number>();
  interface BoatSortie { pilot:string; route:BoatRoute|null; index:number; boarded:boolean; returning:boolean; started:number; phaseAt:number; phase:'boarding'|'sailing'|'unloading'; progressAt:number; last:{x:number;z:number;yaw:number}; retryAt:number; crew:string[] }
  const boatSorties=new Map<VehicleKind,BoatSortie>(),boatDecisionAt=new Map<VehicleKind,number>();
  let aviationSeed = 173821;
  const aviationRandom = () => { aviationSeed = (Math.imul(aviationSeed, 1664525) + 1013904223) >>> 0; return aviationSeed / 4294967296; };
  const vehicleLife = new Map<VehicleKind, { idle: number; wreck: number; stuck: number; wait: number; unload: boolean; think: number; lastThink: number; crew: string[]; assembleUntil: number; departed: boolean; pickupDriver?: string; pickupStopped: number; goal?: VehicleSpawn }>();
  const lifeOf = (v: SharedVehicle) => {
    let life = vehicleLife.get(v.kind);
    if (!life) { life = { idle: 0, wreck: 0, stuck: 0, wait: 0, unload: false, think: 0, lastThink: elapsed, crew: [], assembleUntil: 0, departed: false, pickupStopped: 0 }; vehicleLife.set(v.kind, life); }
    return life;
  };
  let tick = 0; let elapsed = 0; let finished = false; let overtime = false; let winner = ''; let eventId = 0; let seed = (environment?.seed ?? 92371) >>> 0, hurtSerial = 0;
  // Which way a bot leans when there is more than one way to go (bot-routes) has a stream of its own.
  let routeSeed = (seed ^ 0x9e3779b9) >>> 0;
  const routeRandom = () => { routeSeed = (Math.imul(routeSeed, 1664525) + 1013904223) >>> 0; return routeSeed; };
  let facilities = environment?.facilities ? createFacilities(environment.facilities.sites, environment.facilities.saved) : null;
  if (facilities && !environment?.facilities?.savedVehicles) for (const v of vehicles) {
    if(isDragonBoat(v.kind)) continue;
    const site = facilities.sites.find(s => s.kind === (v.kind === 'car' ? 'garage' : 'helipad'));
    if (!site || !facilityOperational(site)) v.health = 0;
    else v.faction = site.owner!;
  }
  let proxyAutomatic=true;
  const proxies = environment?.proxies ? createProxyOperations(environment.proxies) : null;
  const feed: ArenaFeed[] = [];
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // What a bot is issued has its own stream, so the draw cannot move anything else the seed decides.
  let armamentSeed = 51787;
  const armamentRandom = () => { armamentSeed = (Math.imul(armamentSeed, 1664525) + 1013904223) >>> 0; return armamentSeed / 4294967296; };
  // So is which three streak rewards a bot carries.
  let streakSeed = 36497;
  const streakRandom = () => { streakSeed = (Math.imul(streakSeed, 1664525) + 1013904223) >>> 0; return streakSeed / 4294967296; };
  // The central crate's weapon is rolled from where everyone stands as it lands: it differs from match to match
  // once a player has moved, and the same simulation run again rolls the same crate. Nothing here may call Math.random.
  let dropSeed = 28657;
  const dropRandom = () => {
    for (const m of members.values()) dropSeed = Math.imul(dropSeed ^ Math.round(m.actor.x * 100) ^ Math.imul(Math.round(m.actor.z * 100), 40503), 2654435761) >>> 0;
    dropSeed = (Math.imul(dropSeed, 1664525) + 1013904223) >>> 0; return dropSeed / 4294967296;
  };
  // Barks draw on a stream of their own, so whether anyone spoke never changes how a fight goes.
  let barkSeed = 70411, barkId = 0, idleIn = BARK_TUNING.idleEvery[0];
  const barkRandom = () => { barkSeed = (Math.imul(barkSeed, 1664525) + 1013904223) >>> 0; return barkSeed / 4294967296; };
  // So do tactics: a bot's temperament and its choices draw on a stream nothing else reads.
  let tacticSeed = 21701;
  const tacticRandom = () => { tacticSeed = (Math.imul(tacticSeed, 1664525) + 1013904223) >>> 0; return tacticSeed / 4294967296; };
  // Moods, manners and habits have dice of their own, started from the same roll as the cast: the others start every match
  // alike, and somebody who might or might not turn up in disguise would have done the same every time.
  let mannerSeed = Math.imul(Math.floor((environment?.lobby?.roll ?? 0) * 4294967295) ^ 0x5bd1e995, 2654435761) >>> 0;
  const mannerRandom = () => { mannerSeed = (Math.imul(mannerSeed, 1664525) + 1013904223) >>> 0; return mannerSeed / 4294967296; };
  for (let i = 0; i < 4; i++) mannerRandom();
  const profileOf = (entry: InternalActor) => entry.operator?.profile ?? entry.role?.profile;
  const tacticsOf = (entry: InternalActor) => {
    if (!entry.tactics) {
      entry.tactics = createBotTactics(tacticRandom, profileOf(entry));
      // A named bot is bolder by its character, and bolder still when it is sore.
      if (entry.character) { entry.boldness = entry.tactics.aggression; retemper(entry); }
    }
    return entry.tactics;
  };
  // The match chat of the named bots. Its own stream of numbers, so a match with nobody named plays as it always did.
  let chatSeed = 51973, helloAt: Map<string, number> | undefined, chatIdleIn = 0;
  const chatRandom = () => { chatSeed = (Math.imul(chatSeed, 1664525) + 1013904223) >>> 0; return chatSeed / 4294967296; };
  const chatter = createChatDirector(chatRandom), typing: { at: number; id: string; text: string; kind: 'chat' | 'team-chat' }[] = [];
  /**
   * A named bot has a reason to type; the director decides whether it does. The fallen type too. `after` puts the
   * line that many seconds behind another it answers.
   */
  function chat(entry: InternalActor, event: ChatEvent, other?: InternalActor, offer: ChatOffer = {}, after = 0) {
    if (!entry.character || !members.has(entry.actor.id) || entry.alias !== undefined || entry.away !== undefined && event !== 'manners' || elapsed < hushedUntil && event !== 'hushed') return undefined;
    const line = chatter.offer(entry.actor.id, entry.character, event, elapsed, { you: other ? other.alias ?? other.callsign ?? other.actor.name : '', teams: !!entry.actor.team, ...offer });
    if (!line) return undefined;
    const kind = line.channel === 'team' ? 'team-chat' as const : 'chat' as const;
    if (offer.now) say(entry.actor.id, line.text, kind); else typing.push({ at: elapsed + after + line.delay, id: entry.actor.id, text: line.text, kind });
    return line;
  }
  /** The player a named bot is sorest at. */
  const sorest = (entry: InternalActor) => { let best: { id: string; level: number } | undefined; for (const [id, level] of entry.sore ?? []) if (level > (best?.level ?? 0)) best = { id, level }; return best; };
  const showSore = (entry: InternalActor) => { const most = sorest(entry); if (most) entry.actor.sore = { id: most.id, level: Math.round(most.level * 100) / 100 }; else delete entry.actor.sore; };
  /** Something between a named bot and a player that it takes to heart, or that settles it (bot-memory). */
  function hurtPride(entry: InternalActor, player: string, cause: GrudgeCause) {
    if (!entry.character || !entry.callsign) return;
    const before = entry.sore?.get(player) ?? 0, after = soreAfter(entry.callsign, before, cause);
    if (after > 0) (entry.sore ??= new Map()).set(player, after); else entry.sore?.delete(player);
    // Being laughed at goes to a hot head as another death would.
    if (cause === 'rubbed' && after > before) { entry.tilt = Math.min(1, (entry.tilt ?? 0) + (after - before) * entry.character.temper); }
    showSore(entry); retemper(entry);
  }
  /** The two moods, as they change how it plays: sore at anybody at all, a player or whichever bot keeps killing it. */
  const moodOf = (entry: InternalActor) => moodPlay(entry.character ? entry.callsign : undefined, Math.max(entry.tilt ?? 0, entry.actor.sore?.level ?? 0), entry.actor.proud ?? 0);
  function retemper(entry: InternalActor) { if (entry.tactics && entry.boldness !== undefined && entry.character) entry.tactics.aggression = temperedAggression(entry.boldness, entry.character, moodOf(entry).bold); }
  /** Something has happened that some of them would be pleased with themselves about. */
  function pleased(entry: InternalActor, cause: PrideCause) {
    const moods = entry.character && entry.callsign ? BOT_MOODS[entry.callsign] : undefined;
    if (!moods || moods.cause !== cause || entry.actor.proud) return;
    const pride = entry.pride ??= { count: 0 };
    if (++pride.count < moods.count) return;
    pride.count = 0;
    if (mannerRandom() >= BOT_PRIDE.comes) return;
    entry.actor.proud = Math.round((BOT_PRIDE.strength[0] + mannerRandom() * (BOT_PRIDE.strength[1] - BOT_PRIDE.strength[0])) * 100) / 100; retemper(entry); if (!entry.quirk) drawQuirk(entry, 1);
  }
  /** Brought down again, by what does it to this one. `left` is the share it keeps. */
  function humbled(entry: InternalActor, end: PrideEnd | 'death') {
    const moods = entry.callsign ? BOT_MOODS[entry.callsign] : undefined;
    if (!moods) return;
    if (end === 'death') entry.pride = undefined; else if (end === 'hurt' && entry.pride) entry.pride.highSince = undefined;
    if (!entry.actor.proud || end !== 'death' && !moods.ends.includes(end)) return;
    const left = end === 'death' ? entry.actor.proud * moods.survives : 0;
    if (left >= BOT_PRIDE.over) entry.actor.proud = Math.round(left * 100) / 100; else delete entry.actor.proud;
    retemper(entry);
  }
  /** Caught at it: whoever is in the match can see that it does this. */
  function caught(entry: InternalActor, habit: BotHabit) { entry.actor.habit = habit; entry.habitUntil = elapsed + MANNERS.shown; }
  let mannersAt = -Infinity;
  /** Too many deaths in a row, and it is gone. The line comes first, then the empty place. */
  function considerQuit(entry: InternalActor) {
    const way = RAGE_QUIT.who[entry.callsign ?? ''], manners = entry.manners ??= { block: 0, nudge: 0 };
    if (!way || manners.quit || (entry.losing ?? 0) < way.deaths || environment?.endless || environment?.passive || overtime || duration - elapsed < RAGE_QUIT.late || matchShare() >= RAGE_QUIT.near || mannerRandom() >= RAGE_QUIT.chance) return false;
    manners.quit = true; chat(entry, 'manners', undefined, { pool: way.going, answer: true, now: true });
    entry.away = RAGE_QUIT.away[0] + mannerRandom() * (RAGE_QUIT.away[1] - RAGE_QUIT.away[0]); entry.actor.away = true; entry.losing = 0; caught(entry, 'quit');
    announce(`${entry.callsign} left the match`);
    return true;
  }
  /** Whether one that quit is still gone. Its place is kept: nobody else is sent in. */
  function stayAway(entry: InternalActor, dt: number) {
    entry.away! -= dt * (standing(entry) === 'trailing' ? RAGE_QUIT.hurry : 1);
    if (entry.away! > 0 && !overtime) return true;
    entry.away = undefined; delete entry.actor.away; entry.actor.respawnIn = 0;
    announce(`${entry.callsign} joined the match`); chat(entry, 'manners', undefined, { pool: RAGE_QUIT.who[entry.callsign ?? '']?.back ?? [], answer: true });
    return false;
  }
  /** How near the match is to being won, 0 to 1. */
  const matchShare = () => teamArea ? Math.max(sideScores().alpha, sideScores().bravo) / sideLimit() : ladder ? Math.max(0, ...[...members.values()].map(m => ladderClimbed(m.actor.ladder))) / LADDER_RULES.total
    : Math.max(0, ...[...members.values()].map(m => m.actor.kills)) / killLimit;
  /** On its feet with nothing going on: not hurt, not shooting, nobody in sight. A teammate is only ever bothered then. */
  const atEase = (m: InternalActor) => canKnife(m) && !m.actor.carrying && !m.heal && !(elapsed < (m.shieldUntil ?? 0)) && m.actor.health >= m.healthMax * MANNERS.healthy && elapsed - m.lastHurt > MANNERS.unhurt && elapsed - (m.lastFight ?? -Infinity) > MANNERS.calm && elapsed - (m.shotFlash?.at ?? -Infinity) > MANNERS.calm && !preparingPlayers.has(m.actor.id)
    && !(environment?.hardpoint && inControlSite(m.actor, controlAt(elapsed, environment.hardpoint.sites).site));
  /** Getting out from under fire comes before any of it. */
  const ducking = (m: InternalActor) => !!m.threat && elapsed < m.threat.evadeUntil;
  /** A teammate who annoys it, and what it does about them. */
  function considerManners(entry: InternalActor) {
    const { actor } = entry, name = entry.callsign ?? '', team = actor.team, manners = entry.manners ??= { block: 0, nudge: 0 };
    if (!team || entry.errand || entry.order || entry.anchor || ducking(entry) || !atEase(entry)) return;
    const mates = [...members.values()].filter(m => m !== entry && m.actor.team === team && m.playing !== false && Math.abs(m.actor.y - actor.y) < 1.5 && atEase(m) && !m.errand);
    const near = (m: InternalActor) => distance(m.actor, actor) - (m.actor.bot ? 0 : 6), aimable = (m: InternalActor) => { const d = distance(m.actor, actor); return d >= NUDGE.within[0] && d <= NUDGE.within[1] && !isLauncherMode(actor.weapon) && clearTo(actor, chestOf(m.actor)); };
    if (entry.owed) {
      const owed = entry.owed, whom = mates.find(m => m.actor.id === owed.id);
      if (elapsed - owed.at > NUDGE.sour) entry.owed = undefined; else if (whom && aimable(whom)) { entry.owed = undefined; setOff(entry, whom, 'nudge'); entry.errand!.answer = true; }
      return;
    }
    if (elapsed < MANNERS.first || elapsed - mannersAt < MANNERS.rest || overtime) return;
    const nudge = NUDGE.who[name], block = BLOCKING.who[name];
    if (nudge && manners.nudge < MANNERS.most) {
      const robbed = entry.robbed && elapsed - entry.robbed.at <= NUDGE.sour ? entry.robbed.by : undefined;
      const whom = mates.filter(m => (nudge.at === 'thief' ? m.actor.id === robbed : (m.still ?? 0) >= NUDGE.still) && aimable(m)).sort((a, b) => near(a) - near(b))[0];
      if (whom && mannerRandom() < MANNERS.chance) { manners.nudge++; mannersAt = elapsed; entry.robbed = undefined; setOff(entry, whom, 'nudge'); return; }
    }
    if (block && manners.block < MANNERS.most) {
      const best = Math.max(0, ...[...members.values()].filter(m => m.actor.team === team).map(m => m.actor.kills));
      const whom = mates.filter(m => distance(m.actor, actor) <= BLOCKING.within && (block.at === 'bad' ? isFeeding(m.actor.kills, m.actor.deaths) : m.actor.kills === best && m.actor.kills >= BLOCKING.good.kills && m.actor.kills >= actor.kills + BLOCKING.good.ahead)).sort((a, b) => near(a) - near(b))[0];
      if (whom && mannerRandom() < MANNERS.chance) { manners.block++; mannersAt = elapsed; setOff(entry, whom, 'block'); }
    }
  }
  /** How it is this life. Full of itself, it is always something. */
  function drawQuirk(entry: InternalActor, chance: number = QUIRKS.drawn) {
    const list = entry.character ? QUIRKS.who[entry.callsign ?? ''] : undefined;
    if (!list) return;
    const fits = list.filter(q => list.length === 1 || q !== entry.lastQuirk);
    entry.quirk = mannerRandom() < chance ? fits[Math.floor(mannerRandom() * fits.length)] : undefined;
    if (entry.quirk) entry.lastQuirk = entry.quirk;
  }
  /** No longer going by somebody else's name: the whole match hears who it was. */
  function unmask(entry: InternalActor, quietly = false) {
    if (!entry.alias) return;
    const was = entry.alias, known = entry.actor.name; entry.alias = undefined; nameActor(entry);
    if (winner && winner === known) winner = entry.actor.name;
    if (quietly) return;
    caught(entry, 'disguise'); announce(`${was} was ${entry.callsign} all along`); chat(entry, 'manners', undefined, { pool: DISGUISE.says, answer: true });
  }
  let coachedAt = -Infinity;
  /** What a teammate did wrong, by what the match saw of it. */
  function coach(victim: InternalActor, attacker: InternalActor) {
    const teacher = [...members.values()].find(m => m.callsign === COACH.name && m.character && !m.reserve && m.actor.team === victim.actor.team);
    if (!teacher || elapsed - coachedAt < COACH.again || mannerRandom() >= COACH.chance) return;
    const remark = coachRemark({ behind: fromBehind(attacker.actor, victim.actor), reloading: (victim.ammo[victim.actor.weapon]?.reloadRemaining ?? 0) > 0, still: victim.still ?? 0, far: distance(attacker.actor, victim.actor),
      alone: ![...members.values()].some(m => m !== victim && m.actor.team === victim.actor.team && m.actor.alive && !m.reserve && distance(m.actor, victim.actor) <= COACH.alone) });
    if (chat(teacher, 'manners', victim, { pool: COACH.says[remark], answer: true })) { coachedAt = elapsed; caught(teacher, 'coach'); }
  }
  /** The side that is sitting on its lead, once somebody has told it to. */
  let sitting: ArenaTeam | undefined, sat = false;
  /** Its quirk, where that takes looking about: a doorway to stop in, a station to complain about, a clock to run down. */
  function stepQuirk(entry: InternalActor) {
    const { actor } = entry, team = actor.team;
    if (entry.callsign === 'Mahaguru' && team && !environment?.hardpoint && environment?.teamDeathmatch) {
      if (!sat && duration - elapsed <= CLOCK.left && standing(entry) === 'leading') { sat = true; if (mannerRandom() < CLOCK.chance) { sitting = team; caught(entry, 'clock'); chat(entry, 'manners', undefined, { pool: CLOCK.says, answer: true }); } }
      else if (sitting === team && standing(entry) !== 'leading') sitting = undefined;
    }
    if (entry.quirk === 'solo' && environment?.hardpoint && team && elapsed > SOLO.after && elapsed >= (entry.complainAt ?? 0)) {
      const { site } = controlAt(elapsed, environment.hardpoint.sites);
      if (![...members.values()].some(m => m.actor.team === team && m.actor.alive && inControlSite(m.actor, site)) && chat(entry, 'manners', undefined, { pool: SOLO.says })) { entry.complainAt = elapsed + SOLO.again; caught(entry, 'solo'); }
    }
    if (entry.quirk === 'doorway' && team && elapsed >= (entry.doorNext ?? 0) && (entry.speed ?? 0) > 1 && !entry.threat && !entry.errand && elapsed - (entry.lastFight ?? -Infinity) > MANNERS.unhurt && entry.velocity) {
      const x = entry.velocity.x / entry.speed!, z = entry.velocity.z / entry.speed!;
      if ([...members.values()].some(m => m !== entry && m.actor.team === team && m.actor.alive && !m.reserve && distance(m.actor, actor) <= DOORWAY.mate) && botRoom(entry, -z, x, DOORWAY.probe) + botRoom(entry, z, -x, DOORWAY.probe) < DOORWAY.narrow) {
        entry.doorUntil = elapsed + DOORWAY.stands; entry.doorNext = elapsed + DOORWAY.again; caught(entry, 'doorway');
      }
    }
  }
  /** Where to walk so as to be one step behind somebody else. */
  function behindSomebody(entry: InternalActor, dt: number): ArenaPoint | undefined {
    const { actor } = entry, usable = (m: InternalActor | undefined): m is InternalActor => !!m && m !== entry && m.actor.alive && !m.reserve && !!actor.team && m.actor.team === actor.team && !m.actor.vehicle && m.quirk !== 'bait' && Math.abs(m.actor.y - actor.y) < 3 && distance(m.actor, actor) <= BAIT.within;
    let mate = entry.bait ? members.get(entry.bait.id) : undefined;
    if (!usable(mate)) {
      if (entry.bait?.fell && elapsed - entry.bait.fell.at <= BAIT.thanks) return undefined;
      mate = [...members.values()].filter(usable).sort((a, b) => distance(a.actor, actor) - distance(b.actor, actor))[0];
      if (!mate) { entry.bait = undefined; return undefined; }
      entry.bait = { id: mate.actor.id, near: 0 };
    }
    const moving = (mate.speed ?? 0) > .5 && mate.velocity, x = moving ? moving.x / mate.speed! : -Math.sin(mate.actor.yaw), z = moving ? moving.z / mate.speed! : -Math.cos(mate.actor.yaw);
    if (distance(mate.actor, actor) <= BAIT.near && (entry.bait!.near += dt) >= BAIT.shows && entry.actor.habit !== 'bait') { caught(entry, 'bait'); entry.bait!.near = 0; }
    return { x: clamp(mate.actor.x - x * BAIT.back, bounds.minX + .5, bounds.maxX - .5), y: mate.actor.y, z: clamp(mate.actor.z - z * BAIT.back, bounds.minZ + .5, bounds.maxZ - .5) };
  }
  const clearTo = (from: ArenaPoint, to: ArenaPoint) => { const far = distance(from, to); return far < .3 || worldWallDistance(from, { x: (to.x - from.x) / far, y: (to.y - from.y) / far, z: (to.z - from.z) / far }, far) >= far - .05; };
  /** The causes and ends that take time: the score, the high ground, a round close by, and not being talked to. */
  function stepMoods() {
    for (const entry of members.values()) {
      if (entry.actor.habit && elapsed >= (entry.habitUntil ?? 0) && !entry.away) delete entry.actor.habit;
      if (!entry.character || entry.reserve || !entry.actor.alive || elapsed < (entry.moodCheck ?? 0)) continue;
      entry.moodCheck = elapsed + BOT_PRIDE.every; considerManners(entry); stepQuirk(entry);
      const { actor } = entry, ahead = standing(entry) === 'leading';
      if (actor.proud) {
        if (!ahead) humbled(entry, 'level');
        if ((entry.tactics?.suppression ?? 0) > BOT_PRIDE.shotAt) humbled(entry, 'shotAt');
        if (elapsed - (entry.pride?.answered ?? -Infinity) > BOT_PRIDE.ignored) humbled(entry, 'ignored');
        continue;
      }
      const up = (actor.ground ?? floorAt(actor)) - (bounds.groundHeight?.(actor.x, actor.z) ?? 0) >= BOT_PRIDE.high, pride = entry.pride ??= { count: 0 };
      // Once for each time its side gets well ahead, whether anything came of it or not.
      if (!ahead) pride.led = undefined; else if (!pride.led) { pride.led = true; pleased(entry, 'leading'); }
      if (!up) pride.highSince = undefined;
      else if (elapsed - (pride.highSince ??= elapsed) >= BOT_PRIDE.highFor) { pride.highSince = undefined; pleased(entry, 'high'); }
    }
  }
  /** What a kill gives a named bot to be pleased about, and what it may set off to do about it. */
  function afterKill(entry: InternalActor, victim: InternalActor, soreAt: number) {
    const { actor } = entry, far = distance(actor, victim.actor), name = entry.callsign ?? '';
    pleased(entry, 'kill');
    // They were not shooting back, or for a player, who may have been too slow to, it was from behind.
    if (victim.actor.bot ? victim.target !== actor.id : fromBehind(actor, victim.actor)) pleased(entry, 'unseen');
    if (far >= BOT_PRIDE.far) pleased(entry, 'far'); else if (far <= BOT_PRIDE.close) pleased(entry, 'close');
    if ([...members.values()].some(m => m !== entry && m !== victim && m.actor.alive && !m.reserve && distance(m.actor, actor) <= BOT_PRIDE.watched)) pleased(entry, 'watched');
    const { stabBody, dance } = BOT_ERRANDS;
    if (!canKnife(entry) || entry.anchor || actor.carrying || environment?.hardpoint && inControlSite(actor, controlAt(elapsed, environment.hardpoint.sites).site)) return;
    if (name === stabBody.name && soreAt >= stabBody.sore && far <= stabBody.within) setOff(entry, victim, 'stab-body');
    else if (dance.names.includes(name as never) && actor.proud && far <= dance.within && mannerRandom() < dance.chance) setOff(entry, victim, 'dance');
  }
  function setOff(entry: InternalActor, whom: InternalActor, kind: Exclude<BotErrand['kind'], 'loot'>) {
    entry.errand = { kind, at: { x: whom.actor.x, y: whom.actor.y, z: whom.actor.z }, id: whom.actor.id, life: whom.actor.deaths, since: elapsed, until: elapsed + (kind === 'block' ? BLOCKING.longest : kind === 'nudge' ? NUDGE.longest : BOT_ERRANDS.longest), done: 0, next: 0 };
    entry.navigation = undefined; entry.burst = 0; caught(entry, kind);
  }
  function endErrand(entry: InternalActor) { if (entry.errand) { entry.errand = undefined; entry.navigation = undefined; delete entry.actor.knife; } }
  /** A named bot comes into a match as sore as it is, and a hot head already out for whoever did it. */
  function takeSeat(entry: InternalActor, sore: ReadonlyMap<string, number>) {
    entry.sore = new Map(sore); entry.soreBefore = new Map(sore); entry.duels = undefined; entry.soreLook = undefined; entry.feud = undefined; entry.prey = undefined; entry.run = 0; entry.pride = undefined; entry.moodCheck = undefined; delete entry.actor.proud; endErrand(entry); entry.errandFor = undefined;
    delete entry.actor.gesture; entry.posing = undefined; entry.gestureDue = entry.greeting = undefined; entry.greeted = undefined;
    entry.away = undefined; delete entry.actor.away; delete entry.actor.habit; entry.losing = 0; entry.manners = undefined; entry.lastHit = undefined; entry.robbed = undefined; entry.owed = undefined;
    entry.quirk = undefined; entry.lastQuirk = undefined; entry.bait = undefined; entry.doorUntil = undefined; entry.doorNext = undefined; entry.complainAt = undefined; entry.accused = undefined; entry.toilet = undefined;
    const most = sorest(entry); entry.tilt = most ? most.level * (entry.character?.temper ?? 0) : 0;
    if (most) entry.feud = { id: most.id, count: 1 };
    // Under somebody else's name, unless it has come for somebody: then it wants them to know.
    entry.alias = entry.callsign === DISGUISE.name && !most && entry.plain && mannerRandom() < DISGUISE.chance ? entry.plain : undefined;
    showSore(entry); retemper(entry);
  }
  /** The match is over: what each of them takes away with it. Those who came out ahead of a player are square with them. */
  function settleSore() {
    for (const entry of members.values()) if (entry.character && entry.callsign && entry.sore) {
      for (const [id, level] of [...entry.sore]) {
        const duel = entry.duels?.get(id), left = soreAfterMatch(entry.callsign, level, !!duel && duel.got > duel.fell);
        if (left) entry.sore.set(id, left); else entry.sore.delete(id);
      }
      showSore(entry);
    }
  }
  /** Rubs it in to the named bot a player has just killed. Returns it, if there is one and it was recent. */
  function rubIn(player: InternalActor) {
    const felled = player.felled, bot = felled && elapsed - felled.at <= BOT_GRUDGE.rubbing ? members.get(felled.id) : undefined;
    if (!bot || !hostile(player.actor, bot.actor)) return undefined;
    // Once for each time it goes down, however it is done.
    if (!felled!.rubbed) { felled!.rubbed = true; hurtPride(bot, player.actor.id, 'rubbed'); }
    return bot;
  }
  /** Crouching up and down over somebody is a taunt too. */
  function stepBobbing() {
    for (const entry of members.values()) {
      const felled = entry.felled;
      if (!felled) continue;
      if (elapsed - felled.at > BOT_GRUDGE.rubbing || !entry.actor.alive) { entry.felled = undefined; continue; }
      const low = spottingStance(entry.actor.prone, entry.actor.y, entry.actor.ground ?? floorAt(entry.actor)) === 'crouch';
      if (low === felled.low) continue;
      felled.low = low;
      if (felled.rubbed || Math.hypot(entry.actor.x - felled.x, entry.actor.z - felled.z) > BOT_GRUDGE.over || ++felled.bobs < BOT_GRUDGE.bobs) continue;
      const bot = rubIn(entry); if (bot) chat(bot, 'taunted', entry, { answer: true });
    }
  }
  const flames = new Map<string, number>(); let flameAfter = -Infinity, lastWordsSaid = false, hushedUntil = -Infinity;
  /** What a kill does to the heads of the named bots in it, and what they and their teams type about it. */
  function settleScore(attacker: InternalActor, victim: InternalActor) {
    const tally = (bot: InternalActor, id: string) => { const duels = bot.duels ??= new Map(), duel = duels.get(id) ?? { got: 0, fell: 0, unanswered: bot.soreBefore?.has(id) ? 1 : 0 }; duels.set(id, duel); return duel; };
    if (!attacker.actor.bot) {
      attacker.felled = victim.character ? { id: victim.actor.id, at: elapsed, x: victim.actor.x, z: victim.actor.z, low: spottingStance(attacker.actor.prone, attacker.actor.y, attacker.actor.ground ?? floorAt(attacker.actor)) === 'crouch', bobs: 0 } : undefined;
      if (victim.character) { const duel = tally(victim, attacker.actor.id); duel.fell++; hurtPride(victim, attacker.actor.id, duel.unanswered++ ? 'again' : 'first'); }
    }
    const soreAt = attacker.sore?.get(victim.actor.id) ?? 0;
    // Somebody else's kill, as one of them sees it.
    for (const m of members.values()) if (m.character && m !== attacker && m.actor.team && m.actor.team === attacker.actor.team && m.lastHit?.id === victim.actor.id && m.lastHit.life === victim.actor.deaths && elapsed - m.lastHit.at <= NUDGE.stolen) m.robbed = { by: attacker.actor.id, at: elapsed };
    attacker.losing = 0;
    if (!victim.actor.bot && attacker.character) { const duel = tally(attacker, victim.actor.id); duel.got++; duel.unanswered = 0; hurtPride(attacker, victim.actor.id, 'even'); }
    if (victim.character) {
      const count = victim.feud?.id === attacker.actor.id ? victim.feud.count + 1 : 1;
      victim.feud = { id: attacker.actor.id, count, from: { x: attacker.actor.x, y: attacker.actor.y, z: attacker.actor.z } };
      victim.tilt = tiltAfterDeath(victim.tilt ?? 0, victim.character.temper, count); victim.run = 0; humbled(victim, 'death'); endErrand(victim); victim.losing = (victim.losing ?? 0) + 1;
      if (victim.prey?.id === attacker.actor.id) victim.prey = undefined;
      // What it says is settled below, once it is known whether its rival had a word first.
    }
    if (victim.character) considerQuit(victim);
    // Rivals have words for each other and nobody else: the killer first, the fallen in answer.
    const knownAs = (m: InternalActor) => m.alias ? undefined : m.callsign, gloat = rivalLines(knownAs(attacker), knownAs(victim), 'kill'), retort = rivalLines(knownAs(victim), knownAs(attacker), 'death');
    const gloated = gloat && attacker.character && victim.character ? chat(attacker, 'rival', victim, { pool: gloat }) : undefined;
    if (victim.character) {
      const count = victim.feud!.count;
      if (gloated && retort) chat(victim, 'rival', attacker, { pool: retort, answer: true }, gloated.delay);
      else if (victim.callsign === ACCUSE.name && victim.away === undefined && !victim.accused && count >= ACCUSE.deaths && victim.actor.team && mannerRandom() < ACCUSE.chance) {
        victim.accused = true; caught(victim, 'accuse');
        const line = chat(victim, 'manners', attacker, { pool: ACCUSE.says, answer: true }), calm = [...members.values()].filter(m => m !== victim && m.character && !m.reserve && m.actor.team === victim.actor.team).sort((a, b) => a.character!.temper - b.character!.temper)[0];
        if (line && calm) chat(calm, 'manners', attacker, { pool: ACCUSE.no, answer: true }, line.delay);
      }
      else chat(victim, count >= BOT_CHAT.personal ? 'deathAgain' : 'death', attacker, { step: count - BOT_CHAT.personal });
    }
    if (attacker.character) {
      const revenge = attacker.feud?.id === victim.actor.id, run = attacker.run = (attacker.run ?? 0) + 1, rung = (BOT_CHAT.streaks as readonly number[]).indexOf(run);
      const again = attacker.prey?.id === victim.actor.id ? attacker.prey.count + 1 : 1; attacker.prey = { id: victim.actor.id, count: again };
      attacker.tilt = tiltAfterKill(attacker.tilt ?? 0, revenge); if (revenge) attacker.feud = undefined;
      afterKill(attacker, victim, soreAt); retemper(attacker);
      const stolen = attacker.quirk === 'steal' ? [...members.values()].find(m => m !== attacker && m.actor.team && m.actor.team === attacker.actor.team && m.lastHit?.id === victim.actor.id && m.lastHit.life === victim.actor.deaths && elapsed - m.lastHit.at <= STEAL.within) : undefined;
      const thanked = attacker.bait?.fell?.by === victim.actor.id && elapsed - attacker.bait.fell.at <= BAIT.thanks ? members.get(attacker.bait.id) : undefined;
      if (stolen) caught(attacker, 'steal'); if (thanked) { caught(attacker, 'bait'); attacker.bait = undefined; }
      if (gloated) { /* Said already. */ }
      else if (stolen) chat(attacker, 'manners', stolen, { pool: STEAL.says });
      else if (thanked) chat(attacker, 'manners', thanked, { pool: BAIT.says, answer: true });
      else if (!victim.actor.bot && COMPLIMENT.who[attacker.callsign ?? ''] && mannerRandom() < COMPLIMENT.chance) { caught(attacker, 'compliment'); chat(attacker, 'manners', victim, { pool: COMPLIMENT.who[attacker.callsign!], answer: true }); }
      else if (revenge) chat(attacker, 'revenge', victim);
      else if (rung >= 0) chat(attacker, 'streak', victim, { step: rung });
      else if (again >= BOT_CHAT.personal) chat(attacker, 'dominate', victim, { step: again - BOT_CHAT.personal });
      else chat(attacker, victim.actor.bot ? 'kill' : 'killPlayer', victim);
    }
    if (attacker.alias && attacker.actor.kills >= DISGUISE.kills) unmask(attacker);
    for (const m of members.values()) if (m.bait?.id === victim.actor.id) m.bait.fell = { at: elapsed, by: attacker.actor.id };
    if (!victim.actor.bot && victim.actor.team) coach(victim, attacker);
    // Somebody who keeps dying hears about it from a teammate with a temper; they may answer, and a cooler head step in.
    const team = victim.actor.team;
    if (!team || elapsed < flameAfter || !isFeeding(victim.actor.kills, victim.actor.deaths)) return;
    const mates = [...members.values()].filter(m => m !== victim && m.character && !m.reserve && m.away === undefined && m.actor.team === team);
    for (const flamer of mates.filter(m => m.character!.temper >= BOT_CHAT.hot).sort((x, y) => y.character!.temper - x.character!.temper)) {
      const key = `${flamer.actor.id}>${victim.actor.id}`, step = flames.get(key) ?? 0, line = chat(flamer, 'flame', victim, { step });
      if (!line) continue;
      flames.set(key, step + 1); flameAfter = elapsed + BOT_CHAT.flameAgain;
      const answered = chat(victim, 'flamed', flamer, { step, answer: true }, line.delay);
      const cool = mates.find(m => m !== flamer && m.character!.temper < BOT_CHAT.cool);
      if (cool) chat(cool, 'defend', victim, { answer: true }, line.delay + (answered?.delay ?? 0));
      break;
    }
  }
  /** What the named make of a player's callout, in the chat: see CalloutChat. */
  function answerCallout(caller: InternalActor, kind: CalloutChat) {
    if (kind !== 'hush') for (const m of members.values()) if (m.character && !m.reserve) { (m.pride ??= { count: 0 }).answered = elapsed; pleased(m, 'answered'); }
    const named = [...members.values()].filter(m => m.character && !m.reserve), foes = named.filter(m => hostile(caller.actor, m.actor)), mates = named.filter(m => !hostile(caller.actor, m.actor));
    if (kind === 'hush') {
      // A parting shot from the mouthiest couple, and then quiet: what was being typed is never sent.
      typing.length = 0; hushedUntil = elapsed + BOT_CHAT.hush;
      let after = 0, said = 0;
      for (const m of [...named].sort((a, b) => b.character!.chatty * (1 + b.character!.temper) - a.character!.chatty * (1 + a.character!.temper))) {
        if (said >= BOT_CHAT.backchat) break;
        const line = chat(m, 'hushed', caller, { answer: true }, after); if (line) { after += line.delay; said++; }
      }
    } else if (kind === 'talk') {
      const quiet = elapsed < hushedUntil; hushedUntil = -Infinity;
      if (quiet && named.length) chat(named[Math.floor(chatRandom() * named.length)], 'idle', undefined, { answer: true });
    } else if (kind === 'taunt') {
      // The one they have just killed, if it has a name; otherwise the proudest of the other side takes it up.
      const felled = rubIn(caller);
      if (felled) { chat(felled, 'taunted', caller, { answer: true }); return; }
      const proud = [...foes].sort((a, b) => b.character!.bravado - a.character!.bravado).find(m => chat(m, 'taunted', caller, { answer: true }));
      void proud;
    } else if (kind === 'praise') {
      // Whoever last got the caller, if they are named; else one of the caller's own side.
      const killer = named.find(m => m.actor.id === caller.grudge?.id);
      if (killer) hurtPride(killer, caller.actor.id, 'praised');
      if (!(killer && chat(killer, 'praised', caller, { answer: true }))) mates.find(m => chat(m, 'praised', caller, { answer: true }));
    } else if (kind === 'blame') [...mates].sort((a, b) => b.character!.temper - a.character!.temper).find(m => chat(m, 'flamed', caller, { answer: true }));
  }
  /** Whether a bot's side is well ahead or well behind, by the score that ends the match. */
  function standing(entry: InternalActor): 'leading' | 'trailing' | undefined {
    const team = entry.actor.team;
    if (team && teamArea) {
      const scores = sideScores(), limit = sideLimit(), other = team === 'alpha' ? 'bravo' : 'alpha';
      const lead = (scores[team] - scores[other]) / Math.max(1, limit);
      return lead >= BOT_CHAT.margin ? 'leading' : lead <= -BOT_CHAT.margin ? 'trailing' : undefined;
    }
    const tally = (m: InternalActor) => ladder ? ladderClimbed(m.actor.ladder) : m.actor.kills;
    const best = Math.max(0, ...[...members.values()].filter(m => m !== entry && !m.reserve).map(tally)), lead = tally(entry) - best;
    return lead >= BOT_CHAT.kills ? 'leading' : lead <= -BOT_CHAT.kills ? 'trailing' : undefined;
  }
  /** As the match ends, a few of the named have a last word. Typed at once: nothing steps after this. */
  function lastWords() {
    if (lastWordsSaid) return; lastWordsSaid = true;
    const scores = teamArea ? sideScores() : undefined;
    const named = [...members.values()].filter(m => m.character && !m.reserve && m.away === undefined).sort(() => chatRandom() - .5);
    let said = 0;
    for (const m of named) {
      if (said >= BOT_CHAT.lastWords) break;
      // One who came in sore and leaves ahead says that it is settled.
      const settled = [...m.soreBefore ?? []].find(([id]) => { const duel = m.duels?.get(id); return !!duel && duel.got > duel.fell; })?.[0], whom = settled ? members.get(settled) : undefined;
      if (whom && chat(m, 'revenge', whom, { pool: BOT_GRUDGES[m.callsign ?? '']?.square ?? [], answer: true, now: true })) { said++; continue; }
      const team = m.actor.team, won = scores && team ? scores[team] === scores[team === 'alpha' ? 'bravo' : 'alpha'] ? undefined : scores[team] > scores[team === 'alpha' ? 'bravo' : 'alpha'] : winner === 'Draw' ? undefined : winner === m.actor.name;
      if (won !== undefined && chat(m, won ? 'won' : 'lost', undefined, { answer: true, now: true })) said++;
    }
  }
  /** Hello, or a word to whoever it is still sore at from last time. */
  function greet(entry: InternalActor) {
    const id = [...entry.soreBefore?.keys() ?? []][0], whom = id ? members.get(id) : undefined;
    if (whom && hostile(entry.actor, whom.actor) && chat(entry, 'revenge', whom, { pool: BOT_GRUDGES[entry.callsign ?? '']?.back ?? [], answer: true })) return;
    chat(entry, 'join');
  }
  function stepChat(dt: number) {
    for (let i = 0; i < typing.length; i++) if (typing[i].at <= elapsed) { const [line] = typing.splice(i--, 1); if (members.has(line.id)) say(line.id, line.text, line.kind); }
    const named = [...members.values()].filter(m => m.character && !m.reserve);
    if (!named.length) return;
    // Hello, once each, at a moment of its own early in the match.
    helloAt ??= new Map(named.map(m => [m.actor.id, BOT_CHAT.hello[0] + chatRandom() * (BOT_CHAT.hello[1] - BOT_CHAT.hello[0])]));
    for (const m of named) { const at = helloAt.get(m.actor.id); if (at !== undefined && elapsed >= at) { helloAt.delete(m.actor.id); greet(m); } }
    if ((chatIdleIn -= dt) > 0) return;
    chatIdleIn = BOT_CHAT.idle[0] + chatRandom() * (BOT_CHAT.idle[1] - BOT_CHAT.idle[0]);
    if (elapsed <= BOT_CHAT.hello[1]) return;
    // A remark about the score when there is one to make, or about nothing much.
    const speaker = named[Math.floor(chatRandom() * named.length)];
    chat(speaker, standing(speaker) ?? 'idle');
  }
  const barker = createBarkDirector(barkRandom), barks: ArenaBark[] = [], replies: { id: string; event: BarkEvent; at: number }[] = [];
  const say = (actor: string, text: string, kind: ArenaBark['kind'], extra: Pick<ArenaBark, 'callout' | 'at'> = {}) => {
    const said: ArenaBark = { id: String(++barkId), actor, text, kind, ...extra }; barks.push(said);
    if (barks.length > MAX_ARENA_BARKS) barks.shift();
    return said;
  };
  /** A bot has a reason to speak; the director decides whether they do and in what words. */
  function bark(entry: InternalActor, event: BarkEvent) {
    const actor = entry.actor;
    if (!actor.bot || !actor.alive || entry.reserve || isProxyFaction(actor.faction)) return;
    const text = barker.offer(actor.id, { faction: actor.faction, side: getArenaFaction(actor.faction)?.side, role: actor.role, rank: actor.rank, operator: actor.operator }, event, elapsed);
    if (text) say(actor.id, text, event);
  }
  const announce = (text: string, killerId?: string, victimId?: string, bounty?: RaiderBounty, cause?: string, overkill?: number, shot?: { gun?: string; headshot: boolean }) => {
    feed.push({ ...(validRaiderBounty(bounty) ? { bounty } : {}), id: String(++eventId), text, ...(killerId ? { killerId } : {}), ...(victimId ? { victimId } : {}), ...(cause ? { cause } : {}), ...(overkill ? { overkill } : {}), ...(shot?.gun ? { gun: shot.gun } : {}), ...(shot?.headshot ? { headshot: true as const } : {}) });
    if (feed.length > 8) feed.shift();
  };
  const groundObstacles = obstacles.filter(o => (o.maxY ?? 200) > 0.15);
  /** The ground at a point: the street's, or with somebody's feet given and those feet in a cellar, the floor they are on. */
  const patrolGround = (x:number,z:number,feet?:number) => {
    const below=feet===undefined?null:cellarFloor(bounds,x,z,feet), floor=below??bounds.groundHeight?.(x,z)??0;
    return traversal?.supportHeight(x,z,(feet===undefined?floor:Math.max(floor,feet))+.35,.4,1.8)??floor;
  };
  /** Which floor somebody is on, for the two around this, in a place with floors over one another; nowhere else does it matter. */
  const storeyOf = (at: ArenaPoint) => bounds.cellars ? feetOf(at) : undefined;
  const clearSpawn = (p: { x: number; z: number }, feet?: number) => {
    const floor=patrolGround(p.x,p.z,feet);
    // Under the street the walls are all the traversal's, and what stands on the street is not in the way.
    if (floor < -2 && traversal && !traversal.canOccupy(p.x, floor, p.z, .4, 1.8)) return false;
    return Number.isFinite(p.x) && Number.isFinite(p.z) &&
    p.x - 0.5 >= bounds.minX && p.x + 0.5 <= bounds.maxX && p.z - 0.5 >= bounds.minZ && p.z + 0.5 <= bounds.maxZ &&
    !vehicles.some(v => { if (v.despawned) return false; const b = vehicleBounds(v); return floor > -2 && v.y < 2 && p.x + .5 > b.minX && p.x - .5 < b.maxX && p.z + .5 > b.minZ && p.z - .5 < b.maxZ; }) &&
    !groundObstacles.some(o => (o.minY??0)<floor+1.8 && (o.maxY??Infinity)>floor && p.x + 0.5 > o.minX && p.x - 0.5 < o.maxX && p.z + 0.5 > o.minZ && p.z - 0.5 < o.maxZ);
  };
  const clearSitePoint = (p: {x:number;z:number}, site: FacilitySite) => {
    const ground=bounds.groundHeight?.(site.x,site.z)??0;
    if (Math.abs(site.y-ground)<.35) return clearSpawn(p);
    return !!traversal && traversal.canOccupy(p.x,site.y,p.z,.5,1.8) &&
      Math.abs((traversal.supportHeight(p.x,p.z,site.y+.1,.5,1.8)??-100)-site.y)<.1;
  };
  const validSpawns = (environment?.spawns ?? SPAWNS).filter(clearSpawn);
  if (!validSpawns.length) {
    const area = environment ? { minX: bounds.minX + 0.75, maxX: bounds.maxX - 0.75, minZ: bounds.minZ + 0.75, maxZ: bounds.maxZ - 0.75 } : { minX: -78, maxX: 20, minZ: 54, maxZ: 80 };
    const incrementX = environment ? Math.max(3, (area.maxX - area.minX) / 24) : 3;
    const incrementZ = environment ? Math.max(3, (area.maxZ - area.minZ) / 24) : 3;
    for (let z = area.minZ; z <= area.maxZ && validSpawns.length < 8; z += incrementZ) {
      for (let x = area.minX; x <= area.maxX && validSpawns.length < 8; x += incrementX) if (clearSpawn({ x, z })) validSpawns.push({ x, z });
    }
  }
  // Real Marina has many valid spawn points; explicit failure avoids spawning inside walls.
  if (!validSpawns.length) throw new Error('No clear arena spawn point is available.');
  const area = teamArea ?? environment?.freeForAll;
  const centre = environment?.hardpoint?.sites[0] ?? (area && hardpointArena(area.id)?.sites[0]);
  const centralSite: { x: number; z: number; y?: number; name: string } = centre ?? {
    x: validSpawns.reduce((sum, p) => sum + p.x, 0) / validSpawns.length,
    z: validSpawns.reduce((sum, p) => sum + p.z, 0) / validSpawns.length,
    name: 'Map centre',
  };
  function centralLanding() {
    // The first point is the authored crossing. Recheck nearby ground after scenery changes.
    for (const radius of [0, 2, 4, 6, 8]) {
      for (let i = 0; i < (radius ? 8 : 1); i++) {
        const x = centralSite.x + radius * Math.cos(i * Math.PI / 4), z = centralSite.z + radius * Math.sin(i * Math.PI / 4);
        const y = traversal?.supportHeight(x, z, (centralSite.y ?? patrolGround(x,z)) + .35, .4, 1.8) ?? patrolGround(x,z);
        if (clearSpawn({ x, z }) && (!traversal || traversal.canOccupy(x,y,z,.5,1.8)) && (!swimmer?.isWater(x,z) || y > .35)) return { x, y, z };
      }
    }
  }

  const sectorPatrols = environment?.patrolSectors?.length ? createSectorPatrols(environment.patrolSectors,navigationAnchors,p=> {
    const y=patrolGround(p.x,p.z);
    return clearSpawn(p) && (!traversal || traversal.canOccupy(p.x,y,p.z,.4,1.8) && Math.abs((traversal.supportHeight(p.x,p.z,y+.1,.4,1.8)??100)-y)<.1);
  },patrolGround) : undefined;
  const respawnChoices = new Map<string, { selected: string | null; automatic: boolean }>();
  let playerRespawnSeconds = ARENA_RESPAWN_SECONDS;
  /** What it is called on every screen, and whether as somebody out of the ordinary. */
  const nameActor = (entry: InternalActor) => {
    if (entry.callsign && entry.rank) entry.actor.name = `${botPrefix(entry.rank, entry.alias ? undefined : entry.talent, getArenaFaction(entry.actor.faction)?.side ?? 'opposition')} ${entry.alias ?? entry.callsign}`;
    if (entry.alias) delete entry.actor.talent; else if (entry.operator) entry.actor.operator = entry.operator.name; else if (entry.talent) entry.actor.talent = entry.talent.level;
  };
  const spawn = (entry: InternalActor, destination?: { x: number; z: number; y: number; yaw: number }) => {
    releaseSeat(entry.actor.id);
    const others = [...members.values()].filter(m => m !== entry && m.actor.alive && !m.reserve && !m.actor.transport);
    const positions = [...validSpawns].sort((a, b) => {
      const safety = (p: { x: number; z: number }) => Math.min(1000, ...others.map(m => Math.hypot(m.actor.x - p.x, m.actor.z - p.z)));
      return safety(b) - safety(a);
    });
    if (teamArea && entry.actor.team || environment?.freeForAll) {
      const enemies=others.filter(m=>hostile(entry.actor,m.actor));
      const candidates=(teamArea && entry.actor.team && entry.actor.deaths===0 && elapsed===0 ? teamArea.spawns[entry.actor.team] : validSpawns).filter(p=>clearSpawn(p) && (!environment?.hardpoint || environment.hardpoint.sites.every(site=>Math.hypot(p.x-site.x,p.z-site.z)>site.radius+HARDPOINT_RULES.spawnClearance)) && others.every(m=>Math.hypot(m.actor.x-p.x,m.actor.z-p.z)>2) && enemies.every(m=>Math.hypot(m.actor.x-p.x,m.actor.z-p.z)>12));
      // A full arena may have no place 12 m from everybody left. Whoever is only now arriving takes the roomiest there is, under
      // their shield, and does not begin the match dead. Coming back after a death still waits for the full distance.
      if (environment?.freeForAll && entry.actor.deaths === 0) for (const apart of [10, 8, 6]) {
        if (candidates.length) break;
        candidates.push(...validSpawns.filter(p => clearSpawn(p) && others.every(m => Math.hypot(m.actor.x - p.x, m.actor.z - p.z) > apart)));
      }
      const score=(p:{x:number;z:number})=> {
        const origin={...p,y:patrolGround(p.x,p.z)+1.75};
        const nearest=Math.min(120,...enemies.map(m=>Math.hypot(m.actor.x-p.x,m.actor.z-p.z)));
        const exposed=enemies.filter(m=>{const d=Math.hypot(m.actor.x-p.x,m.actor.y-origin.y,m.actor.z-p.z);return worldWallDistance(origin,{x:(m.actor.x-p.x)/d,y:(m.actor.y-origin.y)/d,z:(m.actor.z-p.z)/d},d)>=d-.5;}).length;
        return nearest-exposed*80;
      };
      // Stock take has a front and a back: each side comes in at its own end, so there is somebody to get past on the way in and on the way out.
      if (stockTake && entry.actor.team) {
        const own = stockTake.rooms[entry.actor.team], theirs = stockTake.rooms[entry.actor.team === 'alpha' ? 'bravo' : 'alpha'], ours = candidates.filter(p => Math.hypot(p.x - own.x, p.z - own.z) < Math.hypot(p.x - theirs.x, p.z - theirs.z));
        if (ours.length) candidates.splice(0, candidates.length, ...ours);
      }
      candidates.sort((a,b)=>score(b)-score(a));
      if (!candidates.length) { entry.actor.alive=false; entry.actor.health=0; entry.actor.respawnIn=.5; return; }
      destination={...candidates[0],y:patrolGround(candidates[0].x,candidates[0].z),yaw:Math.atan2(candidates[0].x-(bounds.minX+bounds.maxX)/2,candidates[0].z-(bounds.minZ+bounds.maxZ)/2)};
    }
    if(destination && environment?.hardpoint){
      const site=controlAt(elapsed,environment.hardpoint.sites).site;
      // Smith Street spawn lanes run north/south; face along the open lane, not into shop walls.
      destination.yaw=Math.abs(site.z-destination.z)>4 ? (site.z>destination.z?Math.PI:0) : Math.atan2(destination.x-site.x,0);
    }
    const preferred = entry.usePlayerSpawn && environment?.playerSpawn && clearSpawn(environment.playerSpawn, environment.playerSpawn.y) ? environment.playerSpawn : undefined;
    const post = facilities?.sites.find(s => s.kind === 'command' && facilityOperational(s, entry.actor.faction));
    const postPoints = post ? deploymentPoints(post) : [];
    const factionPoint = postPoints.find(p => clearSpawn(p) && others.every(m => Math.hypot(m.actor.x - p.x, m.actor.z - p.z) > (m.actor.faction === entry.actor.faction ? 1.5 : 16)));
    const p = destination ?? (facilities && !entry.actor.bot && entry.actor.deaths > 0 && factionPoint ? factionPoint : preferred ?? (facilities && entry.actor.bot && factionPoint ? factionPoint : positions[0]));
    if (entry.role) {
      // A fresh soldier off the transport: rank first, since it decides the kit.
      const strength = factionHeat && isSquad(entry.actor.faction) ? factionHeat.strength(entry.actor.faction, entry.home ?? null) : undefined;
      entry.rank = isEliteRole(entry.role.id) ? BOT_RANKS[2] : drawRank(strength, armamentRandom);
      // A match's bots are the same soldiers throughout: the rank a bot first drew is the rank it keeps.
      if (environment?.lobby && !isEliteRole(entry.role.id)) entry.rank = entry.matchRank ??= entry.talent ? BOT_RANKS[entry.talent.grade - 1] : entry.rank; entry.actor.rank = entry.rank.grade;
      // Armour follows rank and heat: a hot sector's troops come back with heavier plates.
      entry.armorMax = isEliteRole(entry.role.id) ? entry.role.armor : clamp(entry.role.armor * entry.rank.armor * (strength === undefined ? 1 : .75 + .5 * strength), 0, 150);
      nameActor(entry);
    }
    if (entry.spawnArmor) {
      entry.armorMax = entry.spawnArmor.armorMax; entry.absorption = entry.spawnArmor.absorption;
      wearInsert(entry, entry.spawnArmor.insert); entry.spawnArmor = undefined;
    }
    delete entry.actor.armorPickup;
    delete entry.actor.bailoutAt; delete entry.actor.overkill;
    Object.assign(entry.actor, { x: p.x, z: p.z }, { y: 1.75 + (destination?.y ?? (p === preferred ? preferred.y : undefined) ?? bounds.groundHeight?.(p.x,p.z) ?? 0), health: entry.healthMax, armor: entry.armorMax, alive: true, prone: false, respawnIn: 0,
      yaw: destination?.yaw ?? (Number.isFinite(preferred?.yaw) ? preferred!.yaw! : 0), pitch: Number.isFinite(preferred?.pitch) ? clamp(preferred!.pitch!, -1.5, 1.5) : 0 });
    if (entry.spawnWeapons) {
      entry.weapons = entry.spawnWeapons.weapons; entry.allowedWeapons = entry.spawnWeapons.allowed;
      entry.actor.weapon = entry.allowedWeapons[0]; entry.spawnWeapons = undefined;
    }
    delete entry.actor.centralAward;
    const forcesDraw = exercise ? FORCES_ARMAMENT[entry.role?.id ?? ''] : undefined;
    if (entry.role && issuedWeapon(entry.actor.faction) && !forcesDraw) {
      // Heavy gunners carry the issued FN MAG; other support troops use the Ultimax.
      entry.actor.weapon = forcesFamily(entry.role); delete entry.actor.variant;
      // Whoever fires in bursts needs the gun's own figures to fire them at its pace; a marksman's single rounds are the role's.
      entry.spec = (entry.role.burst?.[1] ?? 1) > 1 ? FPS_WEAPONS[entry.actor.weapon] : undefined;
      if (entry.spec) entry.weapons[entry.actor.weapon] = sanitizeWeapons([entry.spec])[0];
      entry.medkits = (entry.role.medkits ?? 1) + (entry.rank?.medkits ?? 0);
    } else if (entry.role) {
      const issued = chooseArmament(issuedWeapon(entry.actor.faction) && forcesDraw ? { armament: forcesDraw } : entry.operator ?? entry.role, armamentRandom, entry.rank?.kit); entry.actor.weapon = issued.family; entry.actor.variant = issued.id;
      // What they carry is what they fire: the variant's damage, falloff, cycle, magazine and reload.
      entry.spec = fittedVariantSpec(issued) ?? undefined;
      if (entry.spec) entry.weapons[issued.family] = sanitizeWeapons([{ ...entry.spec, equipment: { variant: issued.id } }])[0];
      entry.medkits = (entry.role.medkits ?? 1) + (entry.rank?.medkits ?? 0);
    }
    const respawnChoice = respawnChoices.get(entry.actor.id);
    if (respawnChoice) respawnChoice.selected = null;
    delete entry.actor.weaponPickup;
    // The rider will report a fresh, collision-checked parking spot at this spawn.
    delete entry.actor.horse;
    if (entry.nextWeapons && !entry.actor.bot) {
      entry.weapons = entry.nextWeapons.weapons; entry.allowedWeapons = entry.nextWeapons.allowed;
      entry.actor.weapon = entry.allowedWeapons[0]; entry.nextWeapons = undefined; entry.brought = entry.allowedWeapons;
    }
    expirePlayerRentals(entry);
    entry.ammo = entry.weapons.map(hostAmmo);
    delete entry.actor.secondWind;
    delete entry.actor.gesture; entry.posing = undefined; entry.gestureDue = entry.greeting = undefined;
    entry.burst = 0; entry.burstFired = 0; entry.heal = undefined; entry.lastHurt = -Infinity; entry.flinch = undefined; entry.pressed = undefined; entry.joltedAt = undefined; entry.stabbedAt = undefined; delete entry.actor.jolt; delete entry.actor.knife; delete entry.actor.stabs; delete entry.actor.healing; entry.shieldUntil = elapsed + (teamArea ? TDM_RULES.shieldSeconds : SPAWN_SHIELD_SECONDS);
    if (ladder) armLadder(entry);
    // A respawn starts hungry.
    entry.meals = undefined; delete entry.actor.food; delete entry.actor.conditions; delete entry.actor.markedBy;
    entry.grenadeSupplies ??= {}; entry.lastContact = undefined;
    if (entry.actor.bot && !ladder && (teamArea || environment?.freeForAll || entry.actor.faction === 'mercenaries') && ['assault', 'tank'].includes(entry.role?.id ?? '')) { entry.actor.grenade = entry.role?.id === 'tank' ? 'grenade-smoke' : 'grenade-frag'; entry.grenadeSupplies[entry.actor.grenade] = 1; } else delete entry.actor.grenade;
    entry.velocity = undefined; entry.speed = 0; entry.lastAt = undefined; entry.aimFocus = undefined; entry.turn = undefined;
    entry.spotting = undefined; entry.shotFlash = undefined;
    // Only in a match. Out in a district a squad has ground to take and a boat to catch, and goes the short way.
    entry.way = entry.actor.bot && (teamArea || environment?.freeForAll) ? routeRandom() : undefined;
    entry.parachute = undefined; delete entry.actor.parachuting; delete entry.actor.lift; entry.navigation = undefined; entry.assignment = undefined; entry.guardPatrol = undefined; entry.investigation = undefined; sectorPatrols?.release(entry.actor.id); entry.mission = undefined; delete entry.actor.objective; delete entry.actor.duty; delete entry.actor.patrolSector; entry.navalTransit = undefined; delete entry.actor.ground; entry.evacuating = undefined; entry.vehicleBoardAfter = undefined; entry.boatIslandUntil=undefined; entry.boatGuard=undefined; entry.velocityY = 0; entry.waiting = undefined; entry.ride = undefined; entry.reserve = false;
    delete entry.actor.swimming;entry.swimBudget=.08;entry.lastSwimInput=undefined;entry.swimmingUntil=undefined;
    entry.movementBudget = 2; entry.reaction = 1; entry.target = ''; entry.wasReloading = false; entry.threat = undefined; entry.tactics = undefined; entry.heard = undefined; entry.blocked = undefined; releaseCover(entry); entry.mantle = undefined; entry.noClimbUntil = undefined; entry.lowered = 0; entry.stance = undefined; entry.stanceNext = undefined; entry.motion = undefined; entry.footing = undefined; entry.noticed = undefined; entry.glance = undefined; entry.rest = undefined; entry.startleUntil = undefined; entry.grudge = undefined;
    entry.bait = undefined; entry.doorUntil = undefined; entry.hopAt = undefined; entry.calledAt = undefined; entry.spoils = undefined; if (entry.errand?.kind === 'loot') endErrand(entry); drawQuirk(entry);
    if (entry.character && entry.callsign === TOILET.name && entry.actor.deaths === 0 && elapsed < 1 && mannerRandom() < TOILET.chance) entry.toilet = TOILET.away[0] + mannerRandom() * (TOILET.away[1] - TOILET.away[0]);
    // Sore at somebody, it goes straight back to where they got it from.
    if (entry.tilt && entry.feud?.from && members.get(entry.feud.id)?.actor.alive) entry.lastContact = { ...entry.feud.from, time: elapsed };
  };
  /** What a hit is worth by where it lands and how far it flew: the last of each kind counts, as everywhere (`findTrait`). */
  function hitTraits(traits: ArenaWeapon['traits']): WeaponTrait[] {
    const falloff = findTrait(traits, 'falloff'), precision = findTrait(traits, 'precision'), piercing = findTrait(traits, 'penetration'), kept: WeaponTrait[] = [];
    if (falloff && [falloff.near, falloff.far, falloff.minScale].every(Number.isFinite)) { const near = clamp(falloff.near, 0, 400); kept.push({ kind: 'falloff', near, far: clamp(falloff.far, near, 600), minScale: clamp(falloff.minScale, 0, 1) }); }
    if (precision && Number.isFinite(precision.multiplier)) kept.push({ kind: 'precision', multiplier: clamp(precision.multiplier, 1, 3) });
    if (piercing && Number.isInteger(piercing.surfaces) && piercing.surfaces > 0 && Number.isFinite(piercing.decay)) kept.push({ kind: 'penetration', surfaces: Math.min(MAX_PASSES, piercing.surfaces), decay: clamp(piercing.decay, 0, 1) });
    return kept;
  }
  function sanitizeWeapons(weapons: readonly ArenaWeapon[]) {
    return (weapons.length ? weapons : FPS_WEAPONS).slice(0, FPS_WEAPONS.length).map((w: ArenaWeapon, index): ArenaWeapon => ({
      ...(Number.isFinite(w.rentalRemainingMs) && w.rentalRemainingMs! >= 0 ? { rentalRemainingMs: w.rentalRemainingMs } : {}),
      ...(itemById(w.equipment?.variant ?? '')?.category === 'weapon' ? { equipment: { variant: w.equipment!.variant, ...(itemById(w.equipment!.skin ?? '')?.category === 'skin' ? { skin: w.equipment!.skin } : {}) } } : {}),
      handling: itemById(w.equipment?.variant ?? '')?.handling,
      requiresMount: w.requiresMount === true, bolt: w.bolt === 'open' ? 'open' : 'closed',
      damage: Number.isFinite(w.damage) ? clamp(w.damage, 1, 250) : 36, traits: hitTraits(w.traits),
      interval: Number.isFinite(w.interval) ? clamp(w.interval, 0.06, 3) : 0.12,
      capacity: Number.isFinite(w.capacity) ? Math.floor(clamp(w.capacity, 1, 200)) : 30,
      reload: Number.isFinite(w.reload) ? clamp(w.reload, 0.4, 8) : 1.8,
      ballistics: w.ballistics && Number.isFinite(w.ballistics.velocity) && Number.isFinite(w.ballistics.drop)
        ? { velocity: clamp(w.ballistics.velocity, 100, 1500), drop: clamp(w.ballistics.drop, 0, 30) } : FPS_WEAPONS[index]?.ballistics ?? FPS_WEAPONS[0].ballistics,
      ...(sanitizeMuzzle(w.accessories?.muzzle) ? { accessories: { muzzle: sanitizeMuzzle(w.accessories?.muzzle) } } : {}),
    }));
  }
  const allowedIndexes = (weapons: readonly ArenaWeapon[], allowed?: readonly number[]) => {
    const indexes = [...new Set((allowed ?? weapons.map((_, index) => index)).filter(index => Number.isInteger(index) && index >= 0 && index < weapons.length))];
    return indexes.length ? indexes : [0];
  };
  function addPlayer(id: string, name: string, armor = 0, absorption = 0, weapons: readonly ArenaWeapon[] = FPS_WEAPONS, initialVitals?: Partial<ArenaVitals>, usePlayerSpawn = false, allowed?: readonly number[], insert?: Partial<InsertTraits>) {
    if (teamArea && !members.has(id) && [...members.values()].filter(m=>!m.actor.bot).length>=4) return;
    // The real thing is fought together: every player is on the one side.
    const team=teamArea ? story === 'not-a-drill' ? 'alpha' : ARENA_TEAMS.reduce((best,t)=>[...members.values()].filter(m=>!m.actor.bot&&m.actor.team===t).length < [...members.values()].filter(m=>!m.actor.bot&&m.actor.team===best).length?t:best) : undefined;
    // Replace a bot before spawning the human so its occupied point is available.
    if (team && !members.has(id)) {
      const bots=[...members.values()].filter(m=>m.actor.bot&&m.actor.team===team);
      // Humans take rifle slots first so both support roles survive joins and refills.
      // And never the match's star or dud while there is anyone else to stand down.
      const bot=bots.find(m=>m.role?.id==='assault'&&!m.talent) ?? bots.find(m=>!m.talent) ?? bots[0];
      if(bot) {streaks?.removePlayer(bot.actor.id);score?.removePlayer(bot.actor.id);grenadeSystem.removeCaller(bot.actor.id);members.delete(bot.actor.id);}
    }
    const entry = addMember(id, name, armor, absorption, weapons, usePlayerSpawn, allowed, insert, team); if (!entry) return;
    if(teamArea) fillTeams();
    if (initialVitals) setPlayerVitals(id, initialVitals); announce(`${entry.actor.name} joined`);
  }
  /** A new member, spawned, with nothing said in the feed. */
  function addMember(id: string, name: string, armor: number, absorption: number, weapons: readonly ArenaWeapon[], usePlayerSpawn: boolean, allowed?: readonly number[], insert?: Partial<InsertTraits>, team?: ArenaTeam) {
    if (!id || id.length > 100 || members.has(id) || members.size >= MAX_ARENA_ACTORS) return null;
    const safeWeapons = sanitizeWeapons(weapons), allowedWeapons = allowedIndexes(safeWeapons, allowed);
    const entry: InternalActor = {
      actor: { id, name: name.trim().slice(0, 24) || 'Player', bot: false, x: 0, y: 1.75, z: 0, yaw: 0, pitch: 0,
        health: 100, armor: 0, kills: 0, deaths: 0, alive: true, respawnIn: 0, weapon: allowedWeapons[0], prone: false, shots: 0, role: 'player', faction: team ? teamFaction(team, story) : PLAYER_FACTION, ...(team?{team}:{}), ...(exercise?{exercise}:{}), ...(environment?.freeForAll?{freeForAll:true as const}:{}), ...(ladder?{ladder:{...LADDER_START}}:{}) },
      healthMax: 100, armorMax: Number.isFinite(armor) ? clamp(armor, 0, 150) : 0, absorption: Number.isFinite(absorption) ? clamp(absorption, 0, 0.9) : 0,
      insert: insertTraits(insert), weapons: safeWeapons, allowedWeapons, ...(ladder ? { brought: allowedWeapons } : {}), ammo: [], playing: true, movementBudget: 2, wasReloading: false, usePlayerSpawn,
      reaction: 1, target: '', strafe: random() < 0.5 ? -1 : 1, patrol: validSpawns[0], patrolTime: 0,
      burst: 0, burstFired: 0, medkits: 0, lastHurt: -Infinity,
    };
    if(teamArea && team) Object.assign(entry.actor,teamArea.spawns[team][0]);
    wearInsert(entry, entry.insert); members.set(id, entry); spawn(entry); return entry;
  }
  function wearInsert(entry: InternalActor, insert: InsertTraits) {
    entry.insert = insert;
    if (!insert.secondWind) delete entry.actor.secondWind;
    if (insert.scent) entry.actor.scent = true; else delete entry.actor.scent;
  }
  /** Initial deployment only: the caller submits an approved id, never coordinates. */
  function setPlayerDeployment(id: string, pointId: string) {
    const entry = members.get(id), point = playerDeployments(id).find(p => p.id === pointId && p.available !== false);
    if (!entry || entry.actor.bot || !entry.actor.alive || entry.actor.deaths !== 0 || elapsed !== 0 || finished || seatOf(vehicles, id) || !point || !clearSpawn(point)) return false;
    if ([...members.values()].some(m => m !== entry && m.actor.alive && Math.hypot(m.actor.x - point.x, m.actor.z - point.z) < (m.actor.faction === entry.actor.faction ? 1.5 : 30))) return false;
    Object.assign(entry.actor, { x: point.x, y: (point.y ?? bounds.groundHeight?.(point.x,point.z) ?? 0)+1.75, z: point.z, yaw: point.yaw, pitch: point.pitch, prone: false });
    entry.lastAt = undefined; entry.velocity = undefined; entry.speed = 0; entry.navigation = undefined; entry.velocityY = 0;
    return true;
  }
  function setPlayerVitals(id: string, vitals: Partial<ArenaVitals>) {
    const entry = members.get(id); if (!entry || entry.actor.bot) return;
    if (entry.insert.secondWind && validSecondWind(vitals.secondWind)) entry.actor.secondWind = { ...vitals.secondWind };
    if (Number.isFinite(vitals.health)) {
      if (entry.actor.alive && vitals.health! <= 0) { streaks?.death(id); score?.death(id); dropMatchWeapon(entry); }
      if (vitals.health! < entry.actor.health) {
        entry.lastHurt = elapsed;
        if (entry.actor.secondWind && !vitals.secondWind) hitSecondWind(entry.actor, entry.healthMax, 0);
      }
      entry.actor.health = clamp(vitals.health!, 0, entry.healthMax);
      if (entry.insert.secondWind && validSecondWind(vitals.secondWind))
        entry.lastHurt = elapsed - (SECOND_WIND.delay - vitals.secondWind.delay);
      advanceSecondWind(entry.actor, entry.healthMax, 0);
      entry.actor.alive = entry.actor.health > 0; if (!entry.actor.alive) releaseSeat(id);
      entry.actor.respawnIn = entry.actor.alive ? 0 : playerRespawnSeconds;
    }
    if (Number.isFinite(vitals.armor)) entry.actor.armor = clamp(vitals.armor!, 0, entry.armorMax);
  }
  /** Register access once per utility carried in the loadout. */
  function setPlayerSupplies(id: string, held: unknown, rechargeItem?: string) {
    const entry = members.get(id); if (!entry || entry.actor.bot) return;
    const supplies = held && typeof held === 'object' ? heldSupplies(held as Record<string, number>) : {};
    const pickup = rechargeItem ? itemById(rechargeItem) : undefined;
    if (pickup && supplies[pickup.id] && entry.supplies?.[pickup.id] && entry.actor.utilityReadyAt?.[pickup.id] !== undefined) {
      const timers = { ...entry.actor.utilityReadyAt }, at = restoreUtility(pickup.id, timers[pickup.id], elapsed);
      if (at > elapsed) timers[pickup.id] = at; else delete timers[pickup.id];
      entry.actor.utilityReadyAt = timers;
    }
    entry.supplies = supplies; setPlayerGrenades(id, supplies);
  }
  /** Register a host/solo player's brought grenades without changing supply accounting. */
  function setPlayerGrenades(id: string, held: Record<string, number>) {
    const entry = members.get(id); if (!entry) return;
    entry.initialGrenades = Object.fromEntries(Object.entries(heldSupplies(held)).filter(([key]) => itemById(key)?.grenade));
    entry.grenadeSupplies = { ...entry.initialGrenades };
  }
  function throwGrenade(id: string, input: ThrowGrenade) {
    const entry = members.get(id);
    // On the ladder a kill has to be made with the gun in hand.
    if (ladder || !entry || merlion?.state.operator===id || entry.actor.swimming || finished || !entry.actor.alive || !entry.playing || seatOf(vehicles, id) || !validThrowGrenade(input) || distance(input.origin, entry.actor) > 1.5) return false;
    if (input.id === OICW_GRENADE || isPropBurst(input.id) || !entry.actor.bot && !utilityCharges(input.id, entry.actor.utilityReadyAt?.[input.id], elapsed)) return false;
    if (arenaConditionModifiers(entry.actor.conditions).frozen && input.cooked < itemById(input.id)!.grenade!.fuse) return false;
    if (elapsed - (entry.lastGrenadeAt ?? -Infinity) < .9 || (entry.grenadeSupplies?.[input.id] ?? 0) <= 0) return false;
    if (entry.actor.bot && input.id === 'grenade-red-smoke' && elapsed - (entry.lastMissionAt ?? -Infinity) < 60) return false;
    if (!grenadeSystem.throwGrenade(id, input)) return false;
    if (entry.actor.bot) entry.grenadeSupplies![input.id]--;
    else entry.actor.utilityReadyAt = { ...entry.actor.utilityReadyAt, [input.id]: spendUtility(input.id, entry.actor.utilityReadyAt?.[input.id], elapsed) };
    entry.lastGrenadeAt = elapsed; if(teamArea || environment?.freeForAll) entry.shieldUntil=0;
    if (entry.actor.bot) delete entry.actor.grenade;
    if (input.id === 'grenade-red-smoke') entry.lastMissionAt = elapsed;
    return true;
  }
  function merlionAction(id: string, action: MerlionAction) {
    const entry=members.get(id);
    if(!merlion||!entry||finished||!entry.actor.alive||(!entry.actor.bot&&!entry.playing)||action!=='leave'&&arenaConditionModifiers(entry.actor.conditions).frozen)return false;
    if(!merlion.action(entry.actor,action))return false;
    if(action==='supply'){
      entry.actor.health=Math.min(entry.healthMax,entry.actor.health+25);
      entry.actor.merlionSupply={serial:(entry.actor.merlionSupply?.serial??0)+1,family:entry.actor.weapon};
    }
    return true;
  }
  /** Apply the catalog effect and start the corresponding recharge on the host. */
  function useSupply(id: string, itemId: string) {
    const entry = members.get(id), item = typeof itemId === 'string' ? itemById(itemId) : undefined;
    if (!entry || merlion?.state.operator===id || entry.actor.swimming || entry.actor.bot || finished || !entry.actor.alive || item?.category !== 'consumable' || !item.effect) return false;
    if (entry.supplies && !((entry.supplies[item.id] ?? 0) > 0)) return false;
    if (!utilityCharges(item.id, entry.actor.utilityReadyAt?.[item.id], elapsed)) return false;
    entry.actor.utilityReadyAt = { ...entry.actor.utilityReadyAt, [item.id]: spendUtility(item.id, entry.actor.utilityReadyAt?.[item.id], elapsed) };
    if (item.effect.ammoRefill) refillAmmo(entry.ammo[entry.actor.weapon], entry.weapons[entry.actor.weapon]);
    const { health = 0, armor = 0 } = item.effect;
    if (health) {
      entry.actor.health = Math.min(entry.healthMax, entry.actor.health + health);
      advanceSecondWind(entry.actor, entry.healthMax, 0);
    }
    if (armor) entry.actor.armor = Math.min(entry.armorMax, entry.actor.armor + armor);
    if (item.foodEffects?.length) { applyFoodEffects(entry.meals ??= {}, item.foodEffects); publishMeals(entry); }
    return true;
  }
  /** What the snapshot shows of a player's meals: a fresh copy, so an older snapshot never changes under its reader. */
  function publishMeals(entry: InternalActor) {
    const meals = entry.meals && Object.entries(entry.meals);
    if (!meals?.length) { entry.meals = undefined; delete entry.actor.food; return; }
    entry.actor.food = Object.fromEntries(meals.map(([kind, effect]) => [kind, { ...effect! }]));
  }
  /** A player's meals over a step: healing while well fed lasts, and every timer running down. */
  function stepMeals(entry: InternalActor, dt: number) {
    if (!entry.meals) return;
    const fed = advanceFoodEffects(entry.meals, dt);
    if (fed.heal > 0) {
      entry.actor.health = Math.min(entry.healthMax, entry.actor.health + fed.heal);
      advanceSecondWind(entry.actor, entry.healthMax, 0);
    }
    publishMeals(entry);
  }
  /** Debug, solo only: the player's console removes a living bot, or the player themselves. Whether a bot counts as their kill is hurtActor's call, as for any hit; their own death is self-inflicted, as with their own grenade. */
  /** A console kill names its own overkill: the hit itself is "everything", whatever is in the way. */
  let consoleOverkill: number | undefined;
  function eliminateActor(id: string, target: string, overkill = 0) {
    const by = members.get(id), victim = members.get(target);
    if (!by || by.actor.bot || !victim?.actor.alive || !victim.actor.bot && victim !== by) return;
    consoleOverkill = Number.isFinite(overkill) ? Math.max(0, overkill) : 0;
    try { hurtActor(victim, 1e6, by, 'Console', undefined, false, true); } finally { consoleOverkill = undefined; }
  }
  function setPlayerHealthMultiplier(id: string, multiplier: 1 | 5 | 10, regeneration = false) {
    const entry = members.get(id); if (!entry || entry.actor.bot || ![1, 5, 10].includes(multiplier)) return;
    const fraction = entry.actor.health / entry.healthMax;
    entry.debugRegen = regeneration;
    entry.healthMax = 100 * multiplier;
    entry.actor.health = entry.healthMax * fraction;
    advanceSecondWind(entry.actor, entry.healthMax, 0);
  }
  function setPlayerLoadout(id: string, armor: number, absorption: number, weapons: readonly ArenaWeapon[], allowed?: readonly number[], insert?: Partial<InsertTraits>) {
    const entry = members.get(id); if (!entry || entry.actor.bot) return;
    if (insert) wearInsert(entry, insertTraits(insert));
    entry.armorMax = Number.isFinite(armor) ? clamp(armor, 0, 150) : entry.armorMax;
    entry.absorption = Number.isFinite(absorption) ? clamp(absorption, 0, 0.9) : entry.absorption;
    entry.actor.armor = Math.min(entry.actor.armor, entry.armorMax);
    const next = sanitizeWeapons(weapons);
    next.forEach((weapon, index) => {
      const previous = entry.weapons[index];
      const changed = !previous || Object.keys(weapon).some(key => weapon[key as keyof ArenaWeapon] !== previous[key as keyof ArenaWeapon]);
      if (changed || !entry.ammo[index]) entry.ammo[index] = hostAmmo(weapon);
    });
    entry.weapons = next; entry.ammo.length = next.length;
    entry.allowedWeapons = allowedIndexes(next, allowed ?? entry.allowedWeapons);
    if (!entry.allowedWeapons.includes(entry.actor.weapon)) entry.actor.weapon = entry.allowedWeapons[0]; entry.wasReloading = false;
    if (ladder) { entry.brought = entry.allowedWeapons; armLadder(entry); }
  }
  // Match entrants choose their kit after terrain loading, before their first input.
  const preparingPlayers = new Set<string>();
  function preparePlayer(id: string) {
    const entry = members.get(id);
    if (!entry || entry.actor.bot || environment?.endless) return;
    preparingPlayers.add(id); entry.playing = false; entry.shieldUntil = Infinity;
  }
  function setStartingWeapons(id: string, weapons: readonly ArenaWeapon[], allowed: readonly number[]) {
    const entry = members.get(id);
    if (!entry || !preparingPlayers.has(id) || !entry.actor.alive || finished) return false;
    setPlayerLoadout(id, entry.armorMax, entry.absorption, weapons, allowed);
    entry.actor.weapon = entry.allowedWeapons[0];
    entry.nextWeapons = { weapons: entry.weapons, allowed: [...entry.brought ?? entry.allowedWeapons] };
    return true;
  }
  function queuePlayerWeapons(id: string, weapons: readonly ArenaWeapon[], allowed: readonly number[]) {
    const entry = members.get(id); if (!entry || entry.actor.bot || finished) return false;
    const next = sanitizeWeapons(weapons);
    entry.nextWeapons = { weapons: next, allowed: allowedIndexes(next, allowed) };
    return true;
  }
  /** Admitted gear leases use the same authoritative active-play clock as weapons. */
  function setPlayerEquipmentRentals(id: string, rentals: Record<string, number> = {}, mobilityAid?: string) {
    const entry = members.get(id); if (!entry || entry.actor.bot) return;
    entry.horseEquipped = mobilityAid === WHITE_HORSE;
    if (!entry.horseEquipped) delete entry.actor.horse;
    entry.equipmentRentals = Object.fromEntries(Object.entries(rentals).filter(([, remaining]) => Number.isFinite(remaining) && remaining >= 0));
  }
  /** Expire server-side benefits even when a client retains an older loadout. */
  function expirePlayerRentals(entry: InternalActor) {
    if (entry.actor.bot) return;
    for (const [id, remaining] of Object.entries(entry.equipmentRentals ?? {})) {
      if (remaining > 0) continue;
      if (entry.supplies) delete entry.supplies[id];
      if (entry.grenadeSupplies) delete entry.grenadeSupplies[id];
      if (entry.initialGrenades) delete entry.initialGrenades[id];
      if (id === WHITE_HORSE) { entry.horseEquipped = false; delete entry.actor.horse; }
      if (id.startsWith('plate-')) {
        if (entry.spawnArmor) entry.spawnArmor = { armorMax: 0, absorption: 0, insert: insertTraits({}) };
        else { entry.armorMax = entry.absorption = entry.actor.armor = 0; wearInsert(entry, insertTraits({})); }
      }
      if (id === 'slot-extra' && !ladder) {
        entry.allowedWeapons = withWeaponModes([entry.allowedWeapons[0], 2]);
        if (entry.nextWeapons) entry.nextWeapons.allowed = withWeaponModes([entry.nextWeapons.allowed[0], 2]);
        if (!entry.allowedWeapons.includes(entry.actor.weapon)) entry.actor.weapon = entry.allowedWeapons[0];
      }
      delete entry.equipmentRentals![id];
    }
    entry.weapons.forEach((weapon, family) => {
      if (weapon.rentalRemainingMs === undefined || weapon.rentalRemainingMs > 0) return;
      entry.weapons[family] = sanitizeWeapons(FPS_WEAPONS)[family];
      entry.ammo[family] = hostAmmo(entry.weapons[family]);
      entry.wasReloading = false;
    });
  }
  function removePlayer(id: string) {
    const entry = members.get(id); if (!entry || entry.actor.bot) return;
    streaks?.removePlayer(id); score?.removePlayer(id); grenadeSystem.removeCaller(id); releaseSeat(id); members.delete(id); preparingPlayers.delete(id); respawnChoices.delete(id); announce(`${entry.actor.name} left`); if(teamArea) fillTeams();
  }
  function setInput(id: string, input: ArenaInput) {
    const entry = members.get(id); if (!entry || entry.actor.bot || finished || !input || !finitePoint(input)) return;
    if (![input.yaw, input.pitch].every(Number.isFinite)) return;
    entry.playing = input.playing === true;
    if (input.letGo === true) putDown(entry);
    if (entry.playing && preparingPlayers.delete(id)) entry.shieldUntil = elapsed + (teamArea ? TDM_RULES.shieldSeconds : SPAWN_SHIELD_SECONDS);
    const actor = entry.actor; if (!actor.alive) return;
    if (arenaConditionModifiers(actor.conditions).frozen) { controls.delete(id); return; }
    if ((input.knife === true || onBlade(entry)) && canKnife(entry)) { if (!actor.knife) stopReload(entry, actor.weapon); actor.knife = true; } else delete actor.knife;
    // Using a supply shows: the same pose a bot takes to dress a wound.
    if (Number.isFinite(input.supply)) actor.healing = clamp(input.supply!, 0, 1); else delete actor.healing;
    if(merlion?.state.operator===id){
      actor.yaw=input.yaw%(Math.PI*2);actor.pitch=clamp(input.pitch,MERLION.minPitch,MERLION.maxPitch);
      merlion.input(actor,input.waterFire===true,input.playing===true);return;
    }
    const mounted = seatOf(vehicles, id);
    if (entry.horseEquipped && !mounted && validArenaHorse(input.horse)) {
      const h = input.horse, previous = actor.horse;
      // Accept a newly deployed horse near the player. A parked horse stays at its accepted spot.
      if (Math.hypot(h.x - actor.x, h.z - actor.z) < 3.5 && Math.abs(h.y - actor.y) < 4 &&
          (!previous || previous.mounted || previous.mounted !== h.mounted && Math.hypot(previous.x - actor.x, previous.z - actor.z) < 3.6)) {
        actor.horse = { x: h.x, y: h.y, z: h.z, yaw: h.yaw, mounted: h.mounted, gallop: h.mounted && h.gallop };
      }
    } else if (actor.horse?.mounted) actor.horse = { ...actor.horse, mounted: false, gallop: false };
    if (!mounted || mounted.seat >= 2) {
      if (entry.allowedWeapons.includes(input.weapon) && Number.isInteger(input.weapon) && input.weapon >= 0 && input.weapon < entry.weapons.length && input.weapon !== actor.weapon) {
        stopReload(entry, actor.weapon); actor.weapon = input.weapon; entry.wasReloading = false;
      }
      if (input.reloading === true && !entry.wasReloading && !actor.knife) reloadPlayer(id, actor.weapon);
      // The player's own reload stopped: it was interrupted, or it ended a moment before this one.
      else if (input.reloading === false && entry.wasReloading) stopReload(entry, actor.weapon);
      entry.wasReloading = input.reloading === true;
    }
    if (mounted) {
      actor.yaw = input.yaw % (Math.PI * 2); actor.pitch = clamp(input.pitch, -1.5, 1.5); actor.prone = false;
      if (validVehicleControls(input.vehicleControls) && input.playing) controls.set(id, { input: input.vehicleControls, expires: elapsed + .35 }); else controls.delete(id);
      return;
    }
    if(swimmer && (swimmer.touchesWater(actor.x,actor.z)||swimmer.touchesWater(input.x,input.z)) && (actor.swimming || actor.y<2 && input.y<2)){
      const dt=Math.max(0,Math.min(.25,elapsed-(entry.lastSwimInput??elapsed-.05)));entry.lastSwimInput=elapsed;
      const dx=input.x-actor.x,dz=input.z-actor.z,d=Math.hypot(dx,dz),budget=entry.swimBudget??.08,scale=d>0?Math.min(1,budget/d):1;
      const next=swimmer.move({x:actor.x,y:0,z:actor.z,velocityY:0},dx*scale,dz*scale,dt,.35,1.8,vehicles.filter(v=>!v.despawned&&v.y<2).map(vehicleBounds),undefined,input.y>1.85||input.y<=SWIMMING.eyeHeight+.01);
      const moved=Math.hypot(next.x-actor.x,next.z-actor.z);entry.swimBudget=Math.max(0,budget-moved);
      if(moved>SWIMMING.stillSpeed*dt)entry.swimmingUntil=elapsed+SWIMMING.settleSeconds;
      Object.assign(actor,{x:next.x,z:next.z,y:next.y+(next.swimming?SWIMMING.eyeHeight:actor.swimming?1.75:clamp(input.y,PRONE_EYE_HEIGHT,1.75)),yaw:input.yaw%(Math.PI*2),pitch:clamp(input.pitch,-1.5,1.5),prone:!next.swimming && input.prone===true && input.y<=PRONE_EYE_HEIGHT+.02});
      if(next.swimming)actor.swimming=true;else delete actor.swimming;
      entry.swimAiming=next.swimming&&input.aiming===true;
      return;
    }
    const riding=traversalWorld?.lifts?.find(l=>l.id===actor.lift && insideLift(l,actor));
    delete actor.swimming;entry.lastSwimInput=undefined;
    const target = { x: clamp(input.x, bounds.minX + 0.5, bounds.maxX - 0.5), y: clamp(input.y, Math.min(0, groundUnder(bounds, input.x, input.z, input.y - 1.75)) + (input.prone === true ? PRONE_EYE_HEIGHT : 1), 90), z: clamp(input.z, bounds.minZ + 0.5, bounds.maxZ - 0.5) };
    if(riding){
      const car=liftSample(riding,elapsed);
      target.y=car.y+clamp(Number.isFinite(input.liftOffset)?input.liftOffset!:actor.y-car.y,.55,2.65);
      if(car.moving){target.x=clamp(target.x,riding.x-riding.width/2+.55,riding.x+riding.width/2-.55);target.z=clamp(target.z,riding.z-riding.depth/2+.55,riding.z+riding.depth/2-.55);}
    }
    const wasProne = actor.prone;
    const floor = riding?liftSample(riding,elapsed).y:floorAt(target);
    actor.prone = input.prone === true && target.y <= floor + PRONE_EYE_HEIGHT + .02;
    if (weaponBraced(entry.weapons[actor.weapon], actor.prone, target.y <= floor + PRONE_EYE_HEIGHT + .02)) { target.x = actor.x; target.z = actor.z; }
    // Eye-height changes are stance changes, not travel that consumes the movement budget.
    if (actor.prone || wasProne && target.y <= floor + 1.75) actor.y = target.y;
    const travel = distance(actor, target); const scale = travel > 0 ? Math.min(1, entry.movementBudget / travel) : 0;
    const y = actor.y + (target.y - actor.y) * scale;
    const bodyHeight = actor.horse?.mounted ? HORSE_HEIGHT : actor.prone ? .6 : target.y - floor < 1.4 ? 1.2 : 1.8;
    const radius = actor.horse?.mounted ? HORSE_RADIUS : .35;
    const feet = y - (actor.horse?.mounted ? RIDER_EYE : bodyHeight - .05);
    const solids = [...obstacles, ...vehicles.filter(v => !v.despawned && v.y < 2).map(vehicleBounds)].filter(o => (o.maxY ?? 200) > feet + 1e-5 && (o.minY??0)<y+.05);
    solids.push(...liveLiftBodies().filter(o=>(o.minY??0)<y+.05&&(o.maxY??0)>feet));
    if (traversalWorld) solids.push(...traversalWorld.traversalObstacles.filter(o => o.maxY > feet + 1e-5 && o.minY < y + .05));
    if (hasShutters && liveProps!.states.size) solids.push(...liveProps!.solids(actor, elapsed, radius).filter(o => (o.maxY ?? 0) > feet && (o.minY ?? 0) < y));
    // Other people are solid too. The player's own game stops them at arm's length; this only keeps them out of each other.
    const free = riding ? { dx: (target.x - actor.x) * scale, dz: (target.z - actor.z) * scale } : stepPastBodies(actor, (target.x - actor.x) * scale, (target.z - actor.z) * scale, solidPeople(entry), BODY.hostGap);
    const leaned = typeof input.against === 'string' ? members.get(input.against) : undefined;
    if (leaned && distance(leaned.actor, actor) < 1.2) pressAgainst(leaned, entry, input.yaw);
    let position = move(actor, free.dx, free.dz, radius, solids);
    if (traversal && !traversal.canOccupy(position.x, Math.max(groundUnder(bounds, position.x, position.z, feet), feet), position.z, radius, bodyHeight,liveLiftBodies())) position = { x: actor.x, z: actor.z };
    entry.movementBudget = Math.max(0, entry.movementBudget - Math.hypot(position.x - actor.x, y - actor.y, position.z - actor.z));
    Object.assign(actor, position, { y, yaw: input.yaw % (Math.PI * 2), pitch: clamp(input.pitch, -1.5, 1.5) });
  }
  const inTheWay = (m: InternalActor) => !m.reserve && !((m.shieldUntil ?? 0) > elapsed) && bodySolid(m.actor);
  type InTheWay = { x: number; y: number; z: number; id?: string; gap?: number; top?: number };
  /** Everybody and everything `entry` cannot walk through. No person is, to somebody who is not in the way themselves. */
  function solidPeople(entry: InternalActor) {
    const { x, z } = entry.actor, people: InTheWay[] = [...liveProps?.bodies(x, z) ?? [], ...rangeHost?.bodies(x, z) ?? []];
    if (!inTheWay(entry)) return people;
    for (const m of members.values()) if (m !== entry && Math.abs(m.actor.x - x) < 3 && Math.abs(m.actor.z - z) < 3 && inTheWay(m)) people.push(m.actor);
    return people;
  }
  /** `by` is walking into a bot of its own side. Kept up, the bot steps out of the way, to whichever side has the room. */
  function pressAgainst(entry: InternalActor, by: InternalActor, yaw: number) {
    const a = entry.actor;
    if (!a.bot || !a.alive || entry.anchor || hostile(a, by.actor) || entry.errand?.kind === 'block') return;
    if (!entry.pressed || entry.pressed.by !== by.actor.id && elapsed >= entry.pressed.until || elapsed - entry.pressed.at > .3 && elapsed >= entry.pressed.until) entry.pressed = { by: by.actor.id, time: 0, at: elapsed, until: 0, x: 0, z: 0 };
    const p = entry.pressed;
    if (elapsed < p.until || p.by !== by.actor.id) return;
    p.time += elapsed - p.at; p.at = elapsed;
    // In a doorway it had not noticed, or was only making sure: out of the way at once.
    const inDoor = elapsed < (entry.doorUntil ?? 0);
    if (inDoor) { entry.doorUntil = 0; chat(entry, 'manners', by, { pool: DOORWAY.says[entry.callsign ?? ''] ?? [], answer: true }); }
    else if (p.time < BODY.patience) return;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), left = (a.x - by.actor.x) * fz - (a.z - by.actor.z) * fx >= 0 ? 1 : -1;
    const people = solidPeople(entry), feet = { x: a.x, y: feetOf(a), z: a.z };
    let best = { room: 0, x: fx, z: fz };
    // To the side it is already on, to the other, or on ahead of whoever is coming.
    for (const [x, z] of [[fz * left, -fx * left], [-fz * left, fx * left], [fx, fz]]) {
      const step = stepPastBodies(a, x * .7, z * .7, people), to = traversal ? traversal.move({ ...feet, velocityY: 0 }, step.dx, step.dz, .05, .4, 1.8, shuttered(botMovementObstacles(), a)) : move(a, step.dx, step.dz, .4, groundObstacles);
      const room = 'y' in to && Math.abs((to as ArenaPoint).y - feet.y) > .6 ? 0 : Math.hypot(to.x - a.x, to.z - a.z);
      if (room > best.room + .15) best = { room, x, z };
    }
    if (best.room > 0) { p.until = elapsed + BODY.yield; p.x = best.x; p.z = best.z; }
    p.time = 0;
  }
  function reloadPlayer(id: string, weapon: number, capacity?: number) {
    const entry = members.get(id);
    if (!entry || (seatOf(vehicles, id)?.seat ?? 2) < 2 || !entry.actor.alive || finished || !Number.isInteger(weapon) || weapon !== entry.actor.weapon || !entry.weapons[weapon] || !entry.allowedWeapons.includes(weapon)) return;
    if (arenaConditionModifiers(entry.actor.conditions).frozen) return;
    if (capacity !== undefined) {
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 200) return;
      entry.ammo[weapon].reloadCapacity = capacity;
    }
    startReload(entry, weapon);
  }
  /** The host's ammunition rules are the player's, so a reload starts, resumes and commits the same way. */
  function startReload(entry: InternalActor, index: number) {
    if (entry.weapons[index] && entry.ammo[index]) beginReload(entry.ammo[index], index, entry.weapons);
  }
  function stopReload(entry: InternalActor, index: number) {
    const state = entry.ammo[index];
    if (!state || !entry.weapons[index] || !(state.reloadRemaining > 0)) return;
    // A guest's reload began, and so ends, a network trip before ours: just
    // short of the commit point, its gun is already ready over there.
    if (reloadProgress(state, index, entry.weapons) >= reloadCommit(state.reloadEmpty === true) - RELOAD_COMMIT_GRACE) advanceWeapon(state, index, state.reloadRemaining, entry.weapons);
    else interruptReload(state, index, entry.weapons);
  }
  function shoot(id: string, origin: ArenaPoint, direction: ArenaPoint, weapon: number, maxDistance = weaponRange(FPS_WEAPONS[weapon])): ArenaShot {
    const entry = members.get(id);
    if (entry?.actor.horse?.gallop) return { ...EMPTY_SHOT };
    if (entry?.actor.swimming && !swimmingCanFire(weapon,elapsed<(entry.swimmingUntil??0)?1:0)) return {...EMPTY_SHOT};
    if (!entry || entry.actor.transport && !rifleSeat(entry.actor.aircrew) || (seatOf(vehicles, id)?.seat ?? 2) < 2 || finished || !entry.actor.alive || !entry.playing || !finitePoint(origin) || !finitePoint(direction)) return { ...EMPTY_SHOT };
    if (entry.actor.knife || onBlade(entry) || elapsed - (entry.stabbedAt ?? -Infinity) < KNIFE.recover - KNIFE.early) return { ...EMPTY_SHOT };
    if (arenaConditionModifiers(entry.actor.conditions).frozen || entry.actor.bot&&(entry.actor.conditions?.['water-eyes']?.strength??0)>.8 || merlion?.state.operator===id) return { ...EMPTY_SHOT };
    if (!Number.isInteger(weapon) || weapon !== entry.actor.weapon || !entry.weapons[weapon] || !entry.allowedWeapons.includes(weapon)) return { ...EMPTY_SHOT };
    if (isLauncherMode(weapon) && !entry.allowedWeapons.includes(primaryWeaponFamily(weapon))) return { ...EMPTY_SHOT };
    const ammo = entry.ammo[weapon];
    if (distance(origin, entry.actor) > 1.5 || ammo.cooldown > 1e-7 || ammo.reloadRemaining > 0) return { ...EMPTY_SHOT };
    const length = Math.hypot(direction.x, direction.y, direction.z); if (length < 0.5 || length > 1.5) return { ...EMPTY_SHOT };
    let ray = { x: direction.x / length, y: direction.y / length, z: direction.z / length };
    if(entry.actor.swimming) ray=swimmingShotDirection(ray,random,entry.swimAiming===true);
    if (!roundReady(ammo, entry.weapons[weapon])) { startReload(entry, weapon); return { ...EMPTY_SHOT }; }
    const recoilDamage = unsupportedRecoilDamage(entry.weapons[weapon], entry.actor.prone === true, entry.actor.y <= floorAt(entry.actor) + 1.17, !entry.actor.prone && entry.actor.y <= floorAt(entry.actor) + 1.17);
    if (recoilDamage) {
      entry.lastHurt = elapsed;
      const damage = applyArmorDamage(entry.actor.health, entry.actor.armor, recoilDamage, entry.absorption);
      const eligibleLoss = damage.blocked > 0 ? entry.actor.health - damage.health : 0;
      entry.actor.health = damage.health; entry.actor.armor = damage.armor;
      if (entry.insert.secondWind) hitSecondWind(entry.actor, entry.healthMax, eligibleLoss);
      if (!entry.actor.health) {
        streaks?.death(entry.actor.id); score?.death(entry.actor.id);
        dropMatchWeapon(entry);
        if (entry.actor.horse) entry.actor.horse = { ...entry.actor.horse, mounted: false, gallop: false };
        entry.actor.alive = false; entry.actor.deaths++; entry.actor.respawnIn = playerRespawnSeconds;
        announce(`${entry.actor.name} was defeated by unsupported .50 recoil`, undefined, id, undefined, 'Unsupported .50 recoil');
      }
    }
    // A can draws the fighting far less than a bare muzzle, and every listener hears it quieter.
    const muzzle = entry.weapons[weapon].accessories?.muzzle;
    if (muzzle) entry.actor.muzzle = muzzle; else delete entry.actor.muzzle;
    entry.shotFlash = { at: elapsed, flare: muzzleSignature(muzzle).flare };
    ammo.cooldown = 0; fireWeapon(ammo, weapon, entry.weapons); entry.actor.shots++; warm(entry.actor, muzzleSignature(muzzle).heat); entry.shieldUntil = 0;
    if (!roundReady(ammo, entry.weapons[weapon])) startReload(entry, weapon);
    if (isLauncherMode(weapon)) {
      grenadeSystem.throwGrenade(id, { id: OICW_GRENADE, origin, direction: ray, under: false, cooked: 0 });
      return { ...EMPTY_SHOT };
    }
    return launch(entry, origin, ray, entry.weapons[weapon], Number.isFinite(maxDistance) ? Math.min(weaponRange(FPS_WEAPONS[weapon]), Math.max(0, maxDistance)) : 0, weapon);
  }
  /** On foot with both hands free: not swimming, riding, driving, frozen or carried. */
  const canKnife = (entry: InternalActor) => entry.actor.alive && !entry.reserve && !entry.actor.swimming && !entry.actor.horse?.mounted && !entry.actor.transport && !entry.actor.parachuting && !seatOf(vehicles, entry.actor.id) &&
    merlion?.state.operator !== entry.actor.id && !arenaConditionModifiers(entry.actor.conditions).frozen;
  /** Whoever a jab would find: the nearest in reach with nothing solid between, thin cover included. */
  function knifeTarget(entry: InternalActor, origin: ArenaPoint, ray: ArenaPoint) {
    let best: InternalActor | undefined, nearest = Infinity;
    for (const other of members.values()) {
      if (other === entry || !other.actor.alive || other.reserve || other.actor.transport || other.actor.parachuting || seatOf(vehicles, other.actor.id)) continue;
      const far = knifeReach(origin, ray, other.actor); if (far >= nearest) continue;
      const to = knifePoint(origin, other.actor), way = { x: (to.x - origin.x) / (far || 1), y: (to.y - origin.y) / (far || 1), z: (to.z - origin.z) / (far || 1) };
      if (far > .3 && worldWallDistance(origin, way, far) < far - .05) continue;
      best = other; nearest = far;
    }
    return best;
  }
  /** Puts the gun of its step in somebody's hands, full, in place of whatever they had. */
  function armLadder(entry: InternalActor) {
    const { actor } = entry, step = ladderStep(actor.ladder);
    stopReload(entry, actor.weapon); entry.wasReloading = false; entry.burst = 0;
    if (actor.bot) {
      // The same gun for a step all match, however often it comes back to it.
      const item = (entry.ladderGuns ??= {})[step.id] ??= chooseArmament({ armament: LADDER_BOT_GUNS[step.id] }, armamentRandom, entry.rank?.kit);
      entry.spec = fittedVariantSpec(item)!; actor.weapon = item.family; actor.variant = item.id; entry.allowedWeapons = [item.family];
      entry.weapons[item.family] = sanitizeWeapons([{ ...entry.spec, equipment: { variant: item.id } }])[0];
      entry.reaction = Math.max(entry.reaction, .5);
    } else {
      const family = ladderFamily(step, entry.brought ?? []);
      actor.weapon = family; entry.allowedWeapons = [family];
      const variants = DEFAULT_VARIANTS.map((id, i) => entry.weapons[i]?.equipment?.variant ?? id);
      actor.weaponPickup = { serial: ++pickupSerial, catalogId: variants[family], carried: [family], variants, ladder: true };
    }
    entry.ammo[actor.weapon] = hostAmmo(entry.weapons[actor.weapon]);
    if (step.knife && canKnife(entry)) actor.knife = true; else delete actor.knife;
  }
  /** A kill on the ladder: the killer up, and whoever was knifed down one. True for the kill that wins it. */
  function climb(attacker: InternalActor, victim: InternalActor, knifed: boolean) {
    const { place, climbed, won } = ladderKill(attacker.actor.ladder!, knifed);
    attacker.actor.ladder = place;
    if (knifed) {
      const from = victim.actor.ladder!; victim.actor.ladder = ladderKnifed(from);
      if (from.step) announce(`${victim.actor.name} knocked back to ${ladderGun(ladderStep(victim.actor.ladder))}`);
    }
    // Somebody who died as their last round landed is given the next gun when they are back.
    if (climbed && attacker.actor.alive) armLadder(attacker);
    if (climbed && ladderStep(place).knife) announce(`${attacker.actor.name} is on the knife`);
    return won;
  }
  /** A bot with nothing but a knife: straight at whoever it can see. With nobody in sight it looks for them like any other. */
  function stepBlade(entry: InternalActor, enemy: InternalActor | undefined): ErrandStep | undefined {
    const { actor } = entry;
    if (!canKnife(entry)) { delete actor.knife; return undefined; }
    actor.knife = true;
    if (!enemy) return undefined;
    const dx = enemy.actor.x - actor.x, dz = enemy.actor.z - actor.z, flat = Math.hypot(dx, dz) || 1, ray = { x: dx / flat, y: 0, z: dz / flat };
    if (knifeReach(actor, ray, enemy.actor) <= KNIFE.reach * .9 && elapsed - (entry.stabbedAt ?? -Infinity) >= KNIFE.interval) stab(actor.id, actor, ray);
    return { to: { x: enemy.actor.x, y: enemy.actor.y, z: enemy.actor.z }, pace: BOT_PACE.sprint, face: chestOf(enemy.actor) };
  }
  /** One jab of the knife. A teammate only jumps; anybody else loses half their health, or all of it from behind. */
  /** The range dummy a jab would find, if one is nearer than `victim` with nothing solid between. */
  function knifeDummy(origin: ArenaPoint, ray: ArenaPoint, victim: InternalActor | undefined) {
    const found = rangeHost?.meet(victim ? knifeReach(origin, ray, victim.actor) : Infinity, eye => knifeReach(origin, ray, eye)); if (!found) return undefined;
    const eye = rangeHost!.eye(found.i), to = knifePoint(origin, eye), far = found.distance, way = { x: (to.x - origin.x) / (far || 1), y: (to.y - origin.y) / (far || 1), z: (to.z - origin.z) / (far || 1) };
    return far > .3 && worldWallDistance(origin, way, far) < far - .05 ? undefined : { i: found.i, back: fromBehind(origin, eye) };
  }
  function stab(id: string, origin: ArenaPoint, direction: ArenaPoint): ArenaShot {
    const entry = members.get(id);
    if (!entry || finished || !entry.playing || !canKnife(entry) || !finitePoint(origin) || !finitePoint(direction) || distance(origin, entry.actor) > 1.5) return { ...EMPTY_SHOT };
    const length = Math.hypot(direction.x, direction.y, direction.z); if (length < .5 || length > 1.5) return { ...EMPTY_SHOT };
    if (elapsed - (entry.stabbedAt ?? -Infinity) < KNIFE.interval - KNIFE.early) return { ...EMPTY_SHOT };
    const ray = { x: direction.x / length, y: direction.y / length, z: direction.z / length }, victim = knifeTarget(entry, origin, ray), dummy = knifeDummy(origin, ray, victim);
    const back = dummy ? dummy.back : !!victim && fromBehind(origin, victim.actor);
    entry.stabbedAt = elapsed; entry.shieldUntil = 0; stopReload(entry, entry.actor.weapon);
    entry.actor.stabs = { count: (entry.actor.stabs?.count ?? 0) + 1, ...(back ? { back: true as const } : {}) };
    if (dummy) return { ...EMPTY_SHOT, ...rangeHost!.stab(dummy.i, back ? 1 : KNIFE.front, elapsed) };
    if (!victim) return { ...EMPTY_SHOT };
    if (!hostile(entry.actor, victim.actor) && !(!entry.actor.bot && isProxyFaction(victim.actor.faction))) { joltTeammate(victim, victim.healthMax * KNIFE.front, entry.actor, entry); return { ...EMPTY_SHOT }; }
    if (elapsed < (victim.shieldUntil ?? 0)) return { hitId: victim.actor.id, killed: false, damage: 0 };
    underFire(victim, entry, entry.actor);
    // Never more than they have left, or the leftover would throw the body as a rocket does. A numbing meal is allowed for.
    const left = victim.actor.health / (victim.meals ? arenaFoodModifiers(victim.meals).damageTaken : 1) + 1e-6;
    const hit = hurtActor(victim, back ? left : Math.min(left, victim.healthMax * KNIFE.front), entry, 'Knife', undefined, false, true);
    if (!hit.killed && victim.actor.bot && hit.damage > 0) victim.flinch = addBotFlinch(victim.flinch, KNIFE.flinch * (victim.talent?.nerve ?? 1), elapsed);
    return { ...hit, damage: Math.min(200, hit.damage) };
  }
  /** A bot's knife: with its gun empty or being loaded and somebody in arm's reach, or with their back turned to it. */
  function botStabs(entry: InternalActor, enemy: InternalActor) {
    const { actor } = entry, ammo = entry.ammo[actor.weapon], ray = { x: enemy.actor.x - actor.x, y: 0, z: enemy.actor.z - actor.z }, flat = Math.hypot(ray.x, ray.z) || 1;
    if (!canKnife(entry) || knifeReach(actor, ray, enemy.actor) > KNIFE.reach * .9) return false;
    if (!fromBehind(actor, enemy.actor) && ammo.reloadRemaining <= 0 && roundReady(ammo, entry.weapons[actor.weapon])) return false;
    if (elapsed - (entry.stabbedAt ?? -Infinity) >= KNIFE.interval) stab(actor.id, actor, { x: ray.x / flat, y: 0, z: ray.z / flat });
    return true;
  }
  /** Whether it goes for somebody nearly dead with the knife instead of finishing them from here (bot-moods). */
  function considerKnife(entry: InternalActor, enemy: InternalActor, far: number) {
    const way = BOT_ERRANDS.knife[entry.callsign ?? ''], life = `${enemy.actor.id}:${enemy.actor.deaths}`;
    if (!way || entry.errandFor === life || enemy.actor.health > enemy.healthMax * BOT_ERRANDS.weak || far > way.within || far < KNIFE.reach || !canKnife(entry) || enemy.actor.vehicle || enemy.actor.transport
      || elapsed < (enemy.shieldUntil ?? 0) || Math.abs(enemy.actor.y - entry.actor.y) > 1.5 || way.behind && !fromBehind(entry.actor, enemy.actor)) return;
    entry.errandFor = life;
    if (mannerRandom() < way.chance) setOff(entry, enemy, 'knife');
  }
  /** Goes for the gun of the player it has just killed, if it is still lying there, once nobody is shooting. */
  function considerSpoils(entry: InternalActor) {
    const spoils = entry.spoils!, drop = elapsed < spoils.until ? weaponDrops.find(d => d.expires > elapsed && Math.hypot(d.x - spoils.x, d.z - spoils.z) < 1.5) : undefined;
    if (!drop) { entry.spoils = undefined; return; }
    if (elapsed - entry.lastHurt < 1.5 || wantsOut(entry)) return;
    entry.errand = { kind: 'loot', at: { x: drop.x, y: drop.y, z: drop.z }, id: drop.id, life: 0, since: elapsed, until: spoils.until, done: 0, next: 0 };
    entry.navigation = undefined; entry.burst = 0;
  }
  const wantsOut = (entry: InternalActor) => !canKnife(entry) || !!entry.order || !!dangerExit(entry.actor);
  interface ErrandStep { to: ArenaPoint; pace: number; low?: boolean; face?: ArenaPoint }
  /** One step of what it has set off to do: where to, how fast, and whether it is down on one knee. */
  function stepErrand(entry: InternalActor, engaged: boolean, dt: number): ErrandStep | undefined {
    const errand = entry.errand!, { actor } = entry, whom = members.get(errand.id), here = { x: actor.x, y: actor.y, z: actor.z };
    if (errand.kind === 'loot') {
      const drop = weaponDrops.find(d => d.id === errand.id);
      // Somebody turned up, or got there first. It still has it in mind until `spoils` runs out.
      if (!drop || drop.expires <= elapsed || engaged || elapsed > errand.until || wantsOut(entry)) { endErrand(entry); return undefined; }
      if (Math.hypot(drop.x - actor.x, drop.z - actor.z) > BOT_ERRANDS.arrive) return { to: errand.at, pace: BOT_PACE.sprint };
      weaponDrops.splice(weaponDrops.indexOf(drop), 1); equipMatchWeapon(entry, drop); entry.spoils = undefined; endErrand(entry);
      const says = entry.operator?.takes?.says ?? []; if (says.length) say(actor.id, says[Math.floor(mannerRandom() * says.length)], 'kill');
      return undefined;
    }
    const after = errand.kind === 'knife', way = after ? BOT_ERRANDS.knife[entry.callsign ?? ''] : undefined;
    const over = elapsed > errand.until || !canKnife(entry) || !!entry.order || !!dangerExit(actor)
      || after && (!whom || !whom.actor.alive || whom.actor.deaths !== errand.life || distance(actor, whom.actor) > (way?.within ?? 0) * 1.6
        // One that meant not to be seen stops when they turn round, and picks the gun up again.
        || !!way?.behind && distance(actor, whom.actor) > KNIFE.reach && !fromBehind(actor, whom.actor));
    if (over) { endErrand(entry); return undefined; }
    if (errand.kind === 'block' || errand.kind === 'nudge') {
      // Not while anything is going on, for either of them.
      if (!whom || engaged || ducking(entry) || !atEase(entry) && errand.kind === 'block' || !atEase(whom) || distance(actor, whom.actor) > (errand.kind === 'block' ? BLOCKING.follow : NUDGE.within[1] + 5)) { endErrand(entry); return undefined; }
      const chest = chestOf(whom.actor);
      if (errand.kind === 'nudge') {
        const far = distance(actor, chest), ray = { x: (chest.x - actor.x) / far, y: (chest.y - actor.y) / far, z: (chest.z - actor.z) / far }, state = entry.ammo[actor.weapon];
        if (elapsed - errand.since > .4 && state && state.reloadRemaining <= 0 && state.cooldown <= 1e-7 && botAligned(actor, { yaw: Math.atan2(-ray.x, -ray.z), pitch: Math.asin(ray.y) }) && clearTo(actor, chest)) {
          shoot(actor.id, actor, ray, actor.weapon);
          chat(entry, 'manners', whom, { pool: errand.answer ? NUDGE.back : NUDGE.who[entry.callsign ?? '']?.says ?? [], answer: true }); endErrand(entry); return undefined;
        }
        return { to: here, pace: 1, face: chest };
      }
      const spot = { x: whom.actor.x - Math.sin(whom.actor.yaw) * BLOCKING.front, y: whom.actor.y, z: whom.actor.z - Math.cos(whom.actor.yaw) * BLOCKING.front }, off = Math.hypot(spot.x - actor.x, spot.z - actor.z);
      if (off < 1 && !errand.next) { errand.next = 1; chat(entry, 'manners', whom, { pool: BLOCKING.who[entry.callsign ?? '']?.says ?? [], answer: true }); }
      if (errand.next && (errand.done += dt) >= BLOCKING.stands) { endErrand(entry); return undefined; }
      return { to: off < .3 ? here : spot, pace: off > 2 ? BOT_PACE.sprint : 1.2, face: distance(actor, whom.actor) < 4 ? whom.actor : undefined };
    }
    if (errand.kind !== 'dance') { if (!actor.knife) stopReload(entry, actor.weapon); actor.knife = true; }
    const to = after ? whom!.actor : errand.at, dx = to.x - actor.x, dz = to.z - actor.z, flat = Math.hypot(dx, dz) || 1;
    if (after) {
      const ray = { x: dx / flat, y: 0, z: dz / flat };
      if (knifeReach(actor, ray, whom!.actor) <= KNIFE.reach * .9 && elapsed - (entry.stabbedAt ?? -Infinity) >= KNIFE.interval) stab(actor.id, actor, ray);
      return { to: { x: to.x, y: to.y, z: to.z }, pace: way?.behind ? BOT_PACE.walk : BOT_PACE.sprint };
    }
    if (flat > BOT_ERRANDS.arrive) return { to: errand.at, pace: BOT_PACE.sprint };
    // There. The body is on the floor at its feet.
    if (elapsed >= errand.next) {
      if (errand.done >= (errand.kind === 'dance' ? BOT_ERRANDS.dance.bobs : BOT_ERRANDS.stabBody.jabs)) {
        // That is what he came for: he has nothing against them any more.
        if (errand.kind === 'stab-body') { entry.sore?.delete(errand.id); showSore(entry); retemper(entry); }
        endErrand(entry); return undefined;
      }
      errand.done++;
      if (errand.kind === 'dance') errand.next = elapsed + BOT_ERRANDS.dance.every;
      else { errand.next = elapsed + KNIFE.interval; stab(actor.id, actor, { x: dx / flat * .6, y: -.8, z: dz / flat * .6 }); }
    }
    return { to: here, pace: 1, low: errand.kind === 'dance' && errand.done % 2 === 1 };
  }
  const flying: ArenaRound[] = [];
  /** Hits players' rounds have landed since the host last asked, by shooter. */
  const landed = new Map<string, ArenaShot[]>();
  let roundSerial = 0, impactSerial = 0;
  const impacts: ConfirmedImpact[] = [];
  /** The catalog's own gun behind one of somebody's families. */
  const gunOf = (entry: InternalActor, family: number) => (entry.actor.bot ? entry.actor.variant : entry.weapons[family]?.equipment?.variant) ?? DEFAULT_VARIANTS[family];
  /** Sends a carried gun's round on its way; an instant gun still resolves at once. */
  function launch(entry: InternalActor, origin: ArenaPoint, ray: ArenaPoint, weapon: ArenaWeapon, range: number, family: number): ArenaShot {
    const ballistics = entry.spec?.ballistics ?? weapon.ballistics;
    const calibre = entry.spec?.caliberMm ?? FPS_WEAPONS[family]?.caliberMm ?? 5.56;
    const ignoreHull = seatOf(vehicles, entry.actor.id)?.vehicle.kind;
    // A fired-up player (food-effects) lands every round harder.
    const damage = weapon.damage * (entry.meals ? arenaFoodModifiers(entry.meals).damage : 1);
    // Heads, limbs and distance count alike for players and bots.
    const worth: ShotWorth = { damage, traits: entry.spec?.traits ?? weapon.traits, gun: gunOf(entry, family) };
    if (!ballistics || isInstant(ballistics)) return resolveShot(entry, origin, ray, damage, range, ignoreHull, worth, undefined, calibre, false);
    const piercing = findTrait(worth.traits, 'penetration');
    send({ shooter: entry, origin, direction: ray, ballistics, damage, spec: worth, calibre, power: weapon.damage, ignoreHull,
      ...(piercing ? { pierce: { passes: piercing.surfaces, left: piercing.surfaces, decay: piercing.decay, met: new Set<string>(), clear: 0 } } : {}) }, range);
    return { ...EMPTY_SHOT };
  }
  /** Queues a round; cover is tested along each actual flight segment. */
  function send(round: Pick<ArenaRound, 'origin' | 'direction' | 'ballistics' | 'damage' | 'spec' | 'shooter' | 'cause' | 'vehicle' | 'ignoreHull' | 'calibre' | 'power' | 'pierce'>, range: number) {
    const limit = range;
    if (flying.length >= MAX_ARENA_ROUNDS) flying.shift();
    flying.push({ ...round, id: ++roundSerial, origin: { ...round.origin }, position: { ...round.origin }, limit, time: 0, travelled: 0 });
  }
  /** How far on an armour-piercing round comes out of what it has just struck, a share weaker, or null when it stops there. */
  function passThrough(round: ArenaRound, shot: ReturnType<typeof resolveShot> | ReturnType<typeof strayShot>, from: ArenaPoint, ray: ArenaPoint): number | null {
    const pierce = round.pierce; if (!pierce || pierce.left <= 0 || !('at' in shot) || shot.at === undefined) return null;
    let depth: number | null = 0;
    if (shot.body) pierce.met.add(shot.body);
    else depth = cover?.through?.({ x: from.x + ray.x * shot.at, y: from.y + ray.y * shot.at, z: from.z + ray.z * shot.at }, ray) ?? null;
    if (depth === null) return null;
    pierce.left--; round.damage *= pierce.decay; if (round.spec) round.spec = { ...round.spec, damage: round.spec.damage * pierce.decay };
    return shot.at + depth + (shot.body ? 0 : .01);
  }
  /** Moves every round along its arc and lets each strike the first thing in this tick's stretch of it. */
  function stepRounds(dt: number) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const round = flying[i];
      // A shooter who left the match takes their rounds with them.
      if (round.shooter && members.get(round.shooter.actor.id) !== round.shooter) { flying.splice(i, 1); continue; }
      const to = ballisticPoint(round.origin, round.direction, round.ballistics, round.time + dt);
      const step = { x: to.x - round.position.x, y: to.y - round.position.y, z: to.z - round.position.z }, length = Math.hypot(step.x, step.y, step.z);
      const stretch = Math.min(length, round.limit - round.travelled), ray = { x: step.x / length, y: step.y / length, z: step.z / length };
      // An armour-piercing round starts again from the far side of whatever it goes through; any other goes round once.
      let gone = false, along = round.pierce ? Math.max(0, round.pierce.clear - round.travelled) : 0;
      while (stretch - along > 1e-6) {
        const from = along ? { x: round.position.x + ray.x * along, y: round.position.y + ray.y * along, z: round.position.z + ray.z * along } : round.position, flown = round.travelled + along;
        let reach = stretch - along;
        // A prop in the way takes the round, unless somebody or something nearer does.
        const prop = liveProps?.meet(from, ray, reach, elapsed); if (prop) reach = prop.distance;
        const shot = round.shooter ? resolveShot(round.shooter, from, ray, round.damage, reach, round.vehicle ?? round.ignoreHull, round.spec, flown, round.calibre, !!round.vehicle, round.origin, round.pierce?.met)
          : strayShot(from, ray, reach, round.damage, round.cause ?? 'Gunfire', round.calibre);
        if (shot.stopped) {
          if (shot.hitId && round.shooter && !round.shooter.actor.bot) { const list = landed.get(round.shooter.actor.id) ?? []; list.push({ hitId: shot.hitId, killed: shot.killed, damage: shot.damage, ...(shot.headshot ? { headshot: true } : {}) }); landed.set(round.shooter.actor.id, list); }
          const depth = passThrough(round, shot, from, ray); if (depth === null) { gone = true; break; }
          along += depth; round.pierce!.clear = round.travelled + along; continue;
        }
        if (prop) { gone = true; liveProps!.hit(prop.i, { x: from.x + ray.x * reach, y: from.y + ray.y * reach, z: from.z + ray.z * reach }, ray, round.shooter?.actor.id ?? '', elapsed); }
        break;
      }
      if (gone) { flying.splice(i, 1); continue; }
      round.time += dt; round.position = to; round.travelled += length;
      if (round.travelled >= round.limit) flying.splice(i, 1);
    }
  }
  /** Rounds still in the air, all of them or one shooter's. */
  const inFlight = (id?: string) => id === undefined ? flying.length : flying.filter(round => round.shooter?.actor.id === id).length;
  const roundViews = (): ArenaRoundView[] => flying.map(r => ({ id: r.id, origin: { ...r.origin }, direction: { ...r.direction }, velocity: r.ballistics.velocity, drop: r.ballistics.drop,
    limit: r.limit, time: r.time, calibre: r.calibre, power: r.power, ...(r.shooter ? { shooter: r.shooter.actor.id } : {}), ...(r.vehicle || r.ignoreHull ? { vehicle: r.vehicle ?? r.ignoreHull } : {}), ...(r.pierce ? { passes: r.pierce.passes } : {}) }));
  /** The hits a player's rounds have landed since last asked, oldest first. */
  function takeHits(id: string) { const list = landed.get(id) ?? []; landed.delete(id); return list; }
  /**
   * `cause` names what did it when no actor did, as in "Artillery killed …";
   * it credits nobody. `piercing` damage (gas) goes round armour, not through it.
   * A round's `calibre` is held to the victim's insert rating (armor-inserts).
   */
  /** The gun round being resolved, so a kill it makes can be scored as a headshot or a longshot. */
  let shotInFlight: { headshot: boolean; range: number; gun?: string } | undefined;
  function hurtActor(victim: InternalActor, damage: number, attacker?: InternalActor, cause?: string, from?: ArenaPoint, blasted = false, piercing = false, calibre?: number, shred = 0, fromStreak = false) {
    if (fromStreak && (finished || !victim.actor.alive || elapsed < (victim.shieldUntil ?? 0) || attacker && (attacker === victim || !streaks?.enemy(attacker.actor, victim.actor)))) return {hitId:victim.actor.id,killed:false,damage:0};
    if (preparingPlayers.has(victim.actor.id)) return { hitId: victim.actor.id, killed: false, damage: 0 };
    if ((teamArea || environment?.freeForAll) && (finished || !victim.actor.alive || attacker && attacker!==victim && !hostile(attacker.actor,victim.actor) || attacker!==victim && elapsed<(victim.shieldUntil??0))) return {hitId:victim.actor.id,killed:false,damage:0};
    if (attacker && damage > 0 && isProxyFaction(victim.actor.faction) && !isProxyFaction(attacker.actor.faction)) {
      proxies?.provoke(victim.actor.faction as ProxyId, proxyParticipant(attacker)); syncProxyTargets();
    }
    const source = from ?? attacker?.actor;
    if (source && attacker !== victim) victim.actor.hurtFrom = { x: source.x, z: source.z, serial: ++hurtSerial, ...(blasted ? { blast: true } : {}), ...(victim.actor.bot ? {} : { ...(attacker ? { by: attacker.actor.id } : {}), ...(cause ? { cause } : {}) }) };
    victim.lastHurt = elapsed; if (victim.character) humbled(victim, 'hurt'); if (attacker?.actor.team) attacker.lastHit = { id: victim.actor.id, life: victim.actor.deaths + 1, at: elapsed };
    if (attacker && attacker !== victim) victim.grudge = { id: attacker.actor.id, until: elapsed + GRUDGE_SECONDS };
    // A numbing meal takes the edge off what lands (food-effects).
    if (victim.meals) damage *= arenaFoodModifiers(victim.meals).damageTaken;
    // Only an insert that can turn a round draws for it, so every other fight keeps its random sequence.
    const vitalsBefore = victim.actor.health + victim.actor.armor;
    const struck = piercing ? { health: Math.max(0, victim.actor.health - damage), armor: victim.actor.armor, blocked: 0, deflected: false }
      : applyArmorDamage(victim.actor.health, victim.actor.armor, damage * (1 - shred), victim.absorption, { insert: victim.insert, caliberMm: calibre, roll: victim.insert.deflect > 0 && calibre !== undefined ? random() : undefined });
    const blocked = struck.deflected ? damage : struck.blocked;
    const previousHealth = victim.actor.health;
    victim.actor.armor = struck.armor; victim.actor.health = Math.max(0, struck.health - damage * shred);
    // Ah Ma steps in once per tingkat: a lethal hit leaves her figure instead.
    if (victim.actor.alive && victim.meals) {
      const ahMa = survivesWithAhMa(victim.meals, victim.actor.health);
      if (ahMa.saved) { victim.actor.health = Math.min(victim.healthMax, ahMa.health); victim.actor.ahMaSaves = (victim.actor.ahMaSaves ?? 0) + 1; publishMeals(victim); }
    }
    if (victim.insert.secondWind) hitSecondWind(victim.actor, victim.healthMax,
      struck.blocked > 0 ? previousHealth - Math.max(struck.health, victim.actor.health) : 0);
    const killed = victim.actor.health <= 0;
    if (score && attacker && attacker !== victim && victim.actor.alive) score.damage(attacker.actor, victim.actor, vitalsBefore - victim.actor.health - victim.actor.armor, elapsed);
    if (killed && victim.actor.alive) {
      // A round passes through where a blast lifts, so a bullet's leftover counts for half: rifles drop people, heavy hits throw them.
      const overkill = publishedOverkill(consoleOverkill ?? (damage - (piercing ? previousHealth : vitalsBefore)) * (blasted || piercing ? 1 : BULLET_OVERKILL));
      if (overkill) victim.actor.overkill = overkill; else delete victim.actor.overkill;
      delete victim.actor.bailoutAt;
      if (streaks) {
        const site = environment?.hardpoint ? controlAt(elapsed, environment.hardpoint.sites).site : undefined;
        const defending = !!site && !!attacker && inControlSite(attacker.actor, site), assaulting = !!site && inControlSite(victim.actor, site);
        // Nothing is called in on the ladder: the climb is the reward.
        if (attacker && !ladder) streaks.kill(attacker.actor, victim.actor, defending || assaulting, fromStreak);
        if (score && attacker && attacker !== victim) {
          const due = streaks.state(victim.actor.id), next = due.loadout.find(id => !due.earned.includes(id));
          score.kill(attacker.actor, victim.actor, { now: elapsed, fromStreak, commander: victim === boss?.entry, ...(shotInFlight && !cause && !fromStreak ? shotInFlight : {}),
            ...(defending ? { objective: 'defend' as const } : assaulting ? { objective: 'assault' as const } : {}),
            carrier: !!victim.actor.carrying,
            buzzkill: !!next && due.charge > 0 && STREAKS[next].cost - due.charge <= 100,
            spotters: streaks.effects.filter(e => e.kind === 'recon' && e.health > 0 && e.contacts.some(c => c.id === victim.actor.id)).map(e => e.owner) });
        } else score?.death(victim.actor.id);
        streaks.death(victim.actor.id);
      }
      dropMatchWeapon(victim);
      if (victim.actor.horse) victim.actor.horse = { ...victim.actor.horse, mounted: false, gallop: false };
      victim.parachute = undefined; delete victim.actor.parachuting; victim.actor.alive = false; victim.actor.deaths++; victim.actor.respawnIn = stock ? STOCK_RULES.respawn : victim.actor.bot ? ARENA_RESPAWN_SECONDS : playerRespawnSeconds; releaseSeat(victim.actor.id);
      victim.heal = undefined; delete victim.actor.conditions; delete victim.actor.markedBy; delete victim.actor.healing; delete victim.actor.carrying; victim.meals = undefined; delete victim.actor.food;
      if (attacker && attacker !== victim) attacker.actor.kills++;
      const topped = ladder && !!attacker && attacker !== victim && climb(attacker, victim, cause === 'Knife');
      const takes = attacker?.operator?.takes;
      if (takes && !victim.actor.bot && distance(attacker!.actor, victim.actor) <= takes.within) attacker!.spoils = { x: victim.actor.x, z: victim.actor.z, until: elapsed + takes.for };
      if (factionHeat && isSquad(victim.actor.faction)) factionHeat.casualty(victim.actor.faction, factionHeat.sectorAt(victim.actor.x, victim.actor.z)?.id ?? null, heatShare(victim, attacker));
      const tag = OVERKILL_TAGS[overkillTier(overkill)];
      announce((cause && !attacker ? `${cause} killed ${victim.actor.name}` : attacker === victim ? `${victim.actor.name} ownself kill ownself` : `${attacker?.actor.name ?? 'Vehicle'} eliminated ${victim.actor.name}`) + (tag ? ` · ${tag}` : ''), attacker?.actor.id, victim.actor.id, undefined, cause ?? (attacker ? undefined : 'Vehicle'), overkill, attacker && !cause && !fromStreak ? shotInFlight : undefined);
      if (attacker && attacker !== victim) { bark(attacker, 'kill'); settleScore(attacker, victim); }
      // The nearest of their own side who saw it go down says so.
      const witness = [...members.values()].filter(m => m !== victim && m.actor.bot && m.actor.alive && !m.reserve && alongside(m.actor, victim.actor) && distance(m.actor, victim.actor) <= 30)
        .sort((a, b) => distance(a.actor, victim.actor) - distance(b.actor, victim.actor))[0];
      if (witness) bark(witness, 'man-down');
      if (victim.actor.transport) {
        const t = transports.get(victim.actor.transport);
        if (t && t.driver === victim.actor.id && t.health > 0) evacuateTransport(t, true);
        const r = raiders.get(victim.actor.transport);
        if (r?.kind === 'gunship' && r.health > 0 && victim.actor.aircrew === 'pilot') {
          r.state = 'landing'; r.aim = null; r.victim = undefined; r.vx = r.vz = 0;
          const event = events.find(e => e.descriptor.id === r.event); if (event) endEvent(event, 'silenced');
          announce('Raid pilot down · helicopter making an emergency descent');
        }
      }
      victim.order = undefined; victim.focus = undefined;
      if (victim === boss?.entry) bossDown();
      warm(victim.actor, 4);
      if (environment?.teamDeathmatch && attacker && attacker!==victim && attacker.actor.team && hostile(attacker.actor,victim.actor)) {
        // Their commander is worth more than one: he is the way back into a match he has made harder.
        teamScores[attacker.actor.team] = Math.min(sized.scoreLimit, teamScores[attacker.actor.team] + (victim === boss?.entry ? COMMANDER.worth.kills : 1));
        if(teamScores[attacker.actor.team]>=sized.scoreLimit) {finished=true;winner=teamWinner(teamScores);announce(`${winner} wins · score limit`);}
      }
      if (hardpoint && victim === boss?.entry && attacker?.actor.team && hostile(attacker.actor, victim.actor)) hardpoint.credit(attacker.actor.team, COMMANDER.worth.held);
      if (ladder ? topped : !teamArea && attacker && !environment?.endless && !environment?.passive && attacker.actor.kills >= killLimit) { finished = true; winner = attacker!.actor.name; }
    } else if (!killed && factionHeat && isSquad(victim.actor.faction) && attacker !== victim && damage > 0) {
      // Taking fire heats a side a little before anyone falls.
      factionHeat.casualty(victim.actor.faction, factionHeat.sectorAt(victim.actor.x, victim.actor.z)?.id ?? null, heatShare(victim, attacker) * HEAT_TUNING.contact * Math.min(1, damage / 100));
    }
    if (!killed && victim.actor.bot && attacker !== victim) { victim.lastFight = elapsed; if (damage - blocked > 0) bark(victim, blasted ? 'incoming' : 'hurt'); }
    // A round or blast throws a bot's aim, plates or not; gas and crashes (piercing) do not.
    if (!killed && victim.actor.bot && attacker !== victim && !piercing) {
      const strength = botFlinchStrength(damage, victim.healthMax, blasted) * (victim.talent?.nerve ?? 1);
      if (strength > 0) { victim.flinch = addBotFlinch(victim.flinch, strength, elapsed); victim.reaction = Math.max(victim.reaction, BOT_FLINCH.delay * strength); }
      frightenBot(tacticsOf(victim), damage, victim.healthMax);
      // Hit while out from cover: the better stars are back behind it at once.
      if (victim.cover && victim.talent) duckBotCoverStance(victim.cover.stance, tacticRandom, botPeek(victim.talent.level));
    }
    return { hitId: victim.actor.id, killed, damage: damage - blocked };
  }
  /** A round from their own side: no damage, no grudge and no alarm, only a flinch, with a rest before the next. */
  function joltTeammate(victim: InternalActor, damage: number, source: ArenaPoint, shooter: InternalActor) {
    if (finished || !victim.actor.alive || preparingPlayers.has(victim.actor.id) || elapsed < (victim.shieldUntil ?? 0)) return;
    // Shot for standing in the way: that is how to move him.
    if (victim.errand?.kind === 'block' && victim.errand.id === shooter.actor.id) {
      const { x, z } = victim.actor, dx = x - source.x, dz = z - source.z, flat = Math.hypot(dx, dz) || 1, side = tacticRandom() < .5 ? 1 : -1;
      endErrand(victim); victim.pressed = { by: shooter.actor.id, time: 0, at: elapsed, until: elapsed + BODY.yield * 1.6, x: dz / flat * side, z: -dx / flat * side };
      if (traversal) victim.velocityY = BLOCKING.hop;
      chat(victim, 'manners', shooter, { pool: BLOCKING.who[victim.callsign ?? '']?.shot ?? [], answer: true });
    }
    if (elapsed - (victim.joltedAt ?? -Infinity) < FRIENDLY_FLINCH.rest) return;
    const strength = flinchStrength(damage, victim.healthMax) * FRIENDLY_FLINCH.share;
    if (!(strength > 0)) return;
    victim.joltedAt = elapsed;
    if (shooter.character && shooter.callsign === NUDGE.accident.name && shooter.errand?.kind !== 'nudge') chat(shooter, 'manners', victim, { pool: NUDGE.accident.says });
    else if (shooter.errand?.kind === 'nudge' && !shooter.errand.answer && (victim.character?.temper ?? 0) >= NUDGE.hot) victim.owed = { id: shooter.actor.id, at: elapsed };
    victim.actor.jolt = { x: source.x, z: source.z, serial: ++hurtSerial, strength };
    if (!victim.actor.bot) return;
    const felt = strength * (victim.talent?.nerve ?? 1);
    victim.flinch = addBotFlinch(victim.flinch, felt, elapsed); victim.reaction = Math.max(victim.reaction, BOT_FLINCH.delay * felt);
  }
  /** How far under the street a place in a match below it is (`stationStorey`); 0 everywhere else. */
  const storeyAt = (p: CombatPlane) => bounds.cellars ? Math.min(0, bounds.groundHeight?.(p.x, p.z) ?? 0) : 0;
  function wound(victim: InternalActor, origin: ArenaPoint, ray: ArenaPoint, distance: number, damage: number, attacker?: InternalActor, cause?: string, from?: ArenaPoint, calibre = 5.56) {
    const before = victim.actor.health;
    const result = hurtActor(victim, damage, attacker, cause, from, false, false, calibre);
    if (victim.actor.health < before) {
      impacts.push({ id: ++impactSerial, time: elapsed, victim: victim.actor.id,
        point: { x: origin.x + ray.x * distance, y: origin.y + ray.y * distance, z: origin.z + ray.z * distance },
        direction: { ...ray }, calibre, power: damage });
      if (impacts.length > MAX_CONFIRMED_IMPACTS) impacts.shift();
    }
    return result;
  }
  /** A player in the fight, either end of it, escalates it in full; bots fighting bots by a share. */
  const heatShare = (victim: InternalActor, attacker?: InternalActor) => !victim.actor.bot || attacker && !attacker.actor.bot ? 1 : HEAT_TUNING.skirmish;
  let threatCoverQueries = 0;
  /** A short dash to nearby cover, checked against the direction of the report. */
  function threatCover(entry: InternalActor, source: ArenaPoint): ArenaPoint | undefined {
    let best: ArenaPoint | undefined, bestDistance = Infinity;
    for (const radius of [4, 7]) for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const point = { x: entry.actor.x + Math.cos(angle) * radius, y: entry.actor.y, z: entry.actor.z + Math.sin(angle) * radius };
      if (!clearSpawn(point, storeyOf(entry.actor))) continue;
      // A squad reacting together shares a small mesh-ray budget; others evade.
      if (threatCoverQueries >= 8) return best;
      threatCoverQueries++;
      point.y = floorAt(point) + 1.75;
      const length = distance(point, source);
      if (length < .01) continue;
      const ray = { x: (source.x - point.x) / length, y: (source.y - point.y) / length, z: (source.z - point.z) / length };
      if (worldWallDistance(point, ray, length) < length - .5 && radius < bestDistance) { best = point; bestDistance = radius; }
    }
    return best;
  }
  let shelterQueries = 0;
  /**
   * Free metres from where a bot stands along a unit direction, up to `reach`: as far as the walk kernel lets a body
   * go before something stops it or the ground falls away. For looking before a sidestep or a step back.
   */
  function botRoom(entry: InternalActor, ux: number, uz: number, reach: number = BOT_MOVES.probe) {
    const a = entry.actor, feet = feetOf(a);
    if (!traversal) { const p = move(a, ux * reach, uz * reach, .4, groundObstacles); return Math.hypot(p.x - a.x, p.z - a.z); }
    let state = { x: a.x, y: feet, z: a.z, velocityY: 0 }, gone = 0;
    for (let i = 0; i < 3; i++) {
      const next = traversal.move(state, ux * reach / 3, uz * reach / 3, .05, .4, 1.8);
      if (next.y < feet - .7) break;
      const far = Math.hypot(next.x - a.x, next.z - a.z);
      if (far < gone + reach / 3 * .3) { gone = far; break; }
      gone = far; state = { x: next.x, y: next.y, z: next.z, velocityY: 0 };
    }
    return gone;
  }
  const coverField = createBotCoverField(() => coverObstacles, (x, z, feet) => feet === undefined ? bounds.groundHeight?.(x, z) ?? 0 : patrolGround(x, z, feet), (x, z, feet) => clearSpawn({ x, z }, feet));
  function releaseCover(entry: InternalActor) {
    if (entry.cover?.spot.owner === entry.actor.id) entry.cover.spot.owner = undefined;
    entry.cover = undefined;
  }
  /**
   * The best cover within `reach` against a threat at `source`: a body there is out of its line, and the walk to it
   * from where the bot stands is straight and clear. Claims nothing.
   */
  function findCover(entry: InternalActor, source: ArenaPoint, reach: number): BotCoverSpot | undefined {
    const a = entry.actor, feet = feetOf(a);
    const spots = coverField.near(a.x, a.z, reach, storeyOf(a));
    for (const spot of spots) if (spot.owner && !members.get(spot.owner)?.actor.alive) spot.owner = undefined;
    const friends = [...members.values()].filter(m => m !== entry && m.actor.alive && !m.reserve && alongside(m.actor, a)).map(m => m.actor);
    for (const spot of rankBotCover(spots, { id: a.id, x: a.x, z: a.z, y: feet, prefers: profileOf(entry)?.style === 'marksman' ? 'far' : profileOf(entry)?.style === 'rusher' ? 'near' : undefined }, source, friends, reach, tacticRandom)) {
      if (shelterQueries >= 12) return undefined;
      const body = { x: spot.x, y: spot.y + (spot.low ? BOT_COVER.hidden : 1.13), z: spot.z }, length = distance(body, source);
      const start = { x: a.x, y: feet + .6, z: a.z }, end = { x: spot.x, y: spot.y + .6, z: spot.z }, walk = distance(start, end);
      if (length < .01) continue;
      shelterQueries++;
      if (worldWallDistance(body, { x: (source.x - body.x) / length, y: (source.y - body.y) / length, z: (source.z - body.z) / length }, length) >= length - .5) continue;
      if (walk > .3) { shelterQueries++; if (worldWallDistance(start, { x: (end.x - start.x) / walk, y: (end.y - start.y) / walk, z: (end.z - start.z) / walk }, walk) < walk) continue; }
      return spot;
    }
    return undefined;
  }
  /**
   * Somewhere near to fall back to: out of the line from `source`, and a straight clear walk from where the bot
   * stands, so it is round a corner it can reach and not behind a wall it would press its face against.
   */
  function fallbackShelter(entry: InternalActor, source: ArenaPoint): ArenaPoint | undefined {
    const from = entry.actor;
    for (const radius of [4, 7]) for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const point = { x: from.x + Math.cos(angle) * radius, y: from.y, z: from.z + Math.sin(angle) * radius };
      if (!clearSpawn(point, storeyOf(from))) continue;
      // Several bots falling back at once share a small mesh-ray budget; the rest back away this time.
      if (shelterQueries >= 12) return undefined;
      point.y = floorAt(point) + 1.75;
      if (Math.abs(point.y - from.y) > .6) continue;
      const walk = distance(from, point), length = distance(point, source);
      if (walk < .01 || length < .01) continue;
      shelterQueries++;
      if (worldWallDistance(from, { x: (point.x - from.x) / walk, y: (point.y - from.y) / walk, z: (point.z - from.z) / walk }, walk) < walk) continue;
      shelterQueries++;
      if (worldWallDistance(point, { x: (source.x - point.x) / length, y: (source.y - point.y) / length, z: (source.z - point.z) / length }, length) < length - .5) return point;
    }
    return undefined;
  }
  function reportThreat(entry: InternalActor, attacker: InternalActor, source: ArenaPoint, direct: boolean): boolean {
    if (!entry.actor.bot || !entry.actor.alive || entry.reserve || !hostile(entry.actor, attacker.actor)) return false;
    const previous = entry.threat;
    if (previous && elapsed - previous.reportedAt < BOT_THREAT.reportInterval && (!direct || previous.direct)) return false;
    // A radio report cannot replace a fresh personal contact with another attacker.
    if (!direct && previous?.direct && previous.until > elapsed && previous.id !== attacker.actor.id) return false;
    entry.threat = { id: attacker.actor.id, point: { ...source }, until: elapsed + BOT_THREAT.memory,
      // Continuous harassment must not indefinitely pin a capture squad off its objective. Nor a hardpoint team off
      // its station: its goal is not an `entry.mission`, so every round that came near used to start the four-second
      // sidestep again, and two teams that met on the way spent the match dodging each other 40 m from the station.
      evadeUntil: (entry.mission || hardpoint || stock) && previous && previous.until > elapsed ? previous.evadeUntil : elapsed + BOT_THREAT.evade, reportedAt: elapsed, direct,
      cover: previous?.id === attacker.actor.id && previous.until > elapsed ? previous.cover : threatCover(entry, source) };
    entry.lastFight = elapsed;
    // A shot from someone it has no eyes on takes a moment to sink in before it turns (bot-senses).
    if (direct && !entry.tactics?.engaged && elapsed - (entry.startledAt ?? -Infinity) > BOT_SENSES.startleAgain) { entry.startledAt = elapsed; entry.startleUntil = elapsed + botStartle(tacticRandom); }
    return true;
  }
  function underFire(victim: InternalActor, attacker: InternalActor, source: ArenaPoint) {
    // Every round that passes close or lands adds pressure, reported or not.
    if (victim.actor.bot && victim.actor.alive && !victim.reserve && hostile(victim.actor, attacker.actor)) suppressBot(tacticsOf(victim), victim.talent?.nerve);
    if (victim.footing && victim.talent && victim.actor.alive) flinchBotFooting(victim.footing, tacticRandom, botJiggle(victim.talent.level));
    if (!reportThreat(victim, attacker, source, true)) return;
    const mates = [...members.values()].filter(m => m !== victim && m.actor.bot && m.actor.alive && !m.reserve && alongside(m.actor, victim.actor) && distance(m.actor, victim.actor) <= BOT_THREAT.squadRadius)
      .sort((a, b) => distance(a.actor, victim.actor) - distance(b.actor, victim.actor)).slice(0, BOT_THREAT.squadmates);
    for (const mate of mates) reportThreat(mate, attacker, source, false);
  }
  /**
   * `spec`, when given, prices the hit by range and zone the way the player's
   * own rounds are. A round in flight passes `flown`, the distance it covered
   * before this stretch. Cover and bodies are tested along that segment,
   * and the hit is priced at the whole distance. `stopped` says something in range took the round.
   */
  function resolveShot(entry: InternalActor, origin: ArenaPoint, ray: ArenaPoint, damage: number, range: number, ignore?: VehicleKind, spec?: ShotWorth, flown?: number, calibre?: number, mountedGun = true, source = origin, met?: ReadonlySet<string>): ArenaShot & { stopped?: boolean; /** Where a wall or a person took it, for a round that may go on. */ at?: number; body?: string } {
    const reach = Number.isFinite(range) ? Math.max(0, range) : 0;
    let nearest = Math.min(reach, worldWallDistance(origin, ray, reach));
    const wallStops = nearest < reach;
    let hull: SharedVehicle | undefined, victim: InternalActor | undefined;
    for (const v of vehicles) {
      if (v.kind === ignore) continue;
      const distance = vehicleRayDistance(v, origin, ray);
      if (distance < nearest) { nearest = distance; hull = v; }
    }
    for (const other of members.values()) {
      if (other === entry || met?.has(other.actor.id) || entry.actor.transport && entry.actor.transport === other.actor.transport || !other.actor.alive || other.reserve || (other.actor.vehicle && !isDragonBoat(other.actor.vehicle))) continue;
      const intersection = actorRayDistance(origin, ray, other.actor);
      if (intersection < nearest) { victim = other; hull = undefined; nearest = intersection; }
    }
    let raider: Raider | undefined;
    for (const candidate of raiders.values()) {
      if (entry.actor.transport === candidate.event) continue;
      const intersection = raiderDistance(candidate, origin, ray);
      if (intersection < nearest) { raider = candidate; victim = undefined; hull = undefined; nearest = intersection; }
    }
    let transport: Transport | undefined;
    for (const candidate of transports.values()) {
      if (entry.actor.transport === candidate.event) continue;
      const intersection = transportRayDistance(candidate, origin, ray);
      if (intersection < nearest) { transport = candidate; nearest = intersection; raider = undefined; victim = undefined; hull = undefined; }
    }
    let equipment: FacilityState | undefined;
    for (const candidate of facilities?.sites ?? []) {
      const intersection = facilityRayDistance(candidate, origin, ray);
      if (intersection < nearest) { equipment = candidate; nearest = intersection; transport = undefined; raider = undefined; victim = undefined; hull = undefined; }
    }
    let streakDevice: StreakEffect | undefined;
    for (const candidate of streaks?.effects ?? []) {
      if (candidate.health <= 0 || candidate.kind === 'hunter') continue;
      const hit = sphereDistance(origin, ray, candidate, candidate.kind === 'gunship' ? 1.2 : candidate.kind === 'recon' ? .65 : .5);
      if (hit < nearest) { streakDevice = candidate; nearest = hit; equipment = undefined; transport = undefined; raider = undefined; victim = undefined; hull = undefined; }
    }
    const dummy = rangeHost?.meet(nearest, eye => actorRayDistance(origin, ray, eye as ArenaActor), met);
    if (dummy) { nearest = dummy.distance; streakDevice = undefined; equipment = undefined; transport = undefined; raider = undefined; victim = undefined; hull = undefined; }
    if (ignore && mountedGun) {
      const v = vehicles.find(v => v.kind === ignore)!;
      v.shotEnd = { x: origin.x + ray.x * nearest, y: origin.y + ray.y * nearest, z: origin.z + ray.z * nearest };
    }
    // Only the clear, actually travelled segment can alert nearby infantry.
    for (const other of members.values()) if (other !== victim && other !== entry && other.actor.bot && other.actor.alive && !other.reserve && !other.actor.parachuting && !seatOf(vehicles, other.actor.id) && hostile(other.actor, entry.actor) &&
      nearBullet(chestOf(other.actor), origin, ray, nearest)) underFire(other, entry, source);
    if (victim) underFire(victim, entry, source);
    if (dummy) {
      const eye = rangeHost!.eye(dummy.i) as ArenaActor, zone = headHit(origin, ray, eye, nearest) ? 'head' : limbHit(origin, ray, eye, nearest) ? 'limb' : undefined;
      return { ...EMPTY_SHOT, ...rangeHost!.shoot(dummy.i, spec, zone === 'limb' ? damage * LIMB_DAMAGE : damage, (flown ?? 0) + nearest, zone, elapsed, calibre), stopped: true, at: nearest, body: rangeHitId(dummy.i) };
    }
    if (flown !== undefined && !raider && !hull && !victim && !equipment && !transport && !streakDevice) return { ...EMPTY_SHOT, stopped: wallStops, ...(wallStops && { at: nearest }) };
    const taken = victim && { at: nearest, body: victim.actor.id };
    const headshot = !!victim && headHit(origin, ray, victim.actor, nearest);
    // Between two bots a hit is a hit: their fights set the pace every arena was balanced at, and a limb rule there
    // left stations in the tightest Hardpoint courts contested all match. It counts wherever a player shoots or is shot.
    const limb = !!victim && !headshot && !(entry.actor.bot && victim.actor.bot) && limbHit(origin, ray, victim.actor, nearest);
    if (spec) damage = hitDamage(spec, (flown ?? 0) + nearest, headshot ? 'head' : limb ? 'limb' : undefined);
    else if (limb) damage *= LIMB_DAMAGE;
    if (streakDevice) {
      const taken = streaks!.hurt(streakDevice, damage, entry.actor);
      return { hitId: taken ? streakDevice.id : null, damage: taken, killed: taken > 0 && streakDevice.health === 0, stopped: true };
    }
    if (equipment) {
      const taken = damageFacility(equipment, damage, entry.actor.faction);
      return { hitId: taken ? `facility-${equipment.id}` : null, damage: taken, killed: taken > 0 && equipment.health === 0, stopped: true };
    }
    if (transport) return { ...hurtTransport(transport, damage, entry), stopped: true };
    if (raider) return { ...hurtRaider(raider, damage, entry), stopped: true };
    if (hull) { const before = hull.health, taken = damage * hullShare(hull.kind, calibre); damageHull(hull, taken, entry); return { hitId: `vehicle-${hull.kind}`, killed: before > 0 && hull.health === 0, damage: Math.min(before, taken), stopped: true }; }
    // A round that finds one of the shooter's own side stops there and does no harm beyond making them jump.
    if (victim && !hostile(entry.actor, victim.actor) && !(!entry.actor.bot && isProxyFaction(victim.actor.faction))) { joltTeammate(victim, damage, source, entry); return { ...EMPTY_SHOT, stopped: true, ...taken }; }
    if (victim && entry.actor.bot && !victim.actor.bot && elapsed < (victim.shieldUntil ?? 0)) return { hitId: victim.actor.id, killed: false, damage: 0, stopped: true, ...taken };
    if (!victim) return { ...EMPTY_SHOT, stopped: true };
    shotInFlight = { headshot, range: (flown ?? 0) + nearest, gun: spec?.gun };
    try { return { ...wound(victim, origin, ray, nearest, damage, entry, undefined, ignore ? origin : undefined, calibre), headshot, stopped: true, ...taken }; }
    finally { shotInFlight = undefined; }
  }
  function releaseSeat(id: string, switching = false) {
    const mounted = seatOf(vehicles, id);
    if (mounted) {
      mounted.vehicle.occupants[mounted.seat] = null;
      if (mounted.seat === 0) { const life = lifeOf(mounted.vehicle); life.pickupDriver = undefined; life.pickupStopped = 0; }
      if (vehicleOptions?.openWorld && !switching && (mounted.seat === 0 ||
        !members.get(id)?.actor.bot && !mounted.vehicle.occupants[0] && !mounted.vehicle.occupants.some(occupant => occupant && !members.get(occupant)?.actor.bot))) lifeOf(mounted.vehicle).unload = true;
    }
    const actor = members.get(id)?.actor; if (actor) { delete actor.vehicle; delete actor.seat; }
    controls.delete(id);
  }
  function syncOccupants() {
    for (const v of vehicles) v.occupants.forEach((id, seat) => {
      if (!id) return;
      const entry = members.get(id);
      if (!entry?.actor.alive) { releaseSeat(id); return; }
      delete entry.actor.swimming;
      Object.assign(entry.actor, seatPoint(v, seat), { vehicle: v.kind, seat, prone: false });
      delete entry.actor.bailoutAt;
    });
  }
  function vehicleAction(id: string, action: 'enter' | 'exit' | 'switch', kind?: VehicleKind) {
    const entry = members.get(id); if (!entry?.actor.alive || merlion?.state.operator===id || !entry.playing || finished || entry.actor.bot && !vehicleOptions?.openWorld && !isDragonBoat(kind??entry.actor.vehicle??'')) return false;
    const mounted = seatOf(vehicles, id);
    if (action === 'exit' && mounted) {
      // A moving bailout releases only the caller; the remaining crew brakes and unloads safely.
      if (entry.actor.bot && vehicleSpeed(mounted.vehicle) > 2) return false;
      if (vehicleOptions?.openWorld && mounted.seat === 0 && vehicleSpeed(mounted.vehicle) <= 2) return unloadVehicle(mounted.vehicle);
      const others = vehicles.filter(v => !v.despawned && v !== mounted.vehicle && v.y < 2).map(vehicleBounds);
      const exit = vehicleExit(mounted.vehicle, [...obstacles, ...others], bounds, exitFloor); if (!exit) return false;
      const damage = vehicleExitDamage(mounted.vehicle);
      releaseSeat(id); Object.assign(entry.actor, exit, { y: exit.y + 1.75 }); entry.movementBudget = 0; entry.vehicleBoardAfter = elapsed + WORLD_VEHICLES.boardCooldown;
      entry.navigation = undefined; entry.velocityY = 0;
      if (damage > 0) {
        hurtActor(entry, damage, undefined, 'High-speed bailout', mounted.vehicle, false, true);
        if (entry.actor.alive) entry.actor.bailoutAt = elapsed;
      }
      return true;
    }
    if (action === 'switch' && mounted) {
      for (let n = 1; n < 4; n++) { const seat = (mounted.seat + n) % 4; if (mounted.vehicle.occupants[seat] === null && !(entry.actor.bot && mounted.vehicle.kind === 'helicopter' && seat === 0)) {
        releaseSeat(id, true); mounted.vehicle.occupants[seat] = id; if(isDragonBoat(mounted.vehicle.kind) && seat===0) lifeOf(mounted.vehicle).unload=false; syncOccupants(); return true;
      } }
      return false;
    }
    if (action !== 'enter' || mounted) return false;
    const v = vehicles.find(v => v.kind === kind);
    if (!v || v.health <= 0 || v.y > (bounds.groundHeight?.(v.x, v.z) ?? 0) + .4 || vehicleSpeed(v) > 2 || v.kind === 'helicopter' && Math.abs(v.climb) > .5 || Math.hypot(entry.actor.x - v.x, entry.actor.z - v.z) > (v.kind === 'car' ? 4.5 : 6) || Math.abs(entry.actor.y - 1.75 - (v.y - .13)) > 1.25) return false;
    if(isDragonBoat(v.kind)){const landing=vehicleExit(v,obstacles,bounds,exitFloor);if(!landing || Math.hypot(entry.actor.x-landing.x,entry.actor.z-landing.z)>2) return false;}
    const center = { x: v.x, y: v.y + 1.3, z: v.z }, d = distance(entry.actor, center);
    const ray = { x: (center.x - entry.actor.x) / d, y: (center.y - entry.actor.y) / d, z: (center.z - entry.actor.z) / d };
    if (d > .1 && worldWallDistance(entry.actor, ray, d) < d - .2) return false;
    // Nobody boards the opposing side's hull, or one whose crew is unloading.
    if (vehicleOptions?.openWorld && (lifeOf(v).unload || v.occupants.some(occupant => occupant && getArenaFaction(entry.actor.faction)?.side !== getArenaFaction(members.get(occupant)!.actor.faction)?.side))) return false;
    const seat = v.occupants.indexOf(null); if (seat < 0) return false;
    v.occupants[seat] = id; stopReload(entry, entry.actor.weapon);
    entry.heal = undefined; delete entry.actor.healing; entry.navigation = undefined;
    if (seat === 0) {
      const life = lifeOf(v); life.wait = elapsed + WORLD_VEHICLES.waitForCrew;
      life.assembleUntil = elapsed + WORLD_VEHICLES.assembleSeconds; life.departed = false;
      life.crew = entry.actor.bot ? crewCandidates(entry, v).slice(0, 3).map(m => m.actor.id) : [];
    }
    syncOccupants(); return true;
  }
  const exitFloor = (x: number, z: number) => traversal ? traversal.supportHeight(x, z, (bounds.groundHeight?.(x,z)??0)+MAX_STEP_HEIGHT, .38, 1.8) : 0;
  /** Plan every exit before freeing a seat: never stack a squad or put it inside cover. */
  function unloadVehicle(v: SharedVehicle, keepPilot = false) {
    if (vehicleSpeed(v) > 2) return false;
    const solids = [...obstacles, ...vehicles.filter(other => !other.despawned && other !== v && other.y < 2).map(vehicleBounds)];
    const crew = v.occupants.slice(keepPilot ? 1 : 0).filter((id): id is string => !!id);
    for (const member of members.values()) if (member.actor.alive && !crew.includes(member.actor.id) && member.actor.y < 3 && member.actor.y > 0) {
      solids.push({ minX: member.actor.x - .4, maxX: member.actor.x + .4, minZ: member.actor.z - .4, maxZ: member.actor.z + .4 });
    }
    const exits: { id: string; point: { x: number; y: number; z: number } }[] = [];
    for (const id of crew) {
      const point = vehicleExit(v, solids, bounds, exitFloor); if (!point) return false;
      exits.push({ id, point }); solids.push({ minX: point.x - .45, maxX: point.x + .45, minZ: point.z - .45, maxZ: point.z + .45 });
    }
    for (const { id, point } of exits) {
      releaseSeat(id); const entry = members.get(id)!;
      Object.assign(entry.actor, point, { y: point.y + 1.75, prone: false });
      entry.movementBudget = 0; entry.vehicleBoardAfter = elapsed + WORLD_VEHICLES.boardCooldown;
      entry.navigation = undefined; entry.velocityY = 0;
    }
    stopVehicle(v); lifeOf(v).unload = false; return true;
  }
  function damageHull(v: SharedVehicle, damage: number, attacker?: InternalActor, cause?: string) {
    if (!damageVehicle(v, damage)) return;
    const point = { x: v.x, y: v.y + 1.3, z: v.z };
    const crew = [...v.occupants].filter((id): id is string => id !== null);
    for (const id of crew) { const member = members.get(id); if (member) hurtActor(member, member.actor.health + member.actor.armor + 1, attacker, cause); }
    // A wreck is a blast like any other, with the hull's own linear falloff and no stance relief.
    const spec = VEHICLE_COMBAT[v.kind];
    if(spec.blastRadius>0) blast(point, { radius: spec.blastRadius, damage: spec.blastDamage, minScale: 0, vehicleScale: 1, stance: false }, attacker, cause, v);
    announce(`${vehicleName(v.kind)} destroyed`, attacker?.actor.id);
  }
  /** Whether nothing solid stands between a blast and what it reaches. */
  function clearBlast(from: ArenaPoint, to: ArenaPoint, length: number) {
    if (length < .1) return true;
    const dir = { x: (to.x - from.x) / length, y: (to.y - from.y) / length, z: (to.z - from.z) / length };
    return worldWallDistance(from, dir, length) >= length - .1;
  }
  type BlastItem = { dummy: number } | { hull: SharedVehicle } | { member: InternalActor } | { transport: Transport };
  function blast(point: ArenaPoint, spec: Parameters<typeof resolveBlast>[1], attacker?: InternalActor, cause?: string, source?: SharedVehicle, grenade = false, shred = 0, fromStreak = false) {
    warm(point, 3);
    levolution?.blast(point, spec.radius, spec.damage, elapsed, attacker?.actor.name);
    liveProps?.blast(point, spec.radius, attacker?.actor.id ?? '', elapsed);
    if (attacker) for (const effect of [...(streaks?.effects ?? [])]) {
      const d = distance(point, effect);
      if (d < spec.radius && clearBlast(point, effect, d)) streaks?.hurt(effect, spec.damage * Math.max(0, 1 - d / spec.radius), attacker.actor);
    }
    for (const site of facilities?.sites ?? []) {
      const center = { x: site.x, y: site.y + .9, z: site.z }, d = distance(point, center);
      if (d < spec.radius && clearBlast(point, center, d)) damageFacility(site, spec.damage * Math.max(0, 1 - d / spec.radius), attacker?.actor.faction);
    }
    const targets: BlastTarget<BlastItem>[] = (rangeHost?.blastPoints() ?? []).map(({ i, point: at }) => ({ item: { dummy: i }, point: at, stance: 'stand' as const }));
    // Hulls first, so a chain of wrecks resolves before the crews and bystanders, as it always has.
    for (const other of vehicles) if (other !== source && other.health > 0 && (!grenade || !attacker || !other.occupants.some(id => id && id !== attacker.actor.id && members.has(id) && !hostile(attacker.actor, members.get(id)!.actor)))) targets.push({ item: { hull: other }, point: { x: other.x, y: other.y + 1.3, z: other.z }, vehicle: true });
    for (const t of transports.values()) if (t.health > 0 && t.visible && (!grenade || !attacker || hostile(attacker.actor, { bot: true, faction: transportFaction(t) }))) targets.push({ item: { transport: t }, point: transportPoint(t, 0, 1.3, 0), vehicle: true });
    for (const member of members.values()) if (member.actor.alive && !member.reserve && !member.actor.transport && !seatOf(vehicles, member.actor.id)) {
      if (grenade && attacker && member !== attacker && !hostile(attacker.actor, member.actor) && !(!attacker.actor.bot && isProxyFaction(member.actor.faction))) continue;
      const { actor } = member, low = actor.y - floorAt(actor) < 1.4;
      // Wrecks have always measured to the eye; stance-aware blasts measure to the body.
      targets.push({ item: { member }, stance: actor.prone ? 'prone' : low ? 'crouch' : 'stand',
        point: !spec.stance ? { x: actor.x, y: actor.y, z: actor.z } : { x: actor.x, y: actor.prone ? actor.y - PRONE_EYE_HEIGHT + .35 : actor.y - (low ? .45 : .62), z: actor.z } });
    }
    for (const hit of resolveBlast(point, spec, targets, clearBlast)) {
      if ('dummy' in hit.item) {
        const shot = rangeHost!.hurt(hit.item.dummy, hit.damage, elapsed, undefined, shred);
        if (shot && attacker && !attacker.actor.bot) landed.set(attacker.actor.id, [...landed.get(attacker.actor.id) ?? [], shot]);
      } else if ('hull' in hit.item) { if (hit.item.hull.health > 0) damageHull(hit.item.hull, hit.damage, attacker, cause); }
      else if ('transport' in hit.item) { hurtTransport(hit.item.transport, hit.damage, attacker, cause, true); }
      else if (hit.item.member.actor.alive) {
        hurtActor(hit.item.member, spec.overhead && roofed(hit.item.member.actor) ? hit.damage * OVERHEAD_SHELTER : hit.damage, attacker, cause, point, true, false, undefined, shred, fromStreak);
      }
    }
  }
  /** Whether something solid is overhead: a roof, a deck, a viaduct. */
  function roofed(actor: ArenaPoint) {
    const origin = { x: actor.x, y: actor.y + .2, z: actor.z };
    return worldWallDistance(origin, UP, 40) < 40;
  }
  /**
   * Running combat events and the director that starts them. Rounds resolve
   * here, on the authority, at the time their descriptor says they land.
   */
  function grenadeTrace(from: ArenaPoint, to: ArenaPoint) {
    const meshHit = grenadeCoverTrace?.(from, to), far = distance(from, meshHit?.point ?? to);
    if (hasShutters && liveProps!.states.size && far > 1e-8) {
      const end = meshHit?.point ?? to, ray = { x: (end.x - from.x) / far, y: (end.y - from.y) / far, z: (end.z - from.z) / far }, d = liveProps!.curtain(from, ray, far, elapsed);
      if (d < far) { const site = liveProps!.meet(from, ray, d + .01, elapsed), yaw = site ? liveProps!.sites[site.i].yaw : 0, side = ray.x * Math.sin(yaw) + ray.z * Math.cos(yaw) > 0 ? -1 : 1; const back = Math.max(0, d - .02); return { point: { x: from.x + ray.x * back, y: from.y + ray.y * back, z: from.z + ray.z * back }, normal: { x: Math.sin(yaw) * side, y: 0, z: Math.cos(yaw) * side } }; }
    }
    if (meshHit) return meshHit;
    const d = distance(from, to); if (d < 1e-8) return null;
    const ray = { x: (to.x - from.x) / d, y: (to.y - from.y) / d, z: (to.z - from.z) / d };
    const ground = traversal?.supportHeight(to.x, to.z, from.y + .05, .05, .05) ?? cellarFloor(bounds, to.x, to.z, from.y) ?? 0;
    let hit = worldWallDistance(from, ray, d);
    let floor = false;
    if (ray.y < 0 && to.y <= ground + .08) { const t = Math.max(0, (ground + .08 - from.y) / ray.y); if (t <= hit) { hit = t; floor = true; } }
    if (hit >= d && !floor) return null;
    const normal = floor ? { x: 0, y: 1, z: 0 } : Math.abs(ray.y) > Math.max(Math.abs(ray.x), Math.abs(ray.z)) ? { x: 0, y: -Math.sign(ray.y), z: 0 } : Math.abs(ray.x) > Math.abs(ray.z) ? { x: -Math.sign(ray.x), y: 0, z: 0 } : { x: 0, y: 0, z: -Math.sign(ray.z) };
    return { point: { x: from.x + ray.x * hit, y: from.y + ray.y * hit, z: from.z + ray.z * hit }, normal };
  }
  function grenadeBurst(b: GrenadeBurst) {
    const attacker = members.get(b.cause.caller);
    if (b.blast && (b.id === 'grenade-red-smoke' || b.id === 'grenade-oranges')) b = { ...b, point: landing({ type: 'munition', id: 0, impact: b.point, time: 0, flight: 1, descent: { x: 0, y: -1, z: 0 }, blast: b.blast }) };
    if (b.blast) blast(b.point, b.blast, attacker, itemById(b.id)?.name, undefined, true, b.shred);
    for (const entry of members.values()) {
      const a = entry.actor;
      if (b.id === 'grenade-whistle' && entry === attacker) continue;
      if (!a.alive || !attacker || entry !== attacker && !hostile(attacker.actor, a)) continue;
      if (distance(b.point, a) > (b.radius ?? b.blast?.radius ?? 0) || !clearBlast(b.point, chestOf(a), distance(b.point, chestOf(a)))) continue;
      const away = b.facing && (-Math.sin(a.yaw) * (b.point.x - a.x) - Math.cos(a.yaw) * (b.point.z - a.z)) < 0;
      if (b.conditions.some(e => e.kind === 'burning')) entry.burnedBy = attacker.actor.id;
      applyGrenadeConditions(a.conditions ??= {}, b.conditions.map(e => ({ ...e, seconds: e.seconds * (away ? .5 : 1) })), !a.bot);
    }
  }
  /** A launcher round bursts on the first enemy body in its way; it passes its firer and their own side. */
  function grenadeMeets(g: LiveGrenade, from: ArenaPoint, to: ArenaPoint) {
    const firer = members.get(g.caller), d = distance(from, to); if (!firer || d < 1e-8) return null;
    const ray = { x: (to.x - from.x) / d, y: (to.y - from.y) / d, z: (to.z - from.z) / d };
    let nearest = d;
    for (const m of members.values()) {
      const a = m.actor; if (m === firer || !a.alive || m.reserve || a.transport || seatOf(vehicles, a.id) || !hostile(firer.actor, a)) continue;
      nearest = Math.min(nearest, actorRayDistance(from, ray, a));
    }
    nearest = rangeHost?.meet(nearest, eye => actorRayDistance(from, ray, eye as ArenaActor))?.distance ?? nearest;
    return nearest < d ? { point: { x: from.x + ray.x * nearest, y: from.y + ray.y * nearest, z: from.z + ray.z * nearest }, normal: { x: -ray.x, y: -ray.y, z: -ray.z } } : null;
  }
  const grenadeSystem = createGrenadeSystem(grenadeTrace, grenadeBurst, grenadeMeets);
  const rangeHost = environment?.range ? createRangeHost(environment.range) : undefined;
  const liveProps = environment?.liveProps?.length ? createLiveProps(environment.liveProps, {
    burst: (id, by, point, heading) => grenadeSystem.place(id, by, point, heading),
    slide(from, heading, far, radius) {
      const ray = { x: Math.sin(heading), y: 0, z: Math.cos(heading) }, reach = Math.max(0, worldWallDistance({ x: from.x, y: from.y + .25, z: from.z }, ray, far + radius) - radius - .05);
      // Only over level ground: it stops at a kerb it cannot climb and at an edge it would fall off.
      for (let d = .25; d <= reach; d += .25) if (Math.abs(floorAt({ x: from.x + ray.x * d, y: from.y + 1.75, z: from.z + ray.z * d }) - from.y) > .2) return Math.max(0, d - .5);
      return Math.min(far, reach);
    },
    // About as bad as a hard fall, armour or not, and never the end of anybody.
    spill(site, by) {
      const attacker = members.get(by);
      for (const m of members.values()) { const a = m.actor; if (a.alive && !m.reserve && !a.vehicle && !a.transport && a.health > 1 && underRack(site, a)) hurtActor(m, Math.min(LIVE_PROP.spikes, a.health - 1), attacker, 'Durians', { x: site.x, y: site.y + 1.5, z: site.z }, false, true); }
    },
    under: site => [...members.values()].some(m => m.actor.alive && !m.reserve && atShutter(site, m.actor)?.under) || vehicles.some(v => !v.despawned && Math.hypot(v.x - site.x, v.z - site.z) < 3.5 && Math.abs(v.y - site.y) < 3),
    rammed(site) { const at = shutterSolid(site, { i: 0, phase: 'leak', at: -9, shut: true }, 0)!; return vehicles.some(v => { if (v.despawned || Math.hypot(v.x - site.x, v.z - site.z) > 9 || Math.abs(v.y - site.y) > 3) return false; const b = vehicleBounds(v); return b.minX < at.maxX && b.maxX > at.minX && b.minZ < at.maxZ && b.maxZ > at.minZ; }); },
    clear: (from, to) => clearBlast(from, to, distance(from, to)),
    near: (point, far) => [...members.values()].some(m => m.actor.alive && !m.reserve && Math.hypot(m.actor.x - point.x, m.actor.z - point.z) < far),
  }) : undefined;
  if (hasShutters) shutters = liveProps;
  /** What is in somebody's way, with the shutters that are down near them. */
  const shuttered = (solids: Obstacle[], at: ArenaPoint) => { const down = hasShutters && liveProps!.states.size ? liveProps!.solids(at, elapsed) : []; return down.length ? [...solids, ...down] : solids; };
  /** A player works the shutter in front of them. */
  function pullShutter(id: string, i: number) {
    const entry = members.get(id), site = liveProps?.sites[i]; if (!site || finished || !entry || entry.actor.bot || !entry.playing || !entry.actor.alive || entry.actor.vehicle || entry.actor.transport || !atShutter(site, entry.actor, .4)) return false;
    return liveProps!.pull(i, elapsed);
  }
  /** A bot lifts a shutter that is in its way, and pulls one down behind it when it is getting out of a fight. */
  function workShutter(entry: InternalActor, dx: number, dz: number, visible: boolean, pressed: boolean) {
    const a = entry.actor, at = liveProps!.beside(a); if (!at || visible || elapsed < (entry.shutterNext ?? 0)) return;
    const site = liveProps!.sites[at.i], state = liveProps!.states.get(at.i), far = Math.hypot(dx, dz);
    if (state?.shut) { if (far > 1e-4 && throughShutter(site, a, { x: a.x + dx / far * 1.3, y: a.y, z: a.z + dz / far * 1.3 })) liveProps!.pull(at.i, elapsed); return; }
    const lost = entry.lastContact; if (!pressed || at.under || shutterClosed(state, elapsed) > 0 || !lost?.id || elapsed - lost.time > BOT_SHUTTER.memory || distance(a, lost) > BOT_SHUTTER.far || !throughShutter({ ...site, wide: 60 }, a, { ...lost, y: a.y })) return;
    // Not with one of its own still out there.
    if ([...members.values()].some(m => m !== entry && m.actor.alive && !m.reserve && !hostile(a, m.actor) && Math.hypot(m.actor.x - site.x, m.actor.z - site.z) < 6 && throughShutter({ ...site, wide: 60 }, a, { ...m.actor, y: a.y }))) return;
    if (liveProps!.pull(at.i, elapsed)) entry.shutterNext = elapsed + BOT_SHUTTER.stays;
  }
  /** Seconds of fire take this much health each, armour or not. */
  const BURN = 6;
  /** The range's dummies, and those that shoot back. What hits the player goes through their armour as any round does. */
  function stepRange(range: NonNullable<typeof rangeHost>, dt: number) {
    const player = [...members.values()].find(m => !m.actor.bot && m.actor.alive);
    range.step(elapsed, player?.actor);
    range.stepFire(dt, player?.playing ? player.actor : undefined, from => { const d = distance(from, player!.actor); return d <= sightRangeAgainst(RANGE_FIRE.range, player!.insert) && clearBlast(from, player!.actor, d); }, (from, aim) => {
      if (distance(player!.actor, aim) >= RANGE_FIRE.miss) return;
      const hull = seatOf(vehicles, player!.actor.id)?.vehicle;
      if (hull) damageHull(hull, RANGE_FIRE.hull * hullShare(hull.kind, RANGE_FIRE.calibre), undefined, 'Range target');
      else hurtActor(player!, RANGE_FIRE.damage, undefined, 'Range target', from, false, false, RANGE_FIRE.calibre);
    });
  }
  /** Running water carries bots along (each player's own game moves them), and whoever walks over a can and is hurt drinks it. */
  function stepStreet(props: NonNullable<typeof liveProps>, dt: number) {
    for (const m of members.values()) {
      const a = m.actor; if (!a.alive || m.reserve || a.vehicle || a.transport || a.swimming) continue;
      const push = a.bot && !m.anchor ? props.push(a, elapsed) : undefined;
      if (push) {
        const feet = { x: a.x, y: feetOf(a), z: a.z }, to = traversal ? traversal.move({ ...feet, velocityY: 0 }, push.x * dt, push.z * dt, .05, .4, 1.8, shuttered(botMovementObstacles(), a)) : { ...move(a, push.x * dt, push.z * dt, .4, groundObstacles), y: feet.y };
        if (Math.abs(to.y - feet.y) < .6) { a.x = to.x; a.z = to.z; a.y += to.y - feet.y; }
      }
      if (a.health >= m.healthMax || !a.bot && !m.playing) continue;
      const can = props.can(a, LIVE_PROP.grab, elapsed); if (!can) continue;
      props.take(can.i, can.n); a.health = Math.min(m.healthMax, a.health + LIVE_PROP.drink); advanceSecondWind(a, m.healthMax, 0);
    }
  }
  function stepGrenades(dt: number) {
    liveProps?.step(elapsed);
    if (liveProps?.states.size) stepStreet(liveProps, dt);
    if (rangeHost) stepRange(rangeHost, dt);
    for (const m of members.values()) {
      const a = m.actor; if (!a.alive || !a.conditions?.burning) continue;
      if (a.swimming || liveProps?.wet(a, elapsed) || grenadeSystem.areas().some(({ event, point }) => event.id === 'grenade-prop-powder' && distance(point, a) < 3.6)) { delete a.conditions.burning; continue; }
      hurtActor(m, BURN * dt, members.get(m.burnedBy ?? ''), 'Fire', undefined, false, true);
    }
    for (const m of members.values()) { if (m.actor.conditions) advanceGrenadeConditions(m.actor.conditions, dt); delete m.actor.markedBy; }
    grenadeSystem.step(dt);
    for (const { event, effect, point } of grenadeSystem.areas()) {
      const attacker = members.get(event.caller); if (!attacker || !('radius' in effect)) continue;
      for (const m of members.values()) {
        const a = m.actor; if (!a.alive || Math.hypot(a.x - point.x, a.z - point.z) > effect.radius || Math.abs(a.y - point.y) > (effect.kind === 'cloud' && effect.overhead ? 100 : 6)) continue;
        const enemy = m === attacker || hostile(attacker.actor, a);
        if (effect.kind === 'cloud' && enemy && effect.dps > 0) hurtActor(m, effect.dps * dt * (effect.overhead && roofed(a) ? .2 : 1), attacker, itemById(event.id)?.name, point, false, true);
        if (effect.kind === 'condition' && enemy) applyGrenadeConditions(a.conditions ??= {}, [{ kind: effect.condition, strength: effect.strength, seconds: effect.seconds }], !a.bot);
        if (effect.kind === 'reveal' && m !== attacker && hostile(attacker.actor, a)) a.markedBy = [...new Set([...(a.markedBy ?? []), attacker.actor.id])].slice(0, 8);
        if (effect.kind === 'rally' && (m === attacker || !hostile(attacker.actor, a)) && (!effect.sky || !roofed(a))) { applyFoodEffects(m.meals ??= {}, effect.effects); publishMeals(m); }
      }
    }
  }
  const director = environment?.combatEvents ? createCombatDirector({ risk: environment.combatEvents.risk, seed: (seed ^ 0x5bd1e995) >>> 0 }) : null;
  let directorEnabled = !!director, eventSerial = 0;
  interface RunningEvent { streakOwner?: string; descriptor: CombatEventDescriptor; resolved: Set<number>; name: string;
    /** What the feed calls its crew, when it fielded one. */
    crew?: string;
    /** Supply drops: seconds patrols have stood over the crate. */
    securing?: number }
  const events: RunningEvent[] = [];
  const raiders = new Map<string, Raider>();
  interface Transport extends ArenaTransport { payload: TransportPayload; emergency: boolean; escape: number; nextExit: number; fallSpeed: number; ground: number; driftX: number; driftZ: number; sea?: { site: NavalLandingSite; departing?: number; blocked?: number }; }
  const transports = new Map<string, Transport>();
  const streaks = !environment?.endless && !environment?.passive ? createMatchStreaks(hardpoint ? 'hardpoint' : teamArea ? 'team-deathmatch' : 'free-for-all', {
    actors: () => [...members.values()].filter(m => !m.reserve).map(m => m.actor),
    protected: a => elapsed < (members.get(a.id)?.shieldUntil ?? 0) || preparingPlayers.has(a.id),
    clear: lineClear,
    notice: text => announce(text),
    damage: (e, a, damage) => { const victim = members.get(a.id), owner = members.get(e.owner); if (victim && owner) hurtActor(victim, damage, owner, STREAKS[e.kind].name, e, false, false, undefined, 0, true); },
    strike: e => streakBlast(e, e, PRECISION_STRIKE.radius, d => precisionStrikeDamage(d), d => precisionStrikeDamage(d, BOT_STRIKE)),
    // Each shell bursts on whatever ground is under its point of the line.
    shell: (e, at) => streakBlast(e, { ...at, y: floorAt({ ...at, y: e.y + 2 }) + .4 }, BARRAGE.radius, barrageDamage),
    drone: (owner, effect) => {
      const d = startEvent({ kind: 'drone', seed: (++eventSerial * 2654435761) >>> 0, target: effect, heading: owner.yaw, intensity: 1, faction: owner.faction as SquadFaction });
      if (!d) return null;
      const event = events.find(e => e.descriptor.id === d.id)!, r = raiders.get(d.id)!;
      event.streakOwner = owner.id; event.name = STREAKS.hunter.name;
      // Reuse the world drone's flight/lock/dive state machine, launched along the caller's aim.
      d.origin = { x: owner.x, z: owner.z };
      Object.assign(r, { x: owner.x - Math.sin(owner.yaw) * Math.cos(owner.pitch) * 2, y: owner.y + 1 + Math.sin(owner.pitch) * 2, z: owner.z - Math.cos(owner.yaw) * Math.cos(owner.pitch) * 2 });
      return d.id;
    },
    droneAlive: id => raiders.has(id),
    random: streakRandom,
    destroyed: attacker => score?.destroy(attacker.id, elapsed),
    intercepted: owner => score?.intercept(owner, elapsed),
    removeDrone: id => { raiders.delete(id); const i = events.findIndex(e => e.descriptor.id === id); if (i >= 0) events.splice(i, 1); },
  }) : null;
  /** Ordnance from above: a roof or a wall between the burst and a body saves it. */
  function streakBlast(e: StreakEffect, at: ArenaPoint, radius: number, damageAt: (distance: number) => number, betweenBots = damageAt) {
    const owner = members.get(e.owner); if (!owner) return;
    levolution?.blast(at, radius, damageAt(0), elapsed, owner.actor.name);
    liveProps?.blast(at, radius, owner.actor.id, elapsed);
    for (const victim of members.values()) {
      const a = victim.actor, d = Math.hypot(a.x - at.x, a.z - at.z);
      if (!a.alive || d > radius || roofed(a) || !clearBlast(at, chestOf(a), distance(at, chestOf(a)))) continue;
      const damage = owner.actor.bot && a.bot ? betweenBots(d) : damageAt(d);
      if (damage > 0) hurtActor(victim, damage, owner, STREAKS[e.kind].name, at, true, false, undefined, 0, true);
    }
    for (const device of [...(streaks?.effects ?? [])]) if (device !== e && distance(at, device) <= radius && clearBlast(at, device, distance(at, device))) streaks?.hurt(device, damageAt(distance(at, device)), owner.actor);
  }
  /**
   * The map changed under the match (Levolution): rebuild what was derived from the old colliders,
   * and with `crush`, deal with whoever was standing where something solid now is.
   */
  function restage(change: { added: readonly Obstacle[]; removed: readonly Obstacle[]; crush?: { damage: number; cause: string } }) {
    groundObstacles.length = 0; groundObstacles.push(...obstacles.filter(o => (o.maxY ?? 200) > 0.15));
    coverObstacles.length = 0; coverObstacles.push(...obstacles.filter(o=>!o.water), ...(traversalWorld?.traversalObstacles ?? []));
    coverField.reset(); for (const m of members.values()) releaseCover(m);
    vehicleGround.length = 0; vehicleGround.push(...obstacles, ...(traversalWorld ? verticalVehicleObstacles({...traversalWorld,bounds}) : []));
    swimmer = traversalWorld?.obstacles.some(o=>o.water) ? createSwimmingMovement(traversalWorld) : null;
    traversal = traversalWorld ? createVerticalMovement({...traversalWorld,surfaces:traversalWorld.surfaces.filter(s=>!s.lift)}) : null;
    deviceMovement = traversal ?? createVerticalMovement({ bounds, obstacles, surfaces: [], traversalObstacles: [] });
    // Bots replan on the new map: a fresh lazy graph, since a baked one describes the old geometry.
    navigator = traversalWorld && !environment?.range && (traversalWorld.surfaces.length || navigationAnchors.length) ? createVerticalNavigator(traversalWorld, navigationAnchors) : null;
    for (const entry of members.values()) entry.navigation = undefined;
    if (!change.crush) return;
    for (const entry of members.values()) {
      const a = entry.actor; if (!a.alive || entry.reserve || a.vehicle || a.transport) continue;
      const feet = a.y - 1.75;
      if (!change.added.some(o => overlapsObstacle(o, a.x, a.z, .35) && feet < (o.maxY ?? Infinity) - .05 && a.y > (o.minY ?? 0))) continue;
      hurtActor(entry, change.crush.damage, undefined, change.crush.cause, undefined, false, true);
      // A survivor (shielded, say) is not left inside a box: out to the nearest clear ground.
      if (a.alive) search: for (let r = 1; r <= 16; r++) for (let k = 0; k < 12; k++) {
        const p = { x: a.x + Math.cos(k * Math.PI / 6) * r, z: a.z + Math.sin(k * Math.PI / 6) * r };
        if (clearSpawn(p)) { a.x = p.x; a.z = p.z; a.y = patrolGround(p.x, p.z) + 1.75; break search; }
      }
    }
  }
  /** A wave over flooded ground (Levolution): whoever is on foot in it is hurt and thrown clear of where it came from, as far as there is room. */
  function surge(wave: { zones: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[]; damage: number; from: { x: number; z: number }; push: number; cause: string }) {
    for (const entry of members.values()) {
      const a = entry.actor; if (!a.alive || entry.reserve || a.vehicle || a.transport) continue;
      if (a.y - 1.75 > patrolGround(a.x, a.z) + 1.2 || !wave.zones.some(zone => a.x >= zone.minX && a.x <= zone.maxX && a.z >= zone.minZ && a.z <= zone.maxZ)) continue;
      hurtActor(entry, wave.damage, undefined, wave.cause, undefined, false, true);
      if (!a.alive) continue;
      const dx = a.x - wave.from.x, dz = a.z - wave.from.z, d = Math.hypot(dx, dz) || 1;
      for (let reach = wave.push; reach >= .5; reach -= .5) {
        const p = { x: a.x + dx / d * reach, z: a.z + dz / d * reach };
        if (clearSpawn(p)) { a.x = p.x; a.z = p.z; a.y = patrolGround(p.x, p.z) + 1.75; entry.navigation = undefined; break; }
      }
    }
  }
  const levolution = environment?.levolution?.events.length ? createLevolutionHost({ events: environment.levolution.events, obstacles: obstacles as Obstacle[], duration, restage, surge, announce: text => announce(text),
    // The combat frame's `forward` runs against its heading, so turn it round: forward is then the way the thing fell.
    dust: (center, heading, reach) => { startEvent({ kind: 'collapse-dust', seed: Math.floor(random() * 0xffffffff) >>> 0, target: center, heading: heading + Math.PI, intensity: 1, reach }); } }) : null;
  const score = streaks ? createMatchScore(streaks.mode, { actors: () => [...members.values()].filter(m => !m.reserve).map(m => m.actor), enemy: streaks.enemy, 
    // Hardpoint rewards stay on kills and hold time: charged any faster, bots left stations unheld on the tight courts.
    charge: (id, amount) => { if (streaks.mode !== 'hardpoint' && !ladder) streaks.bonus(id, amount); } }) : null;
  function configureStreaks(id: string, loadout: unknown) {
    return !finished && elapsed === 0 && members.has(id) && !!streaks?.configure(id, loadout);
  }
  function activateStreak(id: string, kind: StreakId, target?: ArenaPoint) {
    const entry = members.get(id);
    if (!streaks || ladder || !isStreakId(kind) || !entry?.actor.alive || finished || preparingPlayers.has(id) || !entry.playing || entry.actor.vehicle || entry.actor.transport) return false;
    const a = entry.actor;
    let at: ArenaPoint;
    if (kind === 'hunter') {
      const reach = 30 * Math.cos(a.pitch);
      at = { x: clamp(a.x - Math.sin(a.yaw) * reach, bounds.minX, bounds.maxX), y: a.y, z: clamp(a.z - Math.cos(a.yaw) * reach, bounds.minZ, bounds.maxZ) };
    } else if (kind === 'recon') {
      const rise = Math.min(6, worldWallDistance(a, UP, 7) - 1);
      if (rise < 1) return false;
      at = { x: a.x, y: a.y + rise, z: a.z };
    } else if (kind === 'gunship') {
      const rise = Math.min(GUNSHIP.hover, worldWallDistance(a, UP, GUNSHIP.hover + 1) - 1);
      if (rise < GUNSHIP.minimumSky) return false;
      at = { x: a.x, y: a.y + rise, z: a.z };
    } else if (kind === 'blackout') {
      at = { x: a.x, y: a.y, z: a.z };
    } else if (kind === 'strike' || kind === 'barrage') {
      const placement = precisionStrikePlacement(a, target ?? null, {
        movement: deviceMovement, wallDistance: worldWallDistance,
        spawns: environment?.freeForAll?.spawns ?? (teamArea ? Object.values(teamArea.spawns).flat() : []),
        protectedEnemies: [...members.values()].filter(m => m.actor.alive && elapsed < (m.shieldUntil ?? 0) && streaks.enemy(a, m.actor)).map(m => m.actor),
      });
      if (!placement.at) return false;
      at = placement.at;
    } else if (kind === 'interceptor') {
      const placement = guardianPlacement(a, target ?? null, {
        movement: deviceMovement, wallDistance: worldWallDistance,
        enemySpawns: environment?.freeForAll?.spawns ?? (teamArea && a.team ? teamArea.spawns[a.team === 'alpha' ? 'bravo' : 'alpha'] : []),
        protectedEnemies: [...members.values()].filter(m => m.actor.alive && elapsed < (m.shieldUntil ?? 0) && streaks.enemy(a, m.actor)).map(m => m.actor),
      });
      if (!placement.at) return false;
      at = placement.at;
    } else {
      if (!target || !finitePoint(target) || target.x < bounds.minX || target.x > bounds.maxX || target.z < bounds.minZ || target.z > bounds.maxZ || distance(a, target) > 8) return false;
      const floor = floorAt({ ...target, y: target.y + .8 });
      if (Math.abs(target.y - floor) > .8) return false;
      at = { x: target.x, y: floor + .7, z: target.z };
      if (!lineClear(a, at) || !(traversal ? traversal.canOccupy(at.x, floor, at.z, .5, 1.4) : clearSpawn(at))) return false;
      if ([...members.values()].some(m => m.actor.alive && elapsed < (m.shieldUntil ?? 0) && Math.hypot(m.actor.x - at.x, m.actor.z - at.z) < 6 && streaks.enemy(a, m.actor))) return false;
      if ((environment?.freeForAll?.spawns ?? (teamArea ? Object.values(teamArea.spawns).flat() : [])).some(p => Math.hypot(p.x - at.x, p.z - at.z) < 5)) return false;
    }
    const accepted = streaks.activate(a, kind, at, elapsed);
    if (accepted) entry.shieldUntil = 0;
    return accepted;
  }

  /** Where a round falling along `descent` onto `impact` first meets something solid. */
  function landing(payload: MunitionPayload): ArenaPoint {
    const { descent, impact } = payload, height = 150, length = height / -descent.y;
    const origin = { x: impact.x - descent.x * length, y: height, z: impact.z - descent.z * length };
    const struck = cover ? Math.min(length, cover(origin, descent, length + 2)) : length;
    // Without rendered cover (tests, headless), the walkable deck under the impact is the ground.
    const ground = cover ? 0 : traversal?.supportHeight(impact.x, impact.z, height, .1, .1) ?? 0;
    const at = cover ? struck : (height - ground) / -descent.y;
    // Lifted back up its own path, so the blast does not start inside the surface it struck.
    const back = Math.max(0, at - .4);
    return { x: origin.x + descent.x * back, y: origin.y + descent.y * back, z: origin.z + descent.z * back };
  }
  /** Height of whatever is under (x, z): rendered roofs and terrain when the scene is there, walkable decks otherwise. */
  function groundHeight(x: number, z: number) {
    if (cover) { const d = cover({ x, y: 160, z }, DOWN, 170); return d < 170 ? 160 - d : 0; }
    return traversal?.supportHeight(x, z, 160, .1, .1) ?? 0;
  }
  /** A clear, smoke-free line between two points: what a gunner, a drone or a sniper needs to fire. */
  function lineClear(from: ArenaPoint, to: ArenaPoint) {
    const length = distance(from, to); if (length < .1) return true;
    const ray = { x: (to.x - from.x) / length, y: (to.y - from.y) / length, z: (to.z - from.z) / length };
    return worldWallDistance(from, ray, length) >= length - .5 && !smokeBetween(from, to);
  }
  /**
   * Where the fighting has been: shots, kills and blasts warm a coarse grid
   * that cools over `HEAT_DECAY` seconds. The director aims world events at
   * it, so a firefight between patrols draws fire whether or not a player is
   * anywhere near.
   */
  const heat = new Map<string, { x: number; z: number; weight: number }>();
  const HEAT_CELL = 16;
  function warm(at: { x: number; z: number }, weight: number) {
    const key = `${Math.floor(at.x / HEAT_CELL)},${Math.floor(at.z / HEAT_CELL)}`, cell = heat.get(key);
    if (!cell) { heat.set(key, { x: at.x, z: at.z, weight }); return; }
    // The cell's point drifts toward where the weight lands.
    const total = cell.weight + weight; cell.x += (at.x - cell.x) * weight / total; cell.z += (at.z - cell.z) * weight / total; cell.weight = total;
  }
  function cool(dt: number) {
    const keep = Math.exp(-dt / HEAT_DECAY);
    for (const [key, cell] of heat) if ((cell.weight *= keep) < .05) heat.delete(key);
  }
  /** Places a patrol with nobody in sight goes to look at: a fresh wreck, a downed drone. */
  const interests: { x: number; z: number; until: number }[] = [];
  /** The side an event at `at` fights for: against the nearest living soldier there, mercenaries when nobody is. */
  function ownerAt(at: CombatPlane): SquadFaction {
    let nearest: ArenaActor | undefined, best = Infinity;
    for (const m of members.values()) if (m.actor.alive && !m.temporary) { const d = Math.hypot(m.actor.x - at.x, m.actor.z - at.z); if (d < best) { best = d; nearest = m.actor; } }
    return nearest && getArenaFaction(nearest.faction)?.side === 'opposition' ? PLAYER_FACTION : DEFAULT_BOT_FACTION;
  }
  function startEvent(directive: Pick<CombatEventDescriptor, 'kind' | 'seed' | 'target' | 'heading' | 'intensity' | 'reach' | 'troops' | 'faction' | 'landing' | 'origin' | 'altitude'>) {
    const plugin = getCombatEvent(directive.kind);
    if (isEliteEvent(directive.kind) && events.some(e => isEliteEvent(e.descriptor.kind) && ['warning', 'active'].includes(combatPhase(e.descriptor, elapsed)))) return null;
    // At most three of a kind at once: transports are news and hazards are not, so a busy road never holds back a barrage.
    const alike = events.filter(e => combatPhase(e.descriptor, elapsed) !== 'aftermath' && !!getCombatEvent(e.descriptor.kind)?.hazard === !!plugin?.hazard);
    if (!plugin || finished || events.length >= MAX_COMBAT_EVENTS || alike.length >= 3) return null;
    const target = { x: clamp(directive.target.x, bounds.minX, bounds.maxX), z: clamp(directive.target.z, bounds.minZ, bounds.maxZ) };
    // Whose event it is: a transport says; anything else belongs to the side opposing whoever is nearest its
    // target, so shelling a player is the mercenaries' doing and shelling a mercenary patrol is fire support.
    const owner = isEliteEvent(plugin.id) ? DEFAULT_BOT_FACTION : directive.faction ?? (plugin.id.startsWith('transport') ? DEFAULT_BOT_FACTION : ownerAt(target));
    const descriptor: CombatEventDescriptor = { id: `event-${++eventSerial}`, kind: plugin.id, seed: directive.seed >>> 0, start: elapsed, target,
      heading: Number.isFinite(directive.heading) ? directive.heading : 0, intensity: clamp(Number.isFinite(directive.intensity) ? directive.intensity : 1, .5, 2),
      ...(Number.isFinite(directive.reach) ? { reach: clamp(directive.reach!, 0, 400) } : {}),
      ...(Number.isInteger(directive.troops) ? { troops: clamp(directive.troops!, 1, MAX_TROOPS) } : {}), ...(owner === PLAYER_FACTION ? { faction: owner } : {}) };
    if (directive.landing) descriptor.landing = directive.landing;
    if (directive.origin) descriptor.origin = { ...directive.origin };
    if (directive.altitude !== undefined) descriptor.altitude = directive.altitude;
    if (!place(descriptor)) return null;
    const event: RunningEvent = { descriptor, resolved: new Set(), name: plugin.cause ?? plugin.name.split(' ')[0] };
    events.push(event);
    if (!field(event)) { events.pop(); return null; }
    return descriptor;
  }
  /**
   * Where an event's own people or machine go, chosen once by the host and
   * written into the descriptor: a mortar pit, a sniper's perch, a flying
   * height clear of the roofs. False when the district offers nowhere.
   */
  function place(d: CombatEventDescriptor) {
    if (isEliteEvent(d.kind)) {
      const center = eliteSite(d); if (!center) return false;
      d.origin = center;
    }
    if (d.kind === 'transport-sea' && !environment?.navalSites?.some(s => s.id === d.landing)) return false;
    if (d.kind === 'mortar') {
      const pit = mortarSite(d.target); if (!pit) return false;
      d.origin = pit; d.heading = Math.atan2(-(d.target.x - pit.x), -(d.target.z - pit.z));
    } else if (d.kind === 'sniper') {
      const perch = sniperPerch(d.target); if (!perch) return false;
      d.origin = { x: perch.x, z: perch.z }; if (perch.roof) d.altitude = perch.y;
    } else if (d.kind === 'helicopter-raid') d.altitude = flyingHeight(d.target, RAID.radius, 18, 30);
    else if (d.kind === 'drone') {
      const back = { x: Math.sin(d.heading), z: Math.cos(d.heading) }, reach = 140;
      d.origin = { x: clamp(d.target.x + back.x * reach, bounds.minX - 30, bounds.maxX + 30), z: clamp(d.target.z + back.z * reach, bounds.minZ - 30, bounds.maxZ + 30) };
      d.altitude = flyingHeight(d.target, DRONE.loiter, 10, DRONE.height);
    }
    return true;
  }
  /** All four slots must be walkable and distant from players and protected arrivals. */
  function eliteSlotsClear(d: CombatEventDescriptor, center: CombatPlane) {
    const points = eliteSquadPoints(center, d.heading), humans = humansAlive();
    return points.every(p => {
      const floor = floorAt({ ...p, y: (bounds.groundHeight?.(p.x, p.z) ?? 0) + 3.5 });
      return clearSpawn(p) && Math.abs(groundHeight(p.x, p.z) - floor) < .6 &&
        humans.every(h => Math.hypot(h.actor.x - p.x, h.actor.z - p.z) >= ELITE_SQUAD.minimumDistance) &&
        (!environment?.playerSpawn || Math.hypot(environment.playerSpawn.x - p.x, environment.playerSpawn.z - p.z) >= ELITE_SQUAD.spawnClearance) &&
        [...members.values()].every(m => !m.actor.alive || m.reserve || Math.hypot(m.actor.x - p.x, m.actor.z - p.z) >= 2);
    });
  }
  function eliteSite(d: CombatEventDescriptor): CombatPlane | null {
    const candidates = [d.target, ...validSpawns];
    for (let i = 0; i < 16; i++) for (const radius of [55, 75, 95]) {
      const a = d.heading + i * Math.PI / 8;
      candidates.push({ x: d.target.x + Math.cos(a) * radius, z: d.target.z + Math.sin(a) * radius });
    }
    return candidates.filter(p => eliteSlotsClear(d, p)).sort((a, b) =>
      Math.hypot(a.x - d.target.x, a.z - d.target.z) - Math.hypot(b.x - d.target.x, b.z - d.target.z))[0] ?? null;
  }
  /** Insert once after the warning. A player entering the marked area cancels the insertion. */
  function fieldElite(event: RunningEvent) {
    const d = event.descriptor, roster = eliteRoster(d.kind);
    if (!d.origin || members.size + roster.length > MAX_ARENA_ACTORS || !eliteSlotsClear(d, d.origin)) return false;
    const points = eliteSquadPoints(d.origin, d.heading);
    const signatures = d.kind === 'command-hunt' ? commandHuntWeapons() : {};
    roster.forEach((roleId, slot) => {
      let role = getArenaRole(roleId)!;
      const at = points[slot], signature = signatures[roleId];
      if (signature) role = { ...role, armament: [{ variant: signature, weight: 1 }] };
      const entry = addMember(`${d.id}-elite-${slot}`, role.name, role.armor, role.absorption, FPS_WEAPONS, false, undefined, role)!;
      entry.role = role; entry.healthMax = role.health;
      Object.assign(entry.actor, { bot: true, role: role.id, faction: DEFAULT_BOT_FACTION, squad: d.id });
      spawn(entry, { ...at, y: floorAt({ ...at, y: (bounds.groundHeight?.(at.x, at.z) ?? 0) + 3.5 }), yaw: d.heading });
      entry.temporary = { event: d.id, from: elapsed }; entry.shieldUntil = 0;
      const tier = itemById(entry.actor.variant ?? '')?.tier ?? 'Ultra';
      entry.actor.name = tier + ' ' + (roleId === 'elite-commander' ? 'Commander' : role.name.replace(/ (rifleman|breacher|gunner)$/, ''));
      entry.mission = { ...d.target }; entry.actor.objective = d.kind;
    });
    event.crew = d.kind === 'command-hunt' ? 'Command squad' : 'Elite squad';
    announce(d.kind === 'command-hunt' ? (Object.values(signatures).some(id => itemById(id!)?.tier === 'Mythic') ? 'Command squad deployed · Mythic carrier identified' : 'Command squad deployed · leader carries a Legendary rifle') : 'Elite sweep deployed · recover Ultra weapons from fallen specialists');
    return true;
  }
  /** A height `clear` metres over every roof round `center` out to `radius`, and at least `least` over the ground there. */
  function flyingHeight(center: CombatPlane, radius: number, clear: number, least: number) {
    let top = groundHeight(center.x, center.z);
    const floor = top + least;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; top = Math.max(top, groundHeight(center.x + Math.cos(a) * radius, center.z + Math.sin(a) * radius)); }
    return clamp(Math.max(floor, top + clear), 12, 160);
  }
  const humansAlive = () => [...members.values()].filter(m => !m.actor.bot && m.actor.alive);
  /** A clear patch 55–125 m from the target and 40 m from everyone, preferably out of sight of it: they have to go looking. */
  function mortarSite(target: CombatPlane): CombatPlane | null {
    const humans = humansAlive(), candidates: CombatPlane[] = [...validSpawns];
    for (let i = 0; i < 16; i++) for (const r of [70, 95, 115]) candidates.push({ x: target.x + Math.cos(i / 16 * Math.PI * 2) * r, z: target.z + Math.sin(i / 16 * Math.PI * 2) * r });
    const eye = { x: target.x, y: groundHeight(target.x, target.z) + 1.7, z: target.z };
    const usable = candidates.filter(p => clearSpawn(p) && Math.hypot(p.x - target.x, p.z - target.z) >= 55 && Math.hypot(p.x - target.x, p.z - target.z) <= 125 &&
      humans.every(h => Math.hypot(h.actor.x - p.x, h.actor.z - p.z) >= 40));
    if (!usable.length) return null;
    const score = (p: CombatPlane) => (lineClear(eye, { x: p.x, y: groundHeight(p.x, p.z) + 1.2, z: p.z }) ? 100 : 0) + Math.abs(Math.hypot(p.x - target.x, p.z - target.z) - 90) + random() * 10;
    return { ...usable.map(p => ({ p, s: score(p) })).sort((a, b) => a.s - b.s)[0].p };
  }
  /**
   * The highest flat roof 45–95 m from the target with a clear line to the
   * player there. With no rendered scene, or no such roof, a clear patch of
   * ground at range instead.
   */
  function sniperPerch(target: CombatPlane): (ArenaPoint & { roof: boolean }) | null {
    const humans = humansAlive(), alive = [...members.values()].filter(m => m.actor.alive);
    const watched = alive.sort((a, b) => Math.hypot(a.actor.x - target.x, a.actor.z - target.z) - Math.hypot(b.actor.x - target.x, b.actor.z - target.z))[0];
    const aim = watched ? chestOf(watched.actor) : { x: target.x, y: groundHeight(target.x, target.z) + 1.1, z: target.z };
    if (cover) {
      const street = groundHeight(target.x, target.z), turn = random() * Math.PI * 2;
      let best: ArenaPoint | null = null;
      for (let i = 0; i < 16; i++) for (const r of [OVERWATCH.range[0] + 5, 70, OVERWATCH.range[1] - 5]) {
        const a = turn + i / 16 * Math.PI * 2;
        let x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r;
        if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) continue;
        const roof = groundHeight(x, z);
        if (roof < street + OVERWATCH.rise || roof > 118 || (best && roof <= best.y)) continue;
        // To the parapet: walk toward the target while the roof holds, since its own edge hides the street from the middle.
        for (let step = 0; step < 30; step++) {
          const nx = x - Math.cos(a), nz = z - Math.sin(a);
          if (Math.abs(groundHeight(nx, nz) - roof) > .5) break;
          x = nx; z = nz;
        }
        // A pace back from the drop, so the rig kneels on the roof rather than its lip.
        x += Math.cos(a) * .6; z += Math.sin(a) * .6;
        // Flat enough to kneel on: a metre behind and to either side is at the same height (in front is the drop).
        if ([[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)], [Math.sin(a), -Math.cos(a)]].some(([dx, dz]) => Math.abs(groundHeight(x + dx, z + dz) - roof) > .5)) continue;
        // Within reach of a rifle fired back: whoever it watches can always answer it.
        const eye = { x, y: roof + 1.15, z };
        if (distance(eye, aim) <= OVERWATCH.reach && lineClear(eye, aim)) best = { x, y: roof, z };
      }
      if (best) return { ...best, roof: true };
    }
    const ground = validSpawns.filter(p => { const d = Math.hypot(p.x - target.x, p.z - target.z); return d >= 35 && d <= 110 && humans.every(h => Math.hypot(h.actor.x - p.x, h.actor.z - p.z) >= 30); })
      .sort((a, b) => Math.hypot(b.x - target.x, b.z - target.z) - Math.hypot(a.x - target.x, a.z - target.z))[0];
    return ground ? { x: ground.x, y: 0, z: ground.z, roof: false } : null;
  }
  /** The crew or the machine an event brings. False when it brings people and none fit in the match. */
  function field(event: RunningEvent) {
    const d = event.descriptor;
    if (d.kind.startsWith('transport-')) return fieldTransport(event);
    if (d.kind === 'mortar' && d.origin) {
      const across = { x: Math.cos(d.heading), z: -Math.sin(d.heading) };
      for (let i = 0; i < MORTAR.crew; i++) support(d, 'mortar-crew', { x: d.origin.x + across.x * (i ? 1.3 : -1.3), z: d.origin.z + across.z * (i ? 1.3 : -1.3) }, i, `Mortar crew ${i + 1}`);
      event.crew = 'Mortar team';
    } else if (d.kind === 'sniper' && d.origin) {
      support(d, 'overwatch', d.origin, 0, 'Overwatch', d.altitude);
      event.crew = 'Sniper';
    } else if (d.kind === 'helicopter-raid' || d.kind === 'drone') {
      const gunship = d.kind === 'helicopter-raid', from = gunship ? d.target : d.origin!;
      raiders.set(d.id, { event: d.id, kind: gunship ? 'gunship' : 'drone', x: from.x, y: d.altitude ?? 40, z: from.z, yaw: d.heading,
        health: gunship ? RAID.health : DRONE.health, maxHealth: gunship ? RAID.health : DRONE.health, ...(gunship ? { ammo: VEHICLE_COMBAT.helicopter.ammo } : {}), state: gunship ? 'inbound' : 'cruise',
        aim: null, shots: 0, vx: 0, vy: 0, vz: 0, since: 0, fired: 0, next: 0, lost: 0, until: Infinity, angle: 0 });
      if (gunship) {
        const r = raiders.get(d.id)!, orbit = combatTimeline(d).find((p): p is OrbitPayload => p.type === 'orbit');
        if (orbit) Object.assign(r, orbitPose(orbit, 0, d.altitude ?? 40));
        if (!fieldAircrew(d, r)) { raiders.delete(d.id); return false; }
      }
    }
    return !event.crew || [...members.values()].some(m => m.temporary?.event === d.id);
  }
  const transportFaction = (t: Transport) => events.find(e => e.descriptor.id === t.event)?.descriptor.faction ?? DEFAULT_BOT_FACTION;
  const transportPassengers = (t: Transport) => [...members.values()].filter(m => m.ride?.event === t.event).sort((a, b) => a.ride!.slot - b.ride!.slot);
  function fieldTransport(event: RunningEvent) {
    const d = event.descriptor, payload = combatTimeline(d).find(p => p.type === 'transport');
    if (!payload || payload.type !== 'transport') return false;
    const savedSeed = seed;
    const driver = addMember(`${d.id}-driver`, payload.mode === 'sea' ? 'Coxswain' : payload.mode === 'land' ? 'Transport driver' : 'Transport pilot', 0, 0, FPS_WEAPONS, false);
    seed = savedSeed;
    if (!driver) return false;
    driver.actor.bot = true; driver.actor.role = 'assault'; driver.actor.faction = d.faction ?? DEFAULT_BOT_FACTION;
    driver.actor.transport = d.id; if (payload.mode === 'air') driver.actor.aircrew = 'pilot'; driver.temporary = { event: d.id, from: Infinity }; driver.reserve = true;
    const pose = transportPose(payload, 0), ground = payload.mode === 'sea' ? d.altitude! : groundHeight(pose.x, pose.z), health = TRANSPORT_HULL[payload.mode].health;
    const t: Transport = { event: d.id, mode: payload.mode, x: pose.x, y: ground + pose.y, z: pose.z, yaw: pose.yaw, health, maxHealth: health,
      state: 'inbound', visible: false, driver: driver.actor.id, driverAlive: true, passengers: 0, payload, emergency: false, escape: 0, nextExit: 0, fallSpeed: 0, ground, driftX: 0, driftZ: 0 };
    if (payload.mode === 'sea') { t.ramp = 0; t.sea = { site: environment!.navalSites!.find(s => s.id === d.landing)! }; }
    transports.set(d.id, t); if (payload.mode === 'air') fieldAircrew(d, t, driver.actor.id); syncTransportDriver(t); return true;
  }
  function syncTransportDriver(t: Transport) {
    const driver = members.get(t.driver); if (!driver) return;
    driver.reserve = !t.visible || t.state === 'departed';
    const seat = transportDriverPoint(t);
    Object.assign(driver.actor, seat, { yaw: t.yaw, pitch: 0, ground: seat.y - 1.2 });
    t.driverAlive = driver.actor.alive;
    if (t.mode === 'air') syncAircrew(t.event, t, t.visible && t.state !== 'departed');
  }
  function fieldAircrew(d: CombatEventDescriptor, frame: { x: number; y: number; z: number; yaw: number }, existingPilot?: string) {
    let pilot = !!existingPilot;
    for (const role of helicopterCrew(d)) {
      if (role === 'pilot' && existingPilot) continue;
      const savedSeed = seed;
      const weapons = FPS_WEAPONS.map(w => ({ ...w, damage: AIRCREW.damage, capacity: 24, interval: AIRCREW.interval }));
      const entry = addMember(`${d.id}-${role}`, role === 'pilot' ? 'Gunship pilot' : role === 'door-left' ? 'Left rifleman' : 'Right rifleman', 0, 0, weapons, false, [0]);
      seed = savedSeed;
      if (!entry) continue;
      Object.assign(entry.actor, { bot: true, role: 'assault', faction: d.faction ?? DEFAULT_BOT_FACTION, transport: d.id, aircrew: role });
      entry.role = getArenaRole('assault'); entry.temporary = { event: d.id, from: d.start + (getCombatEvent(d.kind)?.warning ?? 0) };
      entry.reserve = true; if (role === 'pilot') pilot = true;
    }
    syncAircrew(d.id, frame, !existingPilot); return pilot;
  }
  function syncAircrew(id: string, frame: { x: number; y: number; z: number; yaw: number }, visible: boolean) {
    for (const entry of members.values()) if (entry.actor.transport === id && entry.actor.aircrew) {
      const seat = aircrewPoint(frame, entry.actor.aircrew);
      Object.assign(entry.actor, seat, { ground: seat.y - 1.2 }); entry.reserve = !visible;
      if (!rifleSeat(entry.actor.aircrew) || !entry.target) Object.assign(entry.actor, { yaw: aircrewFacing(frame.yaw, entry.actor.aircrew), pitch: 0 });
    }
  }
  function evacuateAircrew(id: string, frame: { x: number; y: number; z: number; yaw: number; ground?: number }) {
    let slot = 0;
    for (const entry of members.values()) if (entry.actor.transport === id && rifleSeat(entry.actor.aircrew) && entry.actor.alive) {
      const at = transportExit({ ...frame, ground: frame.ground ?? groundHeight(frame.x, frame.z) }, slot++); if (!at) continue;
      Object.assign(entry.actor, at); delete entry.actor.transport; delete entry.actor.aircrew; delete entry.actor.ground;
      entry.reserve = false; entry.target = ''; entry.temporary = { event: id, from: elapsed };
      entry.patrol = { x: clamp(at.x + (at.x - frame.x) * 2, bounds.minX + 1, bounds.maxX - 1), z: clamp(at.z + (at.z - frame.z) * 2, bounds.minZ + 1, bounds.maxZ - 1) };
      entry.evacuating = { ...entry.patrol, until: elapsed + 3 };
    }
  }
  function stepAircrew() {
    for (const entry of members.values()) {
      const actor = entry.actor; if (!actor.transport || !rifleSeat(actor.aircrew) || !actor.alive || entry.reserve || elapsed < (entry.temporary?.from ?? 0)) continue;
      const frame = transports.get(actor.transport) ?? raiders.get(actor.transport); if (!frame || frame.health <= 0) continue;
      const facing = aircrewFacing(frame.yaw, actor.aircrew!), fx = -Math.sin(facing), fz = -Math.cos(facing);
      const victim = [...members.values()].filter(m => m.actor.alive && !m.reserve && m.actor.transport !== actor.transport && hostile(actor, m.actor) && distance(actor, m.actor) < AIRCREW.range &&
        (m.actor.x - actor.x) * fx + (m.actor.z - actor.z) * fz > 0 && lineClear(actor, chestOf(m.actor)))
        .sort((a, b) => distance(actor, a.actor) - distance(actor, b.actor))[0];
      if (!victim) { entry.target = ''; continue; }
      entry.target = victim.actor.id;
      const aim = chestOf(victim.actor), dx = aim.x - actor.x, dy = aim.y - actor.y, dz = aim.z - actor.z, length = Math.hypot(dx, dy, dz);
      actor.yaw = Math.atan2(-dx, -dz); actor.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      if (elapsed < (entry.airNext ?? 0)) continue;
      const spread = .035, ray = { x: dx / length + (random() - .5) * spread, y: dy / length + (random() - .5) * spread, z: dz / length + (random() - .5) * spread };
      shoot(actor.id, actor, ray, actor.weapon);
      entry.airBurst = (entry.airBurst ?? 0) + 1;
      entry.airNext = elapsed + (entry.airBurst >= AIRCREW.burst ? AIRCREW.pause : AIRCREW.interval);
      if (entry.airBurst >= AIRCREW.burst) entry.airBurst = 0;
    }
  }
  /** Stop where the host actually is. An airborne pilot loss makes a bounded emergency descent. */
  function evacuateTransport(t: Transport, all: boolean) {
    if (t.health <= 0 || t.state === 'departed') return;
    const aboard = transportPassengers(t);
    if (t.mode === 'sea') {
      if (all) { t.driverAlive = false; t.emergency = true; t.state = 'stopped'; }
      // A damaged hull cannot conjure exits in open water. At the beach its dry ramp still works.
      if (all) announce('Coxswain down · landing craft stopped');
      return;
    }
    if (all) t.driverAlive = false;
    if (!t.emergency) {
      t.emergency = true; t.ground = groundHeight(t.x, t.z); t.driftX = t.driftZ = 0;
      t.state = t.mode === 'air' && t.y > t.ground + .4 ? 'landing' : 'stopped';
      // Landing stays over the current location; if it cannot unload safely, the passengers stay aboard.
      t.nextExit = elapsed + TRANSPORT_EXIT_SECONDS;
      t.escape = all ? aboard.length : Math.floor(aboard.length / 2);
      announce(all ? `${t.mode === 'land' ? 'Transport driver' : 'Transport pilot'} down · troops evacuating` : 'Transport critical · troops abandoning vehicle');
    } else if (all) t.escape = aboard.length;
  }
  function hurtTransport(t: Transport, damage: number, attacker?: InternalActor, cause = 'Transport explosion', explosive = false): ArenaShot {
    const before = t.health;
    if (!(damage > 0) || before <= 0 || !t.visible || t.state === 'departed') return { ...EMPTY_SHOT };
    // Infantry fire obeys the same faction rule as a shot on the driver.
    if (attacker && !explosive && !hostile(attacker.actor, { bot: true, faction: transportFaction(t) })) return { ...EMPTY_SHOT };
    t.health = Math.max(0, before - damage);
    if (t.health === 0) {
      t.emergency = true; t.escape = 0; t.driverAlive = false; t.ground = t.sea?.site.waterY ?? groundHeight(t.x, t.z);
      t.state = t.mode === 'air' && t.y > t.ground + .4 ? 'down' : 'wreck';
      for (const crew of members.values()) if (crew.actor.transport === t.event && crew.actor.alive)
        hurtActor(crew, crew.actor.health + crew.actor.armor + 1, attacker, cause);
      // Nobody still booked into this wreck may appear at its old drop or use an expired fallback clock.
      for (const passenger of transportPassengers(t)) {
        passenger.ride = undefined; passenger.waiting = elapsed; passenger.actor.respawnIn = ARENA_RESPAWN_SECONDS;
        if (passenger.reserve && passenger.recruit) dismiss(passenger.actor.id);
      }
      t.passengers = 0;
      const spec = TRANSPORT_HULL[t.mode];
      blast(transportPoint(t, 0, 1.3, 0), { radius: spec.blastRadius, damage: spec.blastDamage, minScale: 0, vehicleScale: 1, stance: true }, attacker, cause);
      announce(`${t.mode === 'sea' ? 'Landing craft' : t.mode === 'land' ? 'Troop truck' : 'Troop helicopter'} destroyed`, attacker?.actor.id);
      const event = events.find(e => e.descriptor.id === t.event); if (event) endEvent(event, 'downed');
    } else if (t.health <= t.maxHealth * TRANSPORT_CRITICAL && !t.emergency) evacuateTransport(t, false);
    return { hitId: `transport-${t.event}`, damage: Math.min(before, damage), killed: t.health === 0 };
  }
  /** A clear way out beside the stopped hull, never the original scheduled drop. */
  function transportExit(t: Pick<Transport, 'x' | 'y' | 'z' | 'yaw' | 'ground'>, slot: number) {
    for (let trial = 0; trial < 12; trial++) {
      const side = (slot + trial) % 2 ? -1 : 1, row = Math.floor(trial / 2);
      const at = transportPoint(t, side * (3 + Math.floor(row / 3)), 1.75, (row % 3 - 1) * 1.8);
      at.y = groundHeight(at.x, at.z) + 1.75;
      if (Math.abs(at.y - 1.75 - t.ground) > .6 || !clearSpawn(at) || [...members.values()].some(m => !m.reserve && m.actor.alive && !m.actor.transport && distance(m.actor, at) < 1.1)) continue;
      const door = transportPoint(t, side * 1.25, 1.2, 0);
      if (clearBlast(door, { ...at, y: at.y - .55 }, distance(door, { ...at, y: at.y - .55 }))) return at;
    }
    return null;
  }
  function clearTransport(id: string) {
    const t = transports.get(id); if (!t) return;
    for (const passenger of transportPassengers(t)) { passenger.ride = undefined; passenger.waiting = elapsed; }
    for (const member of members.values()) if (member.actor.transport === id) dismiss(member.actor.id);
    transports.delete(id);
  }
  /** A destroyed hull rides out its speed until friction or something solid stops it; the air barely slows a falling one. */
  function coastTransportWreck(t: Transport, dt: number) {
    const speed = Math.hypot(t.driftX, t.driftZ); if (speed < .01) return;
    const reach = speed * dt, ray = { x: t.driftX / speed, y: 0, z: t.driftZ / speed }, nose = 3.4;
    const x = t.x + ray.x * reach, z = t.z + ray.z * reach;
    if (worldWallDistance({ x: t.x, y: t.y + 1.3, z: t.z }, ray, reach + nose) < reach + nose || !inside({ x, z }, bounds)) { t.driftX = t.driftZ = 0; return; }
    t.x = x; t.z = z; t.ground = groundHeight(x, z);
    const kept = t.state === 'down' ? Math.exp(-.25 * dt) : Math.max(0, speed - 7 * dt) / speed;
    t.driftX *= kept; t.driftZ *= kept;
  }
  function stepTransports(dt: number) {
    for (const t of transports.values()) {
      const event = events.find(e => e.descriptor.id === t.event); if (!event) continue;
      const age = elapsed - event.descriptor.start;
      if (t.sea) { stepSeaTransport(t, event.descriptor, age); syncTransportDriver(t); if (t.state === 'departed') for (const m of members.values()) if (m.actor.transport === t.event) dismiss(m.actor.id); continue; }
      if (!t.emergency) {
        const pose = transportPose(t.payload, age);
        // What the route was doing is what a wreck carries on doing.
        t.driftX = t.visible && dt > 0 ? (pose.x - t.x) / dt : 0; t.driftZ = t.visible && dt > 0 ? (pose.z - t.z) / dt : 0;
        Object.assign(t, { x: pose.x, z: pose.z, yaw: pose.yaw, visible: pose.visible });
        t.ground = groundHeight(t.x, t.z); t.y = t.ground + pose.y;
        t.state = age > t.payload.leave ? 'departed' : age >= t.payload.depart ? 'leaving' : age >= t.payload.arrive ? 'unloading' : 'inbound';
      } else if (t.state === 'landing' || t.state === 'down') {
        if (t.state === 'down') coastTransportWreck(t, dt);
        t.fallSpeed = t.state === 'down' ? Math.min(24, t.fallSpeed + 9.8 * dt) : 5;
        t.y = Math.max(t.ground, t.y - t.fallSpeed * dt);
        if (t.y <= t.ground + .01) { t.state = t.health > 0 ? 'stopped' : 'wreck'; t.y = t.ground; }
      } else if (t.state === 'wreck') { coastTransportWreck(t, dt); t.y = t.ground; }
      t.passengers = transportPassengers(t).length;
      if (t.state === 'stopped' && t.escape > 0 && elapsed >= t.nextExit) {
        t.nextExit = elapsed + TRANSPORT_EXIT_SECONDS;
        const passenger = transportPassengers(t)[0], at = passenger && transportExit(t, passenger.ride!.slot);
        if (passenger && at) {
          const slot = passenger.ride!.slot;
          disembark(event.descriptor, slot, at); passenger.actor.y = at.y;
          // They run clear before resuming normal combat; the driver stays at the wheel if alive.
          passenger.patrol = { x: clamp(at.x + (at.x - t.x) * 2, bounds.minX + 1, bounds.maxX - 1), z: clamp(at.z + (at.z - t.z) * 2, bounds.minZ + 1, bounds.maxZ - 1) };
          passenger.evacuating = { ...passenger.patrol, until: elapsed + 3 };
          t.escape--; t.passengers = transportPassengers(t).length;
        }
      }
      if (age > t.payload.leave && !t.emergency) {
        t.visible = false; for (const member of members.values()) if (member.actor.transport === t.event) dismiss(member.actor.id);
        for (const passenger of transportPassengers(t)) { passenger.ride = undefined; passenger.waiting = elapsed; }
      }
      syncTransportDriver(t);
      if (t.state === 'stopped' && !t.driverAlive) evacuateAircrew(t.event, t);
    }
  }
  /** A temporary bot of `roleId` for event `d`, kneeling at `at`, on a roof at `roof` when given. */
  function support(d: CombatEventDescriptor, roleId: string, at: CombatPlane, index: number, name: string, roof?: number) {
    const role = getArenaRole(roleId); if (!role) return;
    const armed = armamentFamilies(role), weapons = FPS_WEAPONS.map((w, i) => armed.includes(i) ? role.weapon : w);
    const entry = addMember(`${d.id}-${roleId}-${index}`, name, role.armor, role.absorption, weapons, false, undefined, role); if (!entry) return;
    entry.role = role; entry.healthMax = role.health; Object.assign(entry.actor, { bot: true, role: role.id, faction: d.faction ?? DEFAULT_BOT_FACTION }); spawn(entry);
    entry.temporary = { event: d.id, from: d.start + (getCombatEvent(d.kind)?.warning ?? 0) }; entry.anchor = { x: at.x, z: at.z, ...(roof !== undefined ? { y: roof } : {}) };
    const feet = roof ?? floorAt({ x: at.x, y: 3.5, z: at.z });
    Object.assign(entry.actor, { x: at.x, z: at.z, y: feet + BOT_HEAL.kneelEye, yaw: Math.atan2(-(d.target.x - at.x), -(d.target.z - at.z)), ...(roof !== undefined ? { ground: roof } : {}) });
  }
  /** Leaves the match without a word: a crew pulling out, a body cleared away. */
  function dismiss(id: string) { releaseSeat(id); members.delete(id); }
  const proxyParticipant = (m: InternalActor): ProxyParticipant => ({ ...m.actor, playing: m.playing, feet: m.actor.y - (m.actor.prone ? PRONE_EYE_HEIGHT : 1.75) });
  const proxyParticipants = () => [...members.values()].filter(m => !m.reserve).map(proxyParticipant);
  function syncProxyTargets() {
    const op = proxies?.current();
    for (const m of members.values()) if (m.actor.proxyOperation) m.actor.proxyTargets = op ? [...op.targets[m.actor.faction as ProxyId]] : [];
  }
  function startProxyOperation(target?: CombatPlane) {
    if (!proxies || !environment?.proxies || members.size + 4 > MAX_ARENA_ACTORS || [...members.values()].some(m => m.actor.proxyOperation) || proxies.current() && proxies.current()!.phase !== 'complete') return false;
    const human = humansAlive().find(m => m.playing)?.actor;
    if (!human) return false;
    const candidates = target ? [target] : Array.from({ length: 24 }, (_, i) => {
      const a = i * Math.PI / 12, r = i % 2 ? 65 : 45;
      return { x: human.x + Math.cos(a) * r, z: human.z + Math.sin(a) * r };
    });
    for (const at of candidates) {
      if (!proxyDropClear(at)) continue;
      const y = patrolGround(at.x, at.z);
      for (let heading = 0; heading < 8; heading++) {
        const angle = heading * Math.PI / 4;
        const entries = Object.fromEntries(PROXY_IDS.map((f, i) => {
          const sign = i ? -1 : 1, x = at.x + Math.cos(angle) * 28 * sign, z = at.z + Math.sin(angle) * 28 * sign;
          return [f, { x, y: patrolGround(x,z), z }];
        })) as Record<ProxyId, ProxyPoint>;
        const safe = Object.values(entries).every(p => proxyCellPoints(at, p).every(proxyDropClear) &&
          humansAlive().every(h => Math.hypot(h.actor.x-p.x,h.actor.z-p.z) >= 20) &&
          Array.from({length:15},(_,i) => ({x:at.x+(p.x-at.x)*i/14,z:at.z+(p.z-at.z)*i/14})).every(q => clearSpawn(q) && Math.abs(patrolGround(q.x,q.z)-y)<.6));
        if (!safe) continue;
        if (!proxies.start({ ...at, y }, entries)) return false;
        announce(`${proxyName(proxies.current()!.owner)} prototype cargo descending. Freedom Force and Collective Corps parachute cells inbound. Cargo tracker is broadcasting.`);
        return true;
      }
    }
    environment.proxies.nextIn = 20; return false;
  }
  /** Separate full canopies, with both operators approaching from the same side. */
  function proxyCellPoints(at: CombatPlane, p: ProxyPoint) {
    const length = Math.max(1, Math.hypot(p.x-at.x,p.z-at.z));
    return [-3.5,3.5].map(offset => {
      const x=p.x-(p.z-at.z)/length*offset, z=p.z+(p.x-at.x)/length*offset;
      return {x,y:patrolGround(x,z),z};
    });
  }
  function proxyDropClear(p: CombatPlane) {
    const floor=patrolGround(p.x,p.z);
    return clearSpawn(p) && (!environment?.dropColumnClear || environment.dropColumnClear(p,floor)) &&
      [[0,0],[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]].every(([dx,dz]) => {
        const q={x:p.x+dx,z:p.z+dz};
        return clearSpawn(q) && Math.abs(patrolGround(q.x,q.z)-floor)<.45 &&
          !obstacles.some(o => q.x>=o.minX && q.x<=o.maxX && q.z>=o.minZ && q.z<=o.maxZ && (o.maxY??200)>floor+.5 && (o.minY??0)<floor+PARATROOPERS.height+8);
      });
  }
  let proxyFielded: string | undefined;
  function fieldProxyCells() {
    const op = proxies?.current(); if (!op || members.size + 4 > MAX_ARENA_ACTORS) return false;
    // Validate the entire insertion before adding anyone; never leave a partial cell behind.
    const points=PROXY_IDS.flatMap(faction=>proxyCellPoints(op.at,op.entries[faction]));
    if (points.some(p=>!proxyDropClear(p) || [...members.values()].some(m=>m.actor.alive && !m.reserve && Math.hypot(m.actor.x-p.x,m.actor.z-p.z)<2))) return false;
    for (const faction of PROXY_IDS) for (let slot=0;slot<2;slot++) {
      const roleId = faction === 'freedom-force' ? slot ? 'sniper' : 'assault' : slot ? 'assault' : 'tank';
      const role = getArenaRole(roleId)!;
      const at = proxyCellPoints(op.at,op.entries[faction])[slot];
      const entry = addMember(`${op.id}-${faction}-${slot}`, 'Proxy operator', 65, .45, FPS_WEAPONS, false, undefined, role)!;
      entry.role = role; entry.healthMax = 110;
      Object.assign(entry.actor, { bot:true, role:roleId, faction, proxyOperation:op.id });
      spawn(entry, {...at,y:patrolGround(at.x,at.z),yaw:Math.atan2(at.x-op.at.x,at.z-op.at.z)});
      entry.actor.y=at.y+PARATROOPERS.height+1.75; entry.actor.parachuting=true;
      entry.parachute={event:op.id,since:elapsed,floor:at.y};
      entry.actor.health=110; entry.actor.armor=65; entry.actor.rank=3;
      entry.actor.name = faction === 'freedom-force' ? slot ? 'FF Wayfinder' : 'FF Lancer' : slot ? 'CC Conductor' : 'CC Bastion';
      entry.temporary={event:op.id,from:elapsed}; entry.shieldUntil=0;
      entry.mission={x:op.at.x,z:op.at.z}; entry.actor.objective='Parachute insertion';
    }
    proxyFielded=op.id;
    return true;
  }
  /** Continue beyond the landing zone along a clear ground route, rather than vanishing there. */
  function proxyExitPoint(m: InternalActor, op: ProxyOperation) {
    const p=op.entries[m.actor.faction as ProxyId], heading=Math.atan2(p.z-op.at.z,p.x-op.at.x);
    for (const turn of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2]) {
      for (const radius of [90,65,40,20]) {
        const goal={x:p.x+Math.cos(heading+turn)*radius,z:p.z+Math.sin(heading+turn)*radius};
        const steps=Math.ceil(Math.hypot(goal.x-m.actor.x,goal.z-m.actor.z)/1.5);
        if (Array.from({length:steps+1},(_,i)=>({x:m.actor.x+(goal.x-m.actor.x)*i/steps,z:m.actor.z+(goal.z-m.actor.z)*i/steps})).every(q=>clearSpawn(q) && Math.abs(patrolGround(q.x,q.z)-p.y)<.6))
          return {...goal,y:patrolGround(goal.x,goal.z)};
      }
    }
    return {...p};
  }
  /** All players must lose sight of the whole body for a full second before cleanup. */
  function proxyOutOfSight(m: InternalActor) {
    const feet=m.heal?.feet ?? m.actor.y-(m.actor.prone?PRONE_EYE_HEIGHT:1.75);
    const seen=humansAlive().some(h=>{
      const dx=m.actor.x-h.actor.x,dz=m.actor.z-h.actor.z,d=Math.hypot(dx,dz);
      if (d<20) return true;
      // A generous 270-degree view also protects wide screens and peripheral glances.
      if (!h.actor.vehicle && (-Math.sin(h.actor.yaw)*dx-Math.cos(h.actor.yaw)*dz)/d<-.707) return false;
      return [0,.8,1.6].some(height=>lineClear(h.actor,{x:m.actor.x,y:feet+height,z:m.actor.z}));
    });
    if (seen) { m.proxyUnseenSince=undefined; return false; }
    m.proxyUnseenSince??=elapsed;
    return elapsed-m.proxyUnseenSince>=1;
  }
  function proxyAction(id: string, action: ProxyAction) {
    const entry = members.get(id), op = proxies?.current();
    if (!entry || !op || seatOf(vehicles,id)) return false;
    const delivery = action === 'deliver' ? facilities?.sites.find(site => facilityOperational(site, PLAYER_FACTION) &&
      Math.hypot(site.x-entry.actor.x,site.z-entry.actor.z)<=PROXY_RULES.reach && Math.abs(site.y-proxyParticipant(entry).feet)<2 &&
      lineClear(entry.actor,{x:site.x,y:site.y+1,z:site.z})) : undefined;
    if (action === 'deliver' && (!delivery || !facilities || facilities.supplies[PLAYER_FACTION] >= FACILITY_RULES.supplyCap && delivery.health === delivery.maxHealth && delivery.deployIn === 0)) return false;
    if (action !== 'deliver' && !lineClear(entry.actor,{...op.at,y:op.at.y+.7})) return false;
    if (!proxies!.action(id,action,proxyParticipants(),delivery)) return false;
    if (action === 'deliver' && facilities && delivery) {
      const added=Math.min(PROXY_RULES.supplies,FACILITY_RULES.supplyCap-facilities.supplies[PLAYER_FACTION]);
      facilities.supplies[PLAYER_FACTION]+=added; delivery.health=delivery.maxHealth; delivery.deployIn=0;
      op.outcome=`Delivered at ${delivery.name}: +${Math.floor(added)} Armed Forces supplies; equipment repaired and deployment ready.`;
    }
    syncProxyTargets(); announce(op.outcome); return true;
  }
  function stepProxies(dt: number) {
    if (!proxies) return;
    const oldOutcome = proxies.current()?.outcome;
    proxies.step(dt,proxyParticipants(),lineClear);
    let op = proxies.current();
    if (proxyAutomatic && (!op || op.phase === 'complete' && op.cargo!=='carried') && environment!.proxies!.nextIn<=0) startProxyOperation();
    op=proxies.current(); if (!op) return;
    if (proxyFielded!==op.id && (op.phase==='incoming' && op.remaining<=PARATROOPERS.descent || op.phase==='contested')) {
      if (!fieldProxyCells()) { op.cargo='resolved'; proxies.withdraw('Recovery insertion aborted: approach compromised.'); }
      else announce('Freedom Force and Collective Corps canopies sighted. Cells are descending to their marked landing zones.');
    }
    const local = [...members.values()].filter(m => m.actor.proxyOperation===op.id);
    for (const m of local) {
      const faction=m.actor.faction as ProxyId;
      const withdrawing=op.phase==='withdrawing'||op.phase==='complete';
      const hunted = [...members.values()].find(p => !p.actor.bot && p.actor.alive && op.targets[faction].includes(p.actor.id));
      if (withdrawing) m.proxyExit??=proxyExitPoint(m,op);
      const goal = withdrawing ? m.proxyExit! : hunted ? hunted.actor : op.at;
      m.mission={x:goal.x,z:goal.z,y:withdrawing?goal.y+1.75:hunted?goal.y:op.at.y+1.75};
      m.actor.objective=m.parachute?'Parachute insertion':withdrawing?'Withdraw':hunted?'Recover tracked cargo':'Recover prototype';
      if (Math.hypot(m.actor.x-op.at.x,m.actor.z-op.at.z)<25) m.proxyUnseenSince=undefined;
      if (withdrawing && m.actor.alive && !m.parachute && Math.hypot(m.actor.x-op.at.x,m.actor.z-op.at.z)>=25 && proxyOutOfSight(m)) { dismiss(m.actor.id); continue; }
      // Only soldiers who can see a nearby threatened player join this local dispute.
      if (hunted && !withdrawing && Math.hypot(m.actor.x-hunted.actor.x,m.actor.z-hunted.actor.z)<45) {
        for (const ally of members.values()) if (ally.actor.bot && ally.actor.alive && ally.actor.faction===PLAYER_FACTION &&
          Math.hypot(ally.actor.x-hunted.actor.x,ally.actor.z-hunted.actor.z)<18 && lineClear(ally.actor,m.actor)) proxies.target(faction,ally.actor.id);
      }
    }
    syncProxyTargets();
    if (op.outcome && op.outcome!==oldOutcome) announce(op.outcome);
  }
  /** The live part of an event is over: a crew silenced, a raider downed, a crate taken. */
  function endEvent(event: RunningEvent, outcome: CombatOutcome) {
    if (event.descriptor.ended !== undefined) return;
    event.descriptor.ended = elapsed; event.descriptor.outcome = outcome;
  }
  /**
   * Debug and scripted starts; `target` defaults to the first human. A
   * transport ignores `target` and plans its own drop, carrying whichever bots
   * are waiting (or nobody, when none are).
   */
  function triggerEvent(kind: string, target?: CombatPlane, heading = random() * Math.PI * 2) {
    if(teamArea) return null;
    if (kind === 'paratroopers') return dispatchParatroopers('mercenaries', true);
    if (kind === 'transport-sea') return dispatchNavalLanding('mercenaries', true);
    if (kind === 'transport-land' || kind === 'transport-air') return dispatchReinforcements(kind === 'transport-land' ? 'land' : 'air');
    const human = [...members.values()].find(m => !m.actor.bot && m.actor.alive)?.actor;
    const aim = target ?? (human ? { x: human.x, z: human.z } : null);
    if (!aim || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return null;
    return startEvent({ kind, seed: Math.floor(random() * 0xffffffff) >>> 0, target: aim, heading, intensity: 1 });
  }
  /** The hour and weather the host's screen shows. They change during a match, so the engine says so whenever they do. */
  function setConditions(now: Partial<BattleConditions>) { conditions = battleConditions(now); }
  function setCombatEvents(enabled: boolean) { directorEnabled = !!director && enabled; proxyAutomatic=enabled; }
  /** At most this many rounds resolve in one tick; the rest land on the next. */
  const BLASTS_PER_TICK = 8;
  /** Clouds on the ground this tick, and the height of the ground under each. */
  let liveClouds: { cloud: CloudPayload; ground: number; cause: string }[] = [];
  const cloudGround = new Map<string, number>();
  function stepEvents(dt: number) {
    if (director && directorEnabled) {
      const humans = [...members.values()].filter(m => !m.actor.bot && m.actor.alive && m.playing).map(m => ({ x: m.actor.x, z: m.actor.z }));
      // The hotter the fight, the sooner the next strike: contractors calling fire most, the forces' own support some.
      const tempo = factionHeat ? 1 + HEAT_PACE.mercenaries * factionHeat.surge('mercenaries') + HEAT_PACE['armed-forces'] * factionHeat.surge(PLAYER_FACTION) : 1;
      const directive = director.step({ now: elapsed, active: events.map(e => e.descriptor), humans, bounds, avoid: environment?.playerSpawn ? [environment.playerSpawn] : [],
        heat: [...heat.values()], places: validSpawns, tempo, enemyHeat: factionHeat ? Math.max(...factionHeat.snapshot().map(row => row.mercenaries)) : 0 });
      if (directive && !startEvent(directive)) director.refused(directive, elapsed);
    }
    if (environment?.reinforcements) {
      for (const faction of SQUAD_FACTIONS) if (faction === 'mercenaries' || factionHeat) { dispatchNavalLanding(faction); dispatchParatroopers(faction); dispatchReinforcements(undefined, faction); }
    }
    stepParatroopers();
    stepTransports(dt);
    let budget = BLASTS_PER_TICK;
    liveClouds = [];
    for (const event of events) {
      const age = elapsed - event.descriptor.start;
      if (isEliteEvent(event.descriptor.kind) && event.descriptor.ended === undefined && age >= ELITE_SQUAD.warning && !event.resolved.has(-1)) {
        event.resolved.add(-1);
        if (!fieldElite(event)) { endEvent(event, 'withdrawn'); announce('Elite insertion aborted · landing area compromised'); }
      }
      for (const payload of combatTimeline(event.descriptor)) {
        if (payload.type === 'cloud') {
          if (age < payload.from || age > payload.until) continue;
          const key = `${event.descriptor.id}/${payload.id}`;
          let ground = cloudGround.get(key);
          if (ground === undefined) { ground = groundHeight(payload.center.x, payload.center.z); cloudGround.set(key, ground); if (cloudGround.size > 64) cloudGround.delete(cloudGround.keys().next().value!); }
          liveClouds.push({ cloud: payload, ground, cause: event.name });
          continue;
        }
        if (budget <= 0) continue;
        if ((payload.type !== 'munition' && payload.type !== 'insert') || event.resolved.has(payload.id) || event.descriptor.start + payload.time > elapsed) continue;
        event.resolved.add(payload.id);
        if (payload.type === 'insert') { const t = transports.get(event.descriptor.id); if (t && !t.emergency && t.health > 0 && t.driverAlive) disembark(event.descriptor, payload.slot, payload.at); }
        else if (payload.blast) { budget--; blast(landing(payload), payload.blast, undefined, event.name); }
      }
    }
    cool(dt); stepGas(dt); stepCrates(dt); stepRaiders(dt); stepAircrew();
    for (let i = interests.length - 1; i >= 0; i--) if (interests[i].until < elapsed) interests.splice(i, 1);
    // A crew all down silences its event; a crew whose event has run its course pulls out.
    for (const event of events) {
      if (!event.crew) continue;
      const d = event.descriptor, crew = [...members.values()].filter(m => m.temporary?.event === d.id);
      if (d.ended === undefined && !crew.some(m => m.actor.alive)) { endEvent(event, 'silenced'); announce(`${event.crew} silenced`); }
      const presence = combatTimeline(d).find(p => p.type === 'presence');
      if (isEliteEvent(d.kind) && presence && elapsed - d.start > presence.until && d.ended === undefined) {
        endEvent(event, 'withdrawn'); announce(`${event.crew} withdrew`);
      }
      if (presence && elapsed - d.start > presence.until) for (const m of crew) if (m.actor.alive) dismiss(m.actor.id);
    }
    for (let i = events.length - 1; i >= 0; i--) if (combatPhase(events[i].descriptor, elapsed) === 'done') { const id = events[i].descriptor.id; clearTransport(id); raiders.delete(id); events.splice(i, 1); }
    for (const member of members.values()) {
      // A ride whose event is gone (a reset, a cap) will never arrive: wait for the next one.
      if (member.ride && !events.some(e => e.descriptor.id === member.ride!.event)) member.ride = undefined;
      if (member.temporary && !member.actor.proxyOperation && !events.some(e => e.descriptor.id === member.temporary!.event)) dismiss(member.actor.id);
    }
  }
  /** Gas wears through whoever stands in it, once however many clouds overlap there, and plates do not stop it. */
  function stepGas(dt: number) {
    if (!liveClouds.some(c => c.cloud.dps > 0)) return;
    for (const member of members.values()) {
      const { actor } = member; if (!actor.alive || seatOf(vehicles, actor.id)) continue;
      let worst: { dps: number; cause: string } | null = null;
      for (const { cloud, ground, cause } of liveClouds)
        if (cloud.dps > (worst?.dps ?? 0) && actor.y - ground < 6 && Math.hypot(actor.x - cloud.center.x, actor.z - cloud.center.z) < cloud.radius) worst = { dps: cloud.dps, cause };
      if (worst) hurtActor(member, worst.dps * dt, undefined, worst.cause, undefined, false, true);
    }
  }
  /** Whether smoke on the ground lies across the line from `a` to `b`. A cloud is a squat cylinder; a line over its top is clear. */
  function smokeBetween(a: ArenaPoint, b: ArenaPoint) {
    if(mistBetween(merlion?.state,a,b))return true;
    for (const area of grenadeSystem.areas()) {
      const e = area.effect; if (e.kind !== 'cloud' || e.blocksSight === false) continue;
      const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
      const t = length ? clamp(((area.point.x - a.x) * dx + (area.point.z - a.z) * dz) / length, 0, 1) : 0;
      const y = a.y + (b.y - a.y) * t;
      if (y >= area.point.y - .5 && y < area.point.y + 6 && Math.hypot(a.x + dx * t - area.point.x, a.z + dz * t - area.point.z) < e.radius) return true;
    }
    for (const { cloud, ground } of liveClouds) {
      const top = ground + 6; if (a.y > top && b.y > top) continue;
      const dx = b.x - a.x, dz = b.z - a.z, length = dx * dx + dz * dz;
      const t = length > 0 ? clamp(((cloud.center.x - a.x) * dx + (cloud.center.z - a.z) * dz) / length, 0, 1) : 0;
      if (Math.hypot(a.x + dx * t - cloud.center.x, a.z + dz * t - cloud.center.z) < cloud.radius * .85 && a.y + (b.y - a.y) * t < top) return true;
    }
    return false;
  }
  /** Landed supply crates nobody has taken yet. */
  function openCrates() {
    const open: { event: RunningEvent; crate: CratePayload }[] = [];
    for (const event of events) {
      if (event.descriptor.kind !== 'supply-drop' || event.descriptor.ended !== undefined) continue;
      const crate = combatTimeline(event.descriptor).find((p): p is CratePayload => p.type === 'crate'), age = elapsed - event.descriptor.start;
      if (crate && age >= crate.land && age <= crate.until) open.push({ event, crate });
    }
    return open;
  }
  /** A player who reaches a crate opens it; patrols who stand over it long enough carry it off. */
  function stepCrates(dt: number) {
    for (const { event, crate } of openCrates()) {
      const near = (m: InternalActor) => m.actor.alive && !seatOf(vehicles, m.actor.id) && Math.hypot(m.actor.x - crate.at.x, m.actor.z - crate.at.z) < SUPPLY.claim;
      const opener = [...members.values()].find(m => !m.actor.bot && near(m));
      if (opener) { endEvent(event, 'claimed'); event.descriptor.claimedBy = opener.actor.id; announce(`${opener.actor.name} opened the supply drop`); continue; }
      const held = [...members.values()].some(m => m.actor.bot && !m.temporary && near(m));
      event.securing = held ? (event.securing ?? 0) + dt : Math.max(0, (event.securing ?? 0) - dt * .5);
      if (event.securing >= SUPPLY.hold) { endEvent(event, 'secured'); announce('Enemy patrol secured the supply drop'); }
    }
  }
  /** The nearest thing a patrol with nobody in sight would make for, within reach: a crate on the ground, then a fresh wreck. */
  function lureFor(actor: ArenaPoint) {
    const near = (at: CombatPlane) => Math.hypot(at.x - actor.x, at.z - actor.z);
    const crate = openCrates().map(({ crate }) => crate.at).filter(at => near(at) < 150).sort((a, b) => near(a) - near(b))[0];
    return crate ?? interests.filter(at => near(at) < 150).sort((a, b) => near(a) - near(b))[0] ?? null;
  }
  /** Distance along a ray to a raider's hull, or Infinity. A helicopter is a body and a tail; a drone a small ball. */
  function raiderDistance(r: Raider, origin: ArenaPoint, ray: ArenaPoint) {
    if (r.health <= 0) return Infinity;
    if (r.kind === 'drone') return sphereDistance(origin, ray, { x: r.x, y: r.y, z: r.z }, .75);
    return transportRayDistance({ ...r, mode: 'air', visible: true, state: 'inbound' }, origin, ray);
  }
  function hurtRaider(r: Raider, damage: number, attacker?: InternalActor): ArenaShot {
    const event = events.find(e => e.descriptor.id === r.event), before = r.health;
    if (!(damage > 0) || before <= 0 || r.kind === 'gunship' && attacker && !hostile(attacker.actor, { bot: true, faction: event?.descriptor.faction ?? DEFAULT_BOT_FACTION })) return { ...EMPTY_SHOT };
    if (event?.streakOwner && attacker && !streaks?.enemy(attacker.actor, members.get(event.streakOwner)!.actor)) return { ...EMPTY_SHOT };
    r.health = Math.max(0, r.health - damage);
    const killed = before > 0 && r.health === 0;
    if (killed) {
      r.state = 'down'; r.aim = null; r.victim = undefined;
      // Shot down outranks breaking off: a raid already heading home that is brought down was downed.
      if (event) { endEvent(event, 'downed'); event.descriptor.outcome = 'downed'; }
      for (const crew of members.values()) if (crew.actor.transport === r.event && crew.actor.alive) hurtActor(crew, crew.actor.health + crew.actor.armor + 1, attacker, 'Helicopter destruction');
      announce(`${attacker?.actor.name ?? 'Fire support'} downed the ${r.kind === 'drone' ? 'drone' : 'raid helicopter'}`, attacker?.actor.id, undefined, attacker ? r.kind : undefined);
    } else if (r.kind === 'gunship' && r.health < r.maxHealth * .25 && event && event.descriptor.ended === undefined) {
      // Badly hit, it breaks off: its path turns for home from wherever it is.
      endEvent(event, 'withdrawn'); announce('Raid helicopter breaking off');
    }
    return { hitId: `raider-${r.event}`, killed, damage: Math.min(before, damage) };
  }
  /** A raider's round: whatever it meets first, a wall, a hull or a body. */
  /** A raider's round: nobody's, so it hits whoever it meets, credited to `cause`. */
  function raiderShot(origin: ArenaPoint, ray: ArenaPoint, damage: number, cause: string, shooter?: InternalActor) {
    // Its strikes look like a GPMG's: its damage is set low for balance, not because it is a small gun.
    send({ shooter, origin, direction: ray, ballistics: muzzleBallistics(RAID.muzzle), damage, cause, calibre: RAID.caliberMm, power: RAID.look }, 150);
  }
  /** One stretch of a shooterless round's flight, including rendered cover. */
  function strayShot(origin: ArenaPoint, ray: ArenaPoint, reach: number, damage: number, cause: string, calibre?: number): ArenaShot & { stopped: boolean } {
    let nearest = Math.min(reach, worldWallDistance(origin, ray, reach));
    const wallStops = nearest < reach;
    let hull: SharedVehicle | undefined, victim: InternalActor | undefined;
    for (const v of vehicles) { const d = vehicleRayDistance(v, origin, ray); if (d < nearest) { nearest = d; hull = v; } }
    for (const member of members.values()) {
      if (!member.actor.alive || member.reserve || seatOf(vehicles, member.actor.id)) continue;
      const d = actorRayDistance(origin, ray, member.actor); if (d < nearest) { nearest = d; victim = member; hull = undefined; }
    }
    let transport: Transport | undefined;
    for (const t of transports.values()) { const d = transportRayDistance(t, origin, ray); if (d < nearest) { nearest = d; transport = t; hull = undefined; victim = undefined; } }
    let equipment: FacilityState | undefined;
    for (const candidate of facilities?.sites ?? []) {
      const d = facilityRayDistance(candidate, origin, ray);
      if (d < nearest) { nearest = d; equipment = candidate; transport = undefined; hull = undefined; victim = undefined; }
    }
    if (equipment) { damageFacility(equipment, damage); return { ...EMPTY_SHOT, stopped: true }; }
    if (transport) { hurtTransport(transport, damage, undefined, cause); return { ...EMPTY_SHOT, stopped: true }; }
    if ((hull || victim) && !(damage > 0)) return { ...EMPTY_SHOT, stopped: true };
    if (hull) { damageHull(hull, damage * hullShare(hull.kind, calibre), undefined, cause); return { ...EMPTY_SHOT, stopped: true }; }
    if (victim) return { ...wound(victim, origin, ray, nearest, damage, undefined, cause, origin, calibre), stopped: true };
    return { ...EMPTY_SHOT, stopped: wallStops };
  }
  /** The nearest actor, player or patrol, a raider at `from` can see within `range`. Raiders belong to nobody. */
  function spot(from: ArenaPoint, range: number, ownCrew?: string, streakOwner?: string) {
    const owner = streakOwner ? members.get(streakOwner)?.actor : undefined;
    return [...members.values()].filter(m => (!streakOwner || owner && streaks?.enemy(owner, m.actor) && elapsed >= (m.shieldUntil ?? 0) && !preparingPlayers.has(m.actor.id)) && m.actor.alive && !m.reserve && (!ownCrew || m.actor.transport !== ownCrew && hostile(members.get(`${ownCrew}-pilot`)?.actor ?? { bot: true }, m.actor))).filter(m => !seatOf(vehicles, m.actor.id) && distance(from, m.actor) <= range && lineClear(from, chestOf(m.actor)))
      .sort((a, b) => distance(from, a.actor) - distance(from, b.actor))[0] ?? null;
  }
  function stepRaiders(dt: number) {
    for (const [id, r] of raiders) {
      const event = events.find(e => e.descriptor.id === id); if (!event) { raiders.delete(id); continue; }
      if (r.kind === 'gunship' && (r.state === 'landing' || r.state === 'landed')) {
        const ground = groundHeight(r.x, r.z); r.y = Math.max(ground, r.y - AIRCREW.descent * dt);
        if (r.y <= ground + .01) { if (r.state !== 'landed') r.until = elapsed + 15; r.state = 'landed'; evacuateAircrew(id, r); }
        syncAircrew(id, r, true); if (elapsed > r.until) { for (const m of members.values()) if (m.actor.transport === id) dismiss(m.actor.id); raiders.delete(id); }
        continue;
      }
      if (r.state === 'exploded' || r.state === 'wreck') { if (elapsed > r.until) raiders.delete(id); continue; }
      if (r.state === 'down') {
        // Out of the sky: what it was doing carries it on while it falls.
        r.vy -= 9.8 * dt; r.x += r.vx * dt; r.z += r.vz * dt; r.y += r.vy * dt; r.yaw += dt * (r.kind === 'gunship' ? 2.4 : 6);
        const ground = groundHeight(r.x, r.z);
        if (r.y <= ground + (r.kind === 'gunship' ? .5 : .2)) {
          r.y = ground + (r.kind === 'gunship' ? .5 : .2); r.state = 'wreck'; r.until = elapsed + (r.kind === 'gunship' ? 6 : 2);
          // Something came down: patrols with nothing better to do go and look.
          interests.push({ x: r.x, z: r.z, until: elapsed + WRECK_INTEREST }); warm(r, 3);
        }
        continue;
      }
      if (r.kind === 'gunship') stepGunship(r, event, dt); else stepDrone(r, event, dt);
    }
  }
  function stepGunship(r: Raider, event: RunningEvent, dt: number) {
    const d = event.descriptor, age = elapsed - d.start, orbit = combatTimeline(d).find((p): p is OrbitPayload => p.type === 'orbit');
    if (!orbit) { raiders.delete(d.id); return; }
    const pose = orbitPose(orbit, age, d.altitude ?? 40);
    if (dt > 0) { r.vx = (pose.x - r.x) / dt; r.vz = (pose.z - r.z) / dt; r.vy = 0; }
    Object.assign(r, { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw });
    if (age > orbit.gone) { for (const m of members.values()) if (m.actor.transport === r.event) dismiss(m.actor.id); raiders.delete(d.id); return; }
    syncAircrew(r.event, r, pose.visible);
    r.state = age < orbit.arrive ? 'inbound' : age <= orbit.leave ? 'orbit' : 'leaving';
    if (r.ammo === 0 && d.ended === undefined) endEvent(event, 'withdrawn');
    if (r.state !== 'orbit' || age < RAID.warning || r.ammo === 0) { r.aim = null; r.victim = undefined; return; }
    const gun = helicopterGunPoint(r);
    if (!r.victim) {
      if (elapsed < r.next) { r.aim = null; return; }
      const sighted = spot(gun, RAID.sight, r.event);
      if (!sighted) { r.next = elapsed + .5; r.aim = null; return; }
      const chest = chestOf(sighted.actor), side = random() * Math.PI * 2;
      // The walk-in starts a few metres off and its tracers creep onto them: that second is the warning.
      r.victim = sighted.actor.id; r.since = elapsed; r.fired = 0;
      r.walk = { x: chest.x + Math.cos(side) * 7, y: groundHeight(chest.x + Math.cos(side) * 7, chest.z + Math.sin(side) * 7), z: chest.z + Math.sin(side) * 7 };
    }
    const victim = members.get(r.victim), t = elapsed - r.since;
    if (!victim?.actor.alive || t > RAID.walkIn + RAID.burst) { r.victim = undefined; r.aim = null; r.next = elapsed + RAID.pause[0] + random() * (RAID.pause[1] - RAID.pause[0]); return; }
    const chest = chestOf(victim.actor), walk = r.walk ?? chest, k = Math.min(1, t / RAID.walkIn) * .85;
    r.aim = t < RAID.walkIn ? { x: walk.x + (chest.x - walk.x) * k, y: walk.y + (chest.y - walk.y) * k, z: walk.z + (chest.z - walk.z) * k } : chest;
    for (const due = Math.floor(t / RAID.rate) + 1; r.fired < due; r.fired++) {
      if (!(r.ammo! > 0)) break;
      r.ammo!--; r.shots++;
      // The walk-in rounds are real tracers but harmless: they warn, the burst after them kills.
      const line = helicopterGunRay(r, r.aim).direction, spread = RAID.spread;
      const ray = { x: line.x + (random() - .5) * spread, y: line.y + (random() - .5) * spread, z: line.z + (random() - .5) * spread }, norm = Math.hypot(ray.x, ray.y, ray.z);
      raiderShot(gun, { x: ray.x / norm, y: ray.y / norm, z: ray.z / norm }, t < RAID.walkIn ? 0 : RAID.round, event.name, members.get(`${r.event}-pilot`));
    }
  }
  function stepDrone(r: Raider, event: RunningEvent, dt: number) {
    const d = event.descriptor, age = elapsed - d.start, cruise = d.altitude ?? 40;
    const fly = (to: ArenaPoint, speed: number) => {
      const dx = to.x - r.x, dy = to.y - r.y, dz = to.z - r.z, l = Math.hypot(dx, dy, dz), step = Math.min(l, speed * dt);
      if (l > 1e-6) { r.vx = dx / l * speed; r.vy = dy / l * speed; r.vz = dz / l * speed; r.x += dx / l * step; r.y += dy / l * step; r.z += dz / l * step; if (Math.hypot(dx, dz) > .05) r.yaw = Math.atan2(-dx, -dz); }
    };
    const circle = (speed: number) => {
      const out = Math.hypot(r.x - d.target.x, r.z - d.target.z);
      if (out > DRONE.loiter + 3) { fly({ x: d.target.x, y: cruise, z: d.target.z }, DRONE.cruise); r.angle = Math.atan2(r.z - d.target.z, r.x - d.target.x); return; }
      r.angle += speed / DRONE.loiter * dt;
      fly({ x: d.target.x + Math.cos(r.angle) * DRONE.loiter, y: cruise, z: d.target.z + Math.sin(r.angle) * DRONE.loiter }, DRONE.cruise);
    };
    if (r.state === 'leaving') {
      const home = d.origin ?? d.target; fly({ x: home.x, y: cruise + 20, z: home.z }, DRONE.cruise);
      if (Math.hypot(r.x - home.x, r.z - home.z) < 3) raiders.delete(d.id);
      return;
    }
    if (r.state === 'cruise') {
      circle(DRONE.cruise); r.aim = null;
      if (age > DRONE.stay) { r.state = 'leaving'; endEvent(event, 'withdrawn'); return; }
      if (age >= (event.streakOwner ? 1 : DRONE.warning + 1.5) && elapsed >= r.next) {
        const sighted = spot(r, DRONE.sight, undefined, event.streakOwner);
        if (sighted) { r.state = 'lock'; r.victim = sighted.actor.id; r.since = elapsed; r.lost = 0; } else r.next = elapsed + .5;
      }
      return;
    }
    const victim = r.victim ? members.get(r.victim) : undefined;
    if (r.state === 'lock') {
      circle(DRONE.cruise * .35);
      if (!victim?.actor.alive || event.streakOwner && elapsed < (victim.shieldUntil ?? 0)) { r.state = 'cruise'; r.victim = undefined; r.next = elapsed + 1; return; }
      const chest = chestOf(victim.actor); r.aim = chest;
      r.lost = lineClear(r, chest) ? 0 : r.lost + dt;
      // Lose them for a second and it goes back to circling: breaking line of sight is the counter.
      if (r.lost > 1) { r.state = 'cruise'; r.victim = undefined; r.next = elapsed + 1.5; return; }
      if (elapsed - r.since >= (event.streakOwner ? 2 : DRONE.lock)) { r.state = 'dive'; r.walk = { x: chest.x, y: chest.y - .4, z: chest.z }; }
      return;
    }
    if (r.state !== 'dive') return;
    // It steers at its victim until it is close, then commits to where they were: a late sidestep can beat it.
    if (victim?.actor.alive && distance(r, chestOf(victim.actor)) > DRONE.commit) r.walk = { ...chestOf(victim.actor), y: chestOf(victim.actor).y - .4 };
    const dest = r.walk!, dx = dest.x - r.x, dy = dest.y - r.y, dz = dest.z - r.z, l = Math.hypot(dx, dy, dz) || 1;
    const ray = { x: dx / l, y: dy / l, z: dz / l }, step = DRONE.dive * dt;
    const struck = worldWallDistance(r, ray, step + .5);
    const near = [...members.values()].some(m => m.actor.alive && distance(r, chestOf(m.actor)) < 1.6);
    if (near || struck < step + .3 || l < step + .8) {
      const reach = Math.max(0, Math.min(l, struck - .3, step));
      const point = { x: r.x + ray.x * reach, y: r.y + ray.y * reach, z: r.z + ray.z * reach };
      Object.assign(r, point, { state: 'exploded', aim: null, until: elapsed + 1.5 });
      endEvent(event, 'detonated');
      blast(point, DRONE_BLAST, event.streakOwner ? members.get(event.streakOwner) : undefined, event.name, undefined, false, 0, !!event.streakOwner);
      return;
    }
    fly(dest, DRONE.dive); r.aim = dest;
  }
  /**
   * When each side may next send a ride, and when it last topped up. The gap
   * to the next top-up is read from heat each time it is checked, so a side
   * that heats up mid-wait sends its next ride sooner.
   */
  const topUpEvery = (faction: SquadFaction) => factionHeat ? factionHeat.topUpInterval(faction) : faction === PLAYER_FACTION ? Infinity : REINFORCEMENT_TOP_UP;
  const topUpDue = (faction: SquadFaction, last: number | null) => last === null && faction !== PLAYER_FACTION ? REINFORCEMENT_TOP_UP : (last ?? 0) + topUpEvery(faction);
  const dispatchClock = (): Record<SquadFaction, { next: number; last: number | null }> => ({ mercenaries: { next: 0, last: null }, 'armed-forces': { next: 0, last: null } });
  let clock = dispatchClock();
  const savedClocks = validReinforcementClocks(environment?.savedReinforcementClocks) ? environment!.savedReinforcementClocks : undefined;
  const reserveAt: Record<SquadFaction, number> = { mercenaries: savedClocks?.external.mercenaries ?? FACILITY_RULES.reserveSeconds, 'armed-forces': savedClocks?.external['armed-forces'] ?? FACILITY_RULES.reserveSeconds };
  const airborneAt: Record<SquadFaction, number> = { mercenaries: savedClocks?.airborne?.mercenaries ?? PARATROOPERS.interval, 'armed-forces': savedClocks?.airborne?.['armed-forces'] ?? PARATROOPERS.interval };
  const airborneMissions = new Map<string, { points: CombatPlane[] }>();
  const navalAt: Record<SquadFaction, number> = { mercenaries: savedClocks?.naval.mercenaries ?? NAVAL.interval, 'armed-forces': savedClocks?.naval['armed-forces'] ?? NAVAL.interval };
  function deploymentPoints(site: FacilitySite) {
    return Array.from({ length: environment?.battlefield ? 36 : 12 }, (_, i) => ({ x: site.deployment.x + Math.sin(i * Math.PI / 6) * (3.6 + Math.floor(i/12)*3.6), z: site.deployment.z + Math.cos(i * Math.PI / 6) * (3.6 + Math.floor(i/12)*3.6) }));
  }
  function respawnChoice(id: string) {
    let choice = respawnChoices.get(id);
    if (!choice) { choice = { selected: null, automatic: false }; respawnChoices.set(id, choice); }
    return choice;
  }
  function respawnPoint(entry: InternalActor, site: FacilityState, hostileDistance = 16) {
    if (!facilityOperational(site, entry.actor.faction)) return undefined;
    return deploymentPoints(site).find(p => clearSpawn(p) && [...members.values()].every(m =>
      m === entry || !m.actor.alive || m.reserve || m.actor.transport || Math.abs(floorAt(m.actor) - site.y) >= 2 ||
      Math.hypot(m.actor.x - p.x, m.actor.z - p.z) > (m.actor.faction === entry.actor.faction ? 1.5 : hostileDistance)));
  }
  function defaultRespawnPoint(entry: InternalActor) {
    const home = environment?.defaultPlayerSpawn ?? environment?.playerSpawn;
    if (!home || entry.actor.faction !== PLAYER_FACTION) return undefined;
    const candidates = [home, ...Array.from({ length: 36 }, (_, i) => ({
      x: home.x + Math.sin(i * Math.PI / 6) * (3.6 + Math.floor(i / 12) * 3.6),
      z: home.z + Math.cos(i * Math.PI / 6) * (3.6 + Math.floor(i / 12) * 3.6),
    }))];
    const point = candidates.find(p => clearSpawn(p) && (!swimmer?.isWater(p.x, p.z) || patrolGround(p.x, p.z) > .35) && [...members.values()].every(m =>
      m === entry || !m.actor.alive || m.reserve || m.actor.transport || Math.abs(floorAt(m.actor) - patrolGround(p.x, p.z)) >= 2 ||
      Math.hypot(m.actor.x - p.x, m.actor.z - p.z) > (m.actor.faction === entry.actor.faction ? 1.5 : 16)));
    return point ? { x: point.x, z: point.z, y: patrolGround(point.x, point.z), yaw: home.yaw ?? 0 } : undefined;
  }
  function playerRespawn(id: string): PlayerRespawnView | null {
    const entry = members.get(id);
    if (!facilities || !entry || entry.actor.bot) return null;
    const choice = respawnChoice(id);
    const zones = facilities.sites.filter(s => s.kind !== 'supply').map(site => {
      const available = !!respawnPoint(entry, site);
      return { id: site.id, name: site.name, x: site.deployment.x, y: site.y, z: site.deployment.z, available,
        reason: site.owner !== entry.actor.faction ? site.owner ? 'Enemy controlled' : 'Capture and build to deploy' :
          !site.health ? 'Equipment destroyed' : site.suppressed ? 'Deployment suppressed' : available ? '' : 'Landing zone blocked or unsafe' };
    });
    const home = environment?.defaultPlayerSpawn ?? environment?.playerSpawn;
    if (home && entry.actor.faction === PLAYER_FACTION) {
      const available = !!defaultRespawnPoint(entry);
      zones.push({ id: DEFAULT_RESPAWN_ZONE, name: 'Default spawn', x: home.x, y: patrolGround(home.x, home.z), z: home.z,
        available, reason: available ? '' : 'Default spawn blocked or unsafe' });
    }
    if (!zones.some(z => z.id === choice.selected && z.available)) choice.selected = null;
    return { zones, ...choice };
  }
  /** Allied structures and this side's designated entry are authority-owned. */
  function playerDeployments(id: string): DeploymentPoint[] {
    const entry = members.get(id);
    if (!entry || entry.actor.bot) return [];
    const authored = environment?.deployments ?? [];
    if (!facilities) return authored.map(p => ({ ...p, available: clearSpawn(p) }));
    const sites = facilities.sites;
    const defaults = environment?.playerSpawn;
    const points = authored.map(p => {
      const designated = !!defaults && p.id === 'entry' && Math.hypot(p.x - defaults.x, p.z - defaults.z) < .1;
      const allied = sites.some(site => site.kind !== 'supply' && facilityOperational(site, entry.actor.faction) && Math.hypot(p.x - site.deployment.x, p.z - site.deployment.z) <= FACILITY_RULES.presenceRadius);
      const available = (designated || allied) && clearSpawn(p) && [...members.values()].every(m =>
        m === entry || !m.actor.alive || m.reserve || m.actor.transport || Math.hypot(m.actor.x - p.x, m.actor.z - p.z) >= (m.actor.faction === entry.actor.faction ? 1.5 : 30));
      return { ...p, available, reason: available ? '' : designated || allied ? 'Landing zone blocked or unsafe' : 'Outside allied deployment zones' };
    });
    const zones = playerRespawn(id)!.zones;
    for (const site of sites.filter(s => s.kind !== 'supply')) {
      const zone = zones.find(z => z.id === site.id)!;
      const point = respawnPoint(entry, site, 30);
      points.push({ id: `facility:${site.id}`, name: site.name, x: point?.x ?? zone.x, y: site.y, z: point?.z ?? zone.z,
        yaw: site.deployment.yaw, pitch: 0, available: zone.available && !!point, reason: zone.available && !point ? 'Landing zone blocked or unsafe' : zone.reason });
    }
    return points;
  }
  function choosePlayerRespawn(id: string, zone: string) {
    const entry = members.get(id), view = playerRespawn(id);
    if (!entry || entry.actor.alive || finished || !view?.zones.some(z => z.id === zone && z.available)) return false;
    respawnChoice(id).selected = zone; return true;
  }
  function setPlayerAutoRespawn(id: string, automatic: boolean) {
    if (!playerRespawn(id) || finished || typeof automatic !== 'boolean') return false;
    respawnChoice(id).automatic = automatic; return true;
  }
  function respawnPlayer(entry: InternalActor) {
    const view = playerRespawn(entry.actor.id);
    if (!view) return;
    const available = view.zones.filter(z => z.available);
    const structures = available.filter(z => z.id !== DEFAULT_RESPAWN_ZONE);
    const automaticZones = structures.length ? structures : available;
    const safety = (zone: { x: number; z: number }) => Math.min(1000, ...[...members.values()]
      .filter(m => m.actor.alive && hostile(entry.actor, m.actor)).map(m => Math.hypot(m.actor.x - zone.x, m.actor.z - zone.z)));
    const selected = available.find(z => z.id === view.selected) ?? (view.automatic ? automaticZones.sort((a, b) => safety(b) - safety(a))[0] : undefined);
    if (selected?.id === DEFAULT_RESPAWN_ZONE) {
      const point = defaultRespawnPoint(entry);
      if (point) spawn(entry, point);
      return;
    }
    const site = selected && facilities?.sites.find(s => s.id === selected.id);
    const point = site && respawnPoint(entry, site);
    if (site && point) spawn(entry, { ...point, y: site.y, yaw: site.deployment.yaw });
  }
  function damageFacility(site: FacilityState, damage: number, side?: string) {
    const taken = facilities?.damage(site.id, damage, side) ?? 0;
    if (taken && site.health === 0) announce(`${site.name}: equipment destroyed. Deployment offline.`);
    return taken;
  }
  function facilityAction(id: string, site: string) {
    const actor = members.get(id);
    if (!facilities || !actor?.actor.alive || !actor.playing || finished || seatOf(vehicles, id)) return false;
    facilities.step(0, facilityPresence(), (a, b) => clearBlast(a, b, distance(a, b)));
    return facilities.request(site, id);
  }
  function facilityPresence() {
    return [...members.values()].filter(m => !m.reserve && !m.temporary && !m.parachute).map(m => ({ ...m.actor, ...(!m.actor.bot && m.weapons[m.actor.weapon]?.equipment ? { variant: m.weapons[m.actor.weapon].equipment!.variant, ...(m.weapons[m.actor.weapon].equipment!.skin ? { skin: m.weapons[m.actor.weapon].equipment!.skin } : {}) } : {}), ...(m.actor.armorPickup ? { armorPickup: { ...m.actor.armorPickup } } : {}), ...(m.actor.weaponPickup ? { weaponPickup: structuredClone(m.actor.weaponPickup) } : {}), playing: m.playing, feet: floorAt(m.actor) }));
  }
  function stepFacilities(dt: number) {
    if (!facilities) return;
    const before = new Map(facilities.sites.map(s => [s.id, { owner: s.owner, health: s.health, action: s.action?.kind }]));
    facilities.step(dt, facilityPresence(), (a, b) => clearBlast(a, b, distance(a, b)));
    for (const site of facilities.sites) {
      const old = before.get(site.id)!;
      if (site.owner !== old.owner || old.action && !site.action && site.health > old.health)
        announce(`${site.name}: ${getArenaFaction(site.owner ?? '')?.short ?? 'Neutral'} ${old.action === 'repair' ? 'repaired equipment' : 'secured the facility'}.`);
      if (site.kind !== 'command' || !facilityOperational(site) || site.deployIn > 0 || !site.owner) continue;
      const faction = site.owner;
      const all = [...members.values()], mine = all.filter(m => m.actor.bot && !m.temporary && m.actor.faction === faction);
      const waiting = mine.filter(m => !m.actor.alive && !m.ride && m.actor.respawnIn === 0);
      const room = Math.max(0, Math.min(population(faction) - mine.length, regularLimit - all.filter(m => m.actor.bot && !m.temporary).length));
      let deployed = 0, recruited = 0;
      for (const point of deploymentPoints(site)) {
        if (deployed >= 4 || !clearSpawn(point) || [...members.values()].some(m => m.actor.alive && Math.hypot(m.actor.x - point.x, m.actor.z - point.z) < (m.actor.faction === faction ? 1.5 : 16))) continue;
        const member = waiting.shift();
        if (!member && recruited >= room) break;
        if (!facilities.spend(faction, FACILITY_RULES.infantryCost)) break;
        const soldier = member ?? enlist(true, faction); if (!member) recruited++;
        spawn(soldier,{...point,y:groundHeight(point.x,point.z),yaw:site.deployment.yaw});
        soldier.home = factionHeat?.sectorAt(point.x, point.z)?.id; deployed++;
      }
      if (deployed) { site.deployIn = FACILITY_RULES.waveSeconds; announce(`${site.name}: ${deployed} reinforcements deployed.`); }
    }
  }
  let squadThink = 0;
  const squadObjectives = new Map<string, string>();
  const squadApproaches = new Map<string, { site: string; via?: ArenaPoint; until: number }>();
  let approachSerial = 0;
  function stepSquads(dt: number) {
    if ((!facilities && !sectorPatrols?.areas.length) || (squadThink -= dt) > 0) return;
    const sites=facilities?.sites??[];
    squadThink = 2;
    const groups = new Map<string, InternalActor[]>();
    for (const entry of members.values()) if (entry.actor.squad && entry.actor.alive && !entry.reserve && !entry.temporary) {
      const group = groups.get(entry.actor.squad) ?? []; group.push(entry); groups.set(entry.actor.squad, group);
    }
    const teams=[...groups].map(([id,group]) => ({ id, faction:group[0].actor.faction as SquadFaction,
      x:group.reduce((n,m)=>n+m.actor.x,0)/group.length,z:group.reduce((n,m)=>n+m.actor.z,0)/group.length,
      members:group.length,previous:squadObjectives.get(id),available:group.every(m=>!m.actor.vehicle&&!m.actor.transport&&!m.parachute&&(!m.order||m.order.until<=elapsed)) }));
    const director=sectorPatrols?.areas.length?sectorPatrols:undefined;
    director?.observe([...members.values()].filter(m=>m.actor.alive&&!m.reserve&&!m.actor.vehicle&&!m.actor.transport&&!m.parachute).map(m=>m.actor),elapsed);
    const duties=director?.allocate(teams,sites,elapsed);
    const assignments = assignBattlefieldFronts(teams.filter(t=>!duties?.has(t.id)), sites, {rearGuard:!director});
    const patrollers:InternalActor[]=[];
    const setDuty=(entry:InternalActor,duty:BattlefieldDuty,sector?:string)=>{
      const before=entry.actor.duty==='investigate'?'patrol':entry.actor.duty,after=duty==='investigate'?'patrol':duty;
      if(entry.actor.patrolSector!==sector || before!==after) {
        entry.investigation=undefined;entry.navigation=undefined;entry.assignment=undefined;
      }
      entry.actor.duty=duty;
      if(sector)entry.actor.patrolSector=sector;else delete entry.actor.patrolSector;
    };
    const postSlot=(entry:InternalActor,site:FacilityState,radius:number,angle:number)=>{
      const slot=Array.from({length:12},(_,i)=>({x:site.x+Math.sin(angle+i*Math.PI/6)*radius,z:site.z+Math.cos(angle+i*Math.PI/6)*radius})).find(clearSpawn);
      entry.mission=slot?{...slot,y:patrolGround(slot.x,slot.z)+1.75}:undefined;
    };
    if(director&&duties) {
      for(const [id,group] of groups) {
        const duty=duties.get(id);if(!duty)continue;
        const home=sites.find(s=>s.id===duty.homeCamp);
        const sentries=duty.kind==='camp-defense'?Math.min(2,Math.max(1,Math.floor(group.length/2))):0;
        if(sentries&&home)squadObjectives.set(id,home.id);else squadObjectives.delete(id);
        group.forEach((entry,i)=>{
          entry.assignment=undefined;entry.guardPatrol=undefined;
          if(i<sentries&&home) {
            setDuty(entry,'sentry');entry.actor.objective=home.id;
            const working=facilityActionFor(home,entry.actor.faction)!==null;
            postSlot(entry,home,working&&i===0?2.6:8+i*4,i*Math.PI+(working||home.contested?0:Math.floor(elapsed/35)*Math.PI/2));
            if(i===0)facilities?.request(home.id,entry.actor.id);
          } else {setDuty(entry,entry.actor.duty==='respond'?'respond':'patrol',duty.sector);delete entry.actor.objective;patrollers.push(entry);}
        });
      }
      const responders=new Map<string,FacilityState>();
      for(const faction of ['mercenaries','armed-forces'] as const) {
        const side=patrollers.filter(m=>m.actor.faction===faction),limit=Math.min(2,Math.floor(side.length/2));
        for(const site of sites.filter(s=>s.kind==='command'&&s.owner===faction&&(s.contested||s.health<s.maxHealth))) {
          for(const member of side.filter(m=>!responders.has(m.actor.id)&&distance(m.actor,{...site,y:site.y+1.75})<SECTOR_PATROL.respondRadius)
            .sort((a,b)=>Math.hypot(a.actor.x-site.x,a.actor.z-site.z)-Math.hypot(b.actor.x-site.x,b.actor.z-site.z))) {
            if(side.filter(m=>responders.has(m.actor.id)).length>=limit)break;
            responders.set(member.actor.id,site);
          }
        }
      }
      const covering=new Set<string>();
      for(const entry of patrollers) {
        const site=responders.get(entry.actor.id);
        if(site) {
          setDuty(entry,'respond',entry.actor.patrolSector);entry.investigation=undefined;entry.actor.objective=site.id;
          const ids=[...responders].filter(([,s])=>s.id===site.id).map(([id])=>id),index=ids.indexOf(entry.actor.id);
          const worker=facilityActionFor(site,entry.actor.faction)!==null&&(site.action?site.action.by===entry.actor.id:index===0);
          postSlot(entry,site,worker?2.6:10+index*2,index*Math.PI);facilities?.request(site.id,entry.actor.id);
        } else {
          setDuty(entry,'patrol',entry.actor.patrolSector);
          const point=director.goal({id:entry.actor.id,faction:entry.actor.faction as SquadFaction,sector:entry.actor.patrolSector!,x:entry.actor.x,z:entry.actor.z},elapsed);
          entry.mission=point?{...point,y:patrolGround(point.x,point.z)+1.75}:undefined;
          covering.add(entry.actor.id);
        }
      }
      director.sync(covering);
    }
    for (const [id, group] of groups) {
      if(duties?.has(id))continue;
      const site=sites.find(s=>s.id===assignments.get(id)); if (!site) continue;
      squadObjectives.set(id,site.id);
      const leader=group.find(m=>m.actor.id===site.action?.by && (!m.order || m.order.until<=elapsed)) ?? group.find(m=>!m.order || m.order.until<=elapsed) ?? group[0];
      const working = facilityActionFor(site, leader.actor.faction) !== null;
      let approach = squadApproaches.get(id);
      if (!approach || approach.site !== site.id) {
        const center = { x: group.reduce((n,m)=>n+m.actor.x,0)/group.length, z: group.reduce((n,m)=>n+m.actor.z,0)/group.length };
        const point = working && Math.abs(site.y-(bounds.groundHeight?.(site.x,site.z)??0))<.35 ? objectiveApproach(center, site, navigationAnchors, (approachSerial++ % 3) - 1, clearSpawn,
          [...squadApproaches.values()].flatMap(a=>a.via && a.until>elapsed?[a.via]:[])) : undefined;
        approach = { site: site.id, via: point ? {...point,y:patrolGround(point.x,point.z)+1.75} : undefined,
          until: elapsed + (point ? Math.hypot(center.x-point.x,center.z-point.z) / 2 + 20 : 0) };
        squadApproaches.set(id, approach);
      }
      group.forEach((entry,i)=> {
        if(director)setDuty(entry,'attack');
        entry.actor.objective=site.id;
        if (entry.assignment?.site !== site.id) { entry.assignment = {...approach}; entry.navigation=undefined; }
        const patrolling = site.kind==='command' && !working && !site.contested && (!entry.order || entry.order.until<=elapsed);
        const stops = patrolling ? site.camp?.patrol ?? commandPatrolStops(site,(x,z)=>clearSpawn({x,z}),patrolGround) : [];
        const patrol = patrolling ? guardPatrolGoal(entry.guardPatrol,site.id,stops,entry.actor,elapsed,i) : undefined;
        if(patrol) {
          entry.guardPatrol=patrol.state;
          entry.assignment.via=undefined;
          entry.mission={...patrol.goal,y:patrol.goal.y+1.75};
          return;
        }
        entry.guardPatrol=undefined;
        // One worker operates the cabinet; the rest cover a broad perimeter.
        // Quiet friendly posts rotate their patrol instead of camping the slot.
        const worker = working && entry === leader;
        const covering = working || site.contested;
        const radius = worker ? 2.6 : covering ? 8 + i * 2 : 14 + i * 3;
        const angle=i*Math.PI/2 + (covering ? 0 : Math.floor(elapsed/22)*Math.PI/2);
        const point={x:site.x+Math.sin(angle)*radius,z:site.z+Math.cos(angle)*radius};
        // Capture slots must be reachable at the objective's actual terrain height.
        const fallback=[radius,2.6].flatMap(r=>Array.from({length:12},(_,j)=>({x:site.x+Math.sin(angle+j*Math.PI/6)*r,z:site.z+Math.cos(angle+j*Math.PI/6)*r}))).find(p=>clearSitePoint(p,site));
        const slot=clearSitePoint(point,site)?point:fallback;
        entry.mission=slot?{...slot,y:(Math.abs(site.y-(bounds.groundHeight?.(site.x,site.z)??0))<.35?patrolGround(slot.x,slot.z):site.y)+1.75}:undefined;
      });
      if (!leader.order || leader.order.until<=elapsed) facilities?.request(site.id,leader.actor.id);
    }
  }
  /** Battlefield rosters stay fixed; heat still controls kit, events and reserve timing. */
  const population = (faction: SquadFaction) => environment?.battlefield ? BATTLEFIELD_POPULATIONS[environment.battlefield.size][faction]
    : factionHeat ? clamp(factionHeat.troops(faction), faction === 'mercenaries' ? count : 0, regularLimit)
    : faction === 'mercenaries' ? fixedPopulation : 0;

  /**
   * Books a transport for one side's bots waiting on one, at most one ride per
   * side on the road at a time, and fills its empty seats with recruits while
   * that side is below its headcount. With heat, the ride heads for the sector
   * that most needs troops. `force` sends one now, by road or air, waiting or not.
   */
  function dispatchReinforcements(force?: 'land' | 'air', faction: SquadFaction = 'mercenaries') {
    if ((environment?.navalSites?.length || environment?.paratroopers) && (elapsed < reserveAt[faction] || externalTransportActive(faction))) return null;
    // Posts and transports share the regular roster. Owning a working post must
    // not disable road/air arrivals; the external reserve clock bounds their rate.
    if (facilities && elapsed < reserveAt[faction]) return null;
    const mine = (m: InternalActor) => m.actor.bot && !m.temporary && m.actor.faction === faction, all = [...members.values()];
    const waiting = all.filter(m => mine(m) && !m.actor.alive && m.waiting !== undefined && !m.ride).sort((a, b) => a.waiting! - b.waiting!);
    const room = Math.max(0, Math.min(population(faction) - all.filter(mine).length, regularLimit - all.filter(m => m.actor.bot && !m.temporary).length));
    const state = clock[faction];
    if (!force) {
      // One transport per side on the road at a time, booked seats or not: a debug ride counts too.
      const onRoad = events.some(e => e.descriptor.kind.startsWith('transport') && (e.descriptor.faction ?? 'mercenaries') === faction && combatPhase(e.descriptor, elapsed) !== 'aftermath');
      if (elapsed < state.next || onRoad || all.some(m => mine(m) && m.ride)) return null;
      // A lone casualty waits a little for company; a garrison under strength is topped up on a slower clock.
      const due = waiting.length >= 2 || waiting.length === 1 && elapsed - waiting[0].waiting! >= REINFORCEMENT_WAIT || room > 0 && elapsed >= topUpDue(faction, state.last);
      if (!due) return null;
    }
    const humans = all.filter(m => !m.actor.bot && m.actor.alive).map(m => ({ x: m.actor.x, z: m.actor.z }));
    const view = { humans, bounds, clearRun, openSky };
    const needy = factionHeat?.neediest(faction, sector => all.filter(m => mine(m) && m.actor.alive && inside(m.actor, sector.bounds)).length);
    const local = needy ? validSpawns.filter(p => inside(p, needy.bounds)) : [];
    const hasPost = facilities?.sites.some(s => s.kind === 'command' && facilityOperational(s, faction));
    const reserveDrops = facilities && !hasPost ? [...validSpawns].sort((a, b) => Math.min(a.x - bounds.minX, bounds.maxX - a.x, a.z - bounds.minZ, bounds.maxZ - a.z) - Math.min(b.x - bounds.minX, bounds.maxX - b.x, b.z - bounds.minZ, bounds.maxZ - b.z)).slice(0, 6) : validSpawns;
    const plan = ((!facilities || hasPost) && local.length ? planTransport({ ...view, drops: local }, random, force) : null) ?? planTransport({ ...view, drops: reserveDrops }, random, force);
    const seats = plan ? REINFORCEMENT_SEATS[plan.kind === 'transport-land' ? 'land' : 'air'] : 0;
    const troops = waiting.slice(0, seats), recruits = Math.min(room, seats - troops.length, Math.max(0, MAX_ARENA_ACTORS - members.size - 1));
    const descriptor = plan && startEvent({ ...plan, seed: Math.floor(random() * 0xffffffff) >>> 0, intensity: 1, troops: Math.max(1, troops.length + recruits), ...(faction === PLAYER_FACTION ? { faction } : {}) });
    if (!descriptor) { state.next = elapsed + 5; return null; }
    for (let i = 0; i < recruits; i++) troops.push(enlist(true, faction));
    const home = factionHeat?.sectorAt(descriptor.target.x, descriptor.target.z)?.id;
    troops.forEach((member, slot) => { member.ride = { event: descriptor.id, slot }; if (home) member.home = home; });
    transports.get(descriptor.id)!.passengers = troops.length;
    state.last = elapsed;
    if (facilities || environment?.navalSites?.length || environment?.paratroopers) reserveAt[faction] = elapsed + FACILITY_RULES.reserveSeconds;
    return descriptor;
  }
  function externalTransportActive(faction: SquadFaction) {
    return events.some(e => e.descriptor.kind === 'paratroopers' && (e.descriptor.faction ?? 'mercenaries') === faction && airborneMissions.has(e.descriptor.id)) || [...transports.values()].some(t => transportFaction(t) === faction && t.state !== 'departed' && t.health > 0);
  }
  /** Dry, ground-level support and a full canopy-sized open descent column. */
  function clearDrop(p: CombatPlane) {
    if (!clearSpawn(p)) return false;
    const floor = traversal?.supportHeight(p.x, p.z, (bounds.groundHeight?.(p.x,p.z)??0)+.6, .4, 1.8) ?? 0;
    if (environment?.dropColumnClear && !environment.dropColumnClear(p, floor)) return false;
    if (Math.abs(floor) > .45 || traversal && !traversal.canOccupy(p.x, floor, p.z, .5, 1.8)) return false;
    for (const [dx, dz] of [[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) {
      if (!clearSpawn({ x: p.x + dx, z: p.z + dz }) || Math.abs(groundHeight(p.x + dx, p.z + dz) - floor) > .45) return false;
    }
    return true;
  }
  function dispatchParatroopers(faction: SquadFaction, force = false) {
    if (!environment?.paratroopers || !environment.reinforcements || externalTransportActive(faction) ||
      !force && (elapsed < airborneAt[faction] || elapsed < reserveAt[faction])) return null;
    const all = [...members.values()], mine = all.filter(m => m.actor.bot && !m.temporary && m.actor.faction === faction);
    const waiting = mine.filter(m => !m.actor.alive && m.actor.respawnIn === 0 && m.waiting !== undefined && !m.ride).sort((a, b) => a.waiting! - b.waiting!);
    const room = Math.max(0, Math.min(population(faction) - mine.length, regularLimit - all.filter(m => m.actor.bot && !m.temporary).length, MAX_ARENA_ACTORS - members.size));
    const count = Math.min(PARATROOPERS.seats, waiting.length + room);
    if (!count) return null;
    const protectedPoints = [...(environment.playerSpawn ? [environment.playerSpawn] : []), ...(environment.deployments ?? [])];
    const target = planParatroopers(validSpawns, all.filter(m => !m.actor.bot && m.actor.alive).map(m => m.actor), protectedPoints,
      p => clearDrop(p) && ![...airborneMissions.values()].some(mission => mission.points.some(at => Math.hypot(at.x - p.x, at.z - p.z) < 9)) && !all.some(m => m.actor.alive && !m.reserve && Math.hypot(m.actor.x - p.x, m.actor.z - p.z) < 2));
    if (!target) { if (!force) airborneAt[faction] = elapsed + PARATROOPERS.retry; return null; }
    const descriptor = startEvent({ kind: 'paratroopers', seed: Math.floor(random() * 0xffffffff) >>> 0, target, heading: 0, intensity: 1, troops: count, faction });
    if (!descriptor) return null;
    const troops = waiting.slice(0, count);
    while (troops.length < count) troops.push(enlist(true, faction));
    troops.forEach((m, slot) => { m.ride = { event: descriptor.id, slot }; });
    airborneMissions.set(descriptor.id, { points: dropPoints(target) });
    airborneAt[faction] = elapsed + PARATROOPERS.interval; reserveAt[faction] = elapsed + PARATROOPERS.externalGap;
    announce(`${getArenaFaction(faction)?.short ?? faction}: paratroopers inbound · ${troops.length} troops · drop in ${PARATROOPERS.warning}s`);
    return descriptor;
  }
  function stepParatroopers() {
    for (const [id, mission] of airborneMissions) {
      const event = events.find(e => e.descriptor.id === id)?.descriptor;
      if (!event) { airborneMissions.delete(id); continue; }
      for (const m of members.values()) {
        if (m.ride?.event !== id) continue;
        const slot = m.ride.slot, p = mission.points[slot];
        if (elapsed < event.start + PARATROOPERS.warning + slot * PARATROOPERS.spacing) continue;
        if (!clearDrop(p)) { m.ride = undefined; m.waiting = elapsed; continue; }
        const floor = traversal?.supportHeight(p.x, p.z, (bounds.groundHeight?.(p.x,p.z)??0)+.6, .4, 1.8) ?? 0;
        spawn(m); m.shieldUntil = 0;
        Object.assign(m.actor, p, { y: floor + PARATROOPERS.height + 1.75, parachuting: true });
        m.parachute = { event: id, since: elapsed, floor };
      }
      if (![...members.values()].some(m => m.ride?.event === id || m.actor.alive && m.parachute?.event === id)) airborneMissions.delete(id);
    }
  }
  function stepParachute(m: InternalActor) {
    const drop = m.parachute!, k = Math.min(1, (elapsed - drop.since) / (drop.seconds ?? PARATROOPERS.descent));
    m.actor.y = drop.floor + (drop.height ?? PARATROOPERS.height) * (1 - k) + 1.75;
    if (k < 1) return;
    m.parachute = undefined; delete m.actor.parachuting;
    if (m === boss?.entry) { bossLanded(); return; }
    if (!(m.actor.proxyOperation ? proxyDropClear(m.actor) : clearDrop(m.actor)) || [...members.values()].some(other => other !== m && other.actor.alive && !other.reserve && Math.abs(other.actor.y - m.actor.y) < 2 && Math.hypot(other.actor.x - m.actor.x, other.actor.z - m.actor.z) < 1)) {
      hurtActor(m, 1000, undefined, 'Blocked parachute landing', m.actor, true, true); return;
    }
    reportIn(m, 0, 1);
  }
  function dispatchNavalLanding(faction: SquadFaction, force = false) {
    const sites = environment?.navalSites;
    if (!environment || !sites?.length || !environment.reinforcements || !force && (elapsed < navalAt[faction] || elapsed < reserveAt[faction]) || externalTransportActive(faction)) return null;
    const all = [...members.values()], mine = all.filter(m => m.actor.bot && !m.temporary && m.actor.faction === faction);
    const waiting = mine.filter(m => !m.actor.alive && m.actor.respawnIn === 0 && m.waiting !== undefined && !m.ride).sort((a, b) => a.waiting! - b.waiting!);
    const room = Math.max(0, Math.min(population(faction) - mine.length, regularLimit - all.filter(m => m.actor.bot && !m.temporary).length, MAX_ARENA_ACTORS - members.size - 1));
    const count = Math.min(NAVAL.seats, waiting.length + room);
    if (!count) return null;
    const humans = all.filter(m => !m.actor.bot && m.actor.alive).map(m => m.actor);
    const busy = new Set([...transports.values()].filter(t => t.sea && t.state !== 'departed').map(t => t.sea!.site.id));
    const protectedPoints = [...(environment.playerSpawn ? [environment.playerSpawn] : []), ...(environment.deployments ?? [])];
    const clearDry = (p: CombatPlane) => clearSpawn(p) && !all.some(m => m.actor.alive && !m.reserve && !m.actor.transport && Math.hypot(m.actor.x - p.x, m.actor.z - p.z) < 1.2);
    const site = planNavalLanding(sites, faction, humans, busy, clearDry, protectedPoints);
    if (!site) { if (!force) navalAt[faction] = elapsed + NAVAL.retry; return null; }
    const descriptor = startEvent({ kind: 'transport-sea', seed: Math.floor(random() * 0xffffffff) >>> 0, target: site.berth, heading: 0, intensity: 1,
      troops: count, faction, landing: site.id, origin: site.entry, altitude: site.waterY });
    if (!descriptor) { if (!force) navalAt[faction] = elapsed + NAVAL.retry; return null; }
    const troops = waiting.slice(0, count);
    while (troops.length < count) troops.push(enlist(true, faction));
    troops.forEach((m, slot) => { m.ride = { event: descriptor.id, slot }; });
    transports.get(descriptor.id)!.passengers = troops.length;
    navalAt[faction] = elapsed + NAVAL.interval; reserveAt[faction] = elapsed + NAVAL.externalGap;
    announce(`${getArenaFaction(faction)?.short ?? faction}: landing craft inbound · ${site.name} · ${troops.length} troops · ETA ${NAVAL.approach + NAVAL.rampSeconds}s`);
    return descriptor;
  }
  function releaseSeaPassengers(t: Transport) {
    for (const m of transportPassengers(t)) { m.ride = undefined; m.waiting = elapsed; }
    t.passengers = 0;
  }
  function stepSeaTransport(t: Transport, d: CombatEventDescriptor, age: number) {
    const sea = t.sea!, site = sea.site;
    if (t.health <= 0) { t.ramp = 0; return; }
    const atBeach = Math.hypot(t.x - site.berth.x, t.z - site.berth.z) < .2;
    if (t.emergency && !atBeach) {
      // No safe emergency exit offshore. The surviving manifest withdraws to reserve after a bounded wait.
      if (age >= t.payload.leave) { releaseSeaPassengers(t); t.visible = false; t.state = 'departed'; }
      return;
    }
    if (sea.departing !== undefined) {
      const k = Math.min(1, (age - sea.departing) / NAVAL.exitSeconds);
      t.ramp = Math.max(0, 1 - k * 6); t.x = site.berth.x + (site.entry.x - site.berth.x) * k * k;
      t.z = site.berth.z + (site.entry.z - site.berth.z) * k * k; t.state = k >= 1 ? 'departed' : 'leaving'; t.visible = k < 1;
      if (k >= 1) releaseSeaPassengers(t);
      return;
    }
    if (age < NAVAL.approach) {
      const pose = transportPose(t.payload, age); Object.assign(t, { x: pose.x, z: pose.z, yaw: pose.yaw, y: site.waterY, visible: pose.visible, state: 'inbound' }); return;
    }
    t.x = site.berth.x; t.z = site.berth.z; t.y = site.waterY; t.visible = true;
    t.ramp = Math.min(1, (age - NAVAL.approach) / NAVAL.rampSeconds);
    if (!t.emergency) t.state = t.ramp < 1 ? 'ramping' : 'unloading';
    const passengers = transportPassengers(t); t.passengers = passengers.length;
    if (t.ramp < 1 || elapsed < t.nextExit) return;
    if (passengers.length && age < t.payload.depart) {
      const clear = clearSpawn(site.ramp.to) && ![...members.values()].some(m => m.actor.alive && !m.reserve && !m.actor.transport &&
        Math.abs(m.actor.x - site.ramp.to.x) < 1.2 && m.actor.z >= site.ramp.to.z - 1.2 && m.actor.z <= site.ramp.from.z + 1.2);
      if (!clear) { sea.blocked ??= age; if (age - sea.blocked < NAVAL.hold) return; }
      else {
        sea.blocked = undefined;
        const m = passengers[0], slot = m.ride!.slot;
        spawn(m); m.shieldUntil = 0;
        const point = navalRampPoint(site, 0); Object.assign(m.actor, point, { y: point.y + 1.75, ground: point.y, yaw: 0 });
        m.navalTransit = { site, event: t.event, since: elapsed }; m.evacuating = { ...site.rally, until: elapsed + 12 };
        m.home = factionHeat?.sectorAt(site.rally.x, site.rally.z)?.id;
        reportIn(m, slot, d.troops ?? 1); t.passengers = transportPassengers(t).length; t.nextExit = elapsed + 1; return;
      }
    }
    // Let the last soldier finish crossing before raising the ramp.
    if ([...members.values()].some(m => m.actor.alive && m.navalTransit?.event === t.event)) return;
    releaseSeaPassengers(t);
    if (t.driverAlive) { sea.departing = age; t.state = 'leaving'; }
    else if (age >= t.payload.leave) { t.visible = false; t.state = 'departed'; }
  }
  function stepNavalTransit(entry: InternalActor) {
    const transit = entry.navalTransit!;
    const t = transports.get(transit.event), progress = Math.min(1, (elapsed - transit.since) / .95);
    if (!t || t.health <= 0) {
      if (entry.actor.z > transit.site.water.minZ - .5) hurtActor(entry, entry.actor.health + entry.actor.armor + 1, undefined, 'Landing craft destruction');
      delete entry.actor.ground; entry.navalTransit = undefined; return;
    }
    const point = navalRampPoint(transit.site, progress);
    Object.assign(entry.actor, point, { y: point.y + 1.75, ground: point.y, yaw: 0 });
    if (progress >= 1) { entry.navalTransit = undefined; delete entry.actor.ground; }
  }
  /** A waiting bot steps off its transport at `at`, or at the drop if that spot is blocked. */
  function disembark(event: CombatEventDescriptor, slot: number, at: CombatPlane) {
    const member = [...members.values()].find(m => m.ride?.event === event.id && m.ride.slot === slot);
    if (!member || member.actor.alive) return;
    spawn(member);
    const point = clearSpawn(at) ? at : event.target;
    const human = [...members.values()].filter(m => !m.actor.bot && m.actor.alive).sort((a, b) => distance(a.actor, member.actor) - distance(b.actor, member.actor))[0]?.actor;
    Object.assign(member.actor, { x: point.x, z: point.z, yaw: human ? Math.atan2(-(human.x - point.x), -(human.z - point.z)) : event.heading });
    const t = transports.get(event.id); if (t) t.passengers = transportPassengers(t).length;
    reportIn(member, slot, event.troops ?? 1);
  }
  /** Solids a truck would hit: what vehicles already drive against, curbs aside. */
  const truckSolids = vehicleGround.filter(o => (o.maxY ?? 200) > .15);
  /** How far a truck can drive from `from` along `direction` before it is stopped, sampled in short steps. */
  function clearRun(from: CombatPlane, direction: CombatPlane, limit: number) {
    const end = { x: from.x + direction.x * limit, z: from.z + direction.z * limit }, pad = 2;
    const near = truckSolids.filter(o => o.maxX >= Math.min(from.x, end.x) - pad && o.minX <= Math.max(from.x, end.x) + pad &&
      o.maxZ >= Math.min(from.z, end.z) - pad && o.minZ <= Math.max(from.z, end.z) + pad);
    let at = { x: from.x, z: from.z };
    for (let travelled = 0; travelled < limit; travelled += 2.5) {
      const step = Math.min(2.5, limit - travelled), next = move(at, direction.x * step, direction.z * step, 1.3, near);
      if (Math.hypot(next.x - at.x - direction.x * step, next.z - at.z - direction.z * step) > .2) return travelled;
      at = next;
    }
    return limit;
  }
  /** Nothing overhead for a helicopter to hover under. */
  function openSky(at: CombatPlane) {
    const origin = { x: at.x, y: 2, z: at.z }, up = { x: 0, y: 1, z: 0 };
    return worldWallDistance(origin, up, 70) >= 69;
  }
  /** Which way out of the nearest live danger area, or null when standing clear of all of them. A supply drop's ring is no danger. */
  function dangerExit(actor: ArenaPoint) {
    for (const e of streaks?.effects ?? []) if (e.kind === 'strike' || e.kind === 'barrage') {
      // A barrage is a row of zones; the shells already down are no longer a reason to move.
      for (const zone of e.kind === 'strike' ? [e] : barragePoints(e).slice(e.shots)) {
        const dx = actor.x - zone.x, dz = actor.z - zone.z, d = Math.hypot(dx, dz);
        if (d < (e.kind === 'strike' ? BOT_STRIKE.radius : BARRAGE.radius) + 2 && !roofed(actor)) return d > .01 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
      }
    }
    for (const r of raiders.values()) if (r.kind === 'drone' && (r.state === 'lock' || r.state === 'dive') && r.victim === (actor as ArenaActor).id) {
      const dx = actor.x - r.x, dz = actor.z - r.z, d = Math.hypot(dx, dz);
      if (d > .01) return { x: -dz / d, z: dx / d };
    }
    for (const danger of [...grenadeSystem.dangers(), ...liveProps?.dangers(elapsed) ?? []]) {
      const dx = actor.x - danger.point.x, dz = actor.z - danger.point.z, d = Math.hypot(dx, dz);
      if (d < danger.radius + 1 && Math.abs(actor.y - danger.point.y) < 8) return d > .01 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
    }
    for (const event of events) {
      if (!getCombatEvent(event.descriptor.kind)?.hazard || !['warning', 'active'].includes(combatPhase(event.descriptor, elapsed))) continue;
      const age = elapsed - event.descriptor.start;
      for (const payload of combatTimeline(event.descriptor)) {
        if (payload.type !== 'marker' || age < payload.from || age > payload.until) continue;
        const dx = actor.x - payload.center.x, dz = actor.z - payload.center.z, d = Math.hypot(dx, dz);
        if (d < payload.radius + 2) {
          if (event.descriptor.kind === 'artillery-creeping') {
            // Leave the whole corridor sideways instead of fleeing along it into the next salvo.
            const x = -Math.cos(event.descriptor.heading), z = Math.sin(event.descriptor.heading);
            const side = (actor.x - event.descriptor.target.x) * x + (actor.z - event.descriptor.target.z) * z < 0 ? -1 : 1;
            return { x: x * side, z: z * side };
          }
          return d > .01 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
        }
      }
    }
    for (const marker of levolution?.markers(elapsed) ?? []) {
      const dx = actor.x - marker.center.x, dz = actor.z - marker.center.z, d = Math.hypot(dx, dz);
      if (d < marker.radius + 2) return d > .01 ? { x: dx / d, z: dz / d } : { x: 1, z: 0 };
    }
    return null;
  }
  function vehicleEnemy(entry: InternalActor, v: SharedVehicle) {
    if(arenaConditionModifiers(entry.actor.conditions).dazed)return undefined;
    const from = { x: v.x, y: v.y + 2.55, z: v.z };
    return [...members.values()].filter(m => m.actor.alive && hostile(entry.actor, m.actor) && distance(from, m.actor) < WORLD_VEHICLES.combatRange &&
      clearBlast(from, chestOf(m.actor), distance(from, chestOf(m.actor))) && !smokeBetween(from, m.actor))
      .sort((a, b) => distance(from, a.actor) - distance(from, b.actor))[0];
  }
  function crewCandidates(driver: InternalActor, v: SharedVehicle) {
    return [...members.values()].filter(m => m !== driver && m.actor.bot && m.actor.alive && m.actor.faction === driver.actor.faction &&
      !m.anchor && !m.temporary && !m.heal && !(m.order && m.order.until > elapsed) && !seatOf(vehicles, m.actor.id) &&
      m.actor.y < 2.1 && m.actor.y > 0 && m.actor.health >= m.healthMax * .5 && elapsed >= (m.vehicleBoardAfter ?? 0) &&
      distance(m.actor, v) <= WORLD_VEHICLES.crewRange && !dangerExit(m.actor))
      .sort((a, b) => distance(a.actor, v) - distance(b.actor, v));
  }
  const airObstacles = () => [...(vehicleOptions?.flightObstacles ?? obstacles.map(o=>({...o,minY:o.minY??0,maxY:o.maxY??2.5}))),
    ...vehicles.filter(v=>v.kind!=='helicopter'&&!v.despawned).map(v=>({...vehicleBounds(v),minY:v.y,maxY:v.y+2.7}))];
  function eligibleAircrew(m: InternalActor, pilot: InternalActor, v: SharedVehicle) {
    return m.actor.bot && m.actor.alive && !m.reserve && !m.temporary && !m.anchor && !m.heal &&
      m.actor.faction===pilot.actor.faction && m.actor.squad===pilot.actor.squad &&
      m.actor.duty!=='sentry' && !m.actor.patrolSector && !(m.order&&m.order.until>elapsed) &&
      m.actor.health>=m.healthMax*.5 && !dangerExit(m.actor) && elapsed>=(m.vehicleBoardAfter??0) &&
      (m.actor.vehicle===v.kind || !m.actor.vehicle && distance(m.actor,v)<WORLD_VEHICLES.crewRange);
  }
  function wantsHelicopter(entry: InternalActor, v: SharedVehicle) {
    if (airSortie) return airSortie.mission.phase==='boarding' &&
      (entry.actor.id===airSortie.pilot || !!v.occupants[0] && airSortie.mission.reservations.some(r=>r.id===entry.actor.id));
    if (v.occupants[0] || !eligibleAircrew(entry,entry,v) || distance(entry.actor,v)>WORLD_VEHICLES.boardRange) return false;
    const key=entry.actor.squad??entry.actor.id;
    if (elapsed<(airDecisionAt.get(key)??0)) return false;
    const group=[entry,...crewCandidates(entry,v).filter(m=>eligibleAircrew(m,entry,v))].slice(0,4);
    if (group.some(m=>m.actor.id.localeCompare(entry.actor.id)<0)) return false;
    airDecisionAt.set(key,elapsed+HELICOPTER_AI.decisionSeconds);
    const objective=facilities?.sites.find(s=>s.id===entry.actor.objective) ?? entry.mission;
    if (!objective) return false;
    const nearby=[...members.values()].filter(m=>m.actor.alive&&!m.reserve&&distance(m.actor,{...objective,y:('y' in objective?objective.y:0)??0})<90);
    const enemies=nearby.filter(m=>hostile(entry.actor,m.actor));
    const ground=nearby.filter(m=>m.actor.faction===entry.actor.faction&&!m.actor.vehicle&&!m.actor.transport&&!group.includes(m)).length;
    const solids=airObstacles();
    const home={x:v.x,y:v.y,z:v.z};
    const landing=validSpawns.filter(p=>Math.hypot(p.x-objective.x,p.z-objective.z)<65 && Math.hypot(p.x-v.x,p.z-v.z)>=55 &&
      enemies.every(m=>Math.hypot(m.actor.x-p.x,m.actor.z-p.z)>30) &&
      clearVehicleSpawn('helicopter',{...p,yaw:0},vehicleGround,solids,bounds) &&
      [[0,0],[5,0],[-5,0],[0,5],[0,-5]].every(([dx,dz])=>clearSpawn({x:p.x+dx,z:p.z+dz})))
      .sort((a,b)=>Math.hypot(a.x-objective.x,a.z-objective.z)-Math.hypot(b.x-objective.x,b.z-objective.z))
      .map(p=>planAirRoute(home,{...p,y:groundHeight(p.x,p.z)+.13},solids,bounds)).find(Boolean);
    let support: ReturnType<typeof planAirRoute> = null;
    if (enemies.length && v.ammo>0) for (const height of [22,36,54]) {
      const stations=Array.from({length:8},(_,n)=>{const angle=n*Math.PI/4;return {x:objective.x+Math.sin(angle)*55,z:objective.z+Math.cos(angle)*55,y:Math.max(0,('y' in objective?objective.y:0)??0)+height};})
        .sort((a,b)=>distance(a,home)-distance(b,home));
      for (const p of stations) {
        if (!enemies.some(m=>distance(p,m.actor)<WORLD_VEHICLES.combatRange && lineClear(p,chestOf(m.actor)))) continue;
        support=planAirRoute(home,p,solids,bounds); if(support)break;
      }
      if(support)break;
    }
    const airCoverage=[...raiders.values()].filter(r=>r.kind==='gunship'&&r.health>0&&distance(r,{...objective,y:0})<160&&events.some(e=>e.descriptor.id===r.event&&(e.descriptor.faction??DEFAULT_BOT_FACTION)===entry.actor.faction)).length;
    const role=chooseAirMission({ground,groundNeeded:Math.max(4,enemies.length*.7),pressure:Math.min(1,enemies.length/6),airCoverage,
      distance:Math.hypot(objective.x-v.x,objective.z-v.z),passengers:group.length-1,transportClear:!!landing,supportClear:!!support},aviationRandom());
    const route=role==='transport'?landing:role==='support'?support:null;
    if (!route || role==='infantry') return false;
    const mission=createHelicopterMission(role,'id' in objective?String(objective.id):'squad-objective',route,elapsed,
      group.slice(1).map(m=>({id:m.actor.id,distance:distance(m.actor,v),progressAt:elapsed})));
    airSortie={pilot:entry.actor.id,mission,created:elapsed,boarded:false};
    announce(`${entry.actor.faction===PLAYER_FACTION?'Allied':'Enemy'} helicopter crew assembling for ${role==='support'?'air support':'squad transport'}.`);
    return true;
  }
  /** Bounded drivable sorties never alter scripted raids or transport events. */
  function stepHelicopterPilot(v: SharedVehicle, driver: InternalActor, hold: (id:string,input:VehicleControls)=>void) {
    if (!airSortie || airSortie.pilot!==driver.actor.id) {
      // Explicit seat changes do not invent a sortie. Land and release the crew.
      hold(driver.actor.id,{forward:0,steer:0,lift:-1,brake:true,boost:false,fire:false});
      unloadVehicle(v);return;
    }
    const m=airSortie.mission, solids=airObstacles();
    const returnToSafety=()=>returnHelicopter(m,v,elapsed,solids,bounds,validSpawns.filter(clearSpawn)
      .sort((a,b)=>Math.hypot(a.x-m.home.x,a.z-m.home.z)-Math.hypot(b.x-m.home.x,b.z-m.home.z)).slice(0,8)
      .map(p=>({...p,y:groundHeight(p.x,p.z)+.13})));
    if (!airSortie.boarded) {airSortie.boarded=true;m.started=m.phaseAt=elapsed;}
    m.reservations=updateBoardingReservations(m.reservations,elapsed,id=>{
      const member=members.get(id);return member?{eligible:eligibleAircrew(member,driver,v),aboard:v.occupants.includes(id),distance:distance(member.actor,v)}:undefined;
    });
    const passengers=v.occupants.slice(1).some(Boolean);
    const cancelled=!!(driver.order&&driver.order.until>elapsed) || m.role==='support'&&facilities?.sites.some(s=>s.id===m.objective&&s.owner===driver.actor.faction&&!s.contested);
    if (m.phase==='boarding' && (cancelled || !passengers&&m.role==='transport'&&(!m.reservations.length||elapsed-m.started>=HELICOPTER_AI.boardingLimit))) {
      unloadVehicle(v); airDecisionAt.set(driver.actor.squad??driver.actor.id,elapsed+HELICOPTER_AI.retrySeconds);airSortie=undefined;return;
    }
    if (!m.returning && m.phase!=='boarding' && (cancelled||v.health<VEHICLE_COMBAT.helicopter.health*.35||elapsed-m.started>HELICOPTER_AI.missionSeconds||m.role==='support'&&v.ammo===0||m.phase==='support'&&elapsed-m.phaseAt>=HELICOPTER_AI.supportSeconds))
      returnToSafety();
    if (m.phase==='unloading') {
      if (unloadVehicle(v,true) || elapsed-m.phaseAt>6) returnToSafety();
    }
    // A vehicle can park on the home pad after departure. Revalidate a stalled
    // descent and choose a nearby clear recovery point rather than hover forever.
    if (m.phase==='landing'&&elapsed-m.phaseAt>30) returnToSafety();
    const input=helicopterMissionControls(m,v,elapsed);
    if (m.phase==='done') {
      if(unloadVehicle(v)){airDecisionAt.set(driver.actor.squad??driver.actor.id,elapsed+HELICOPTER_AI.retrySeconds);driver.vehicleBoardAfter=elapsed+HELICOPTER_AI.retrySeconds;airSortie=undefined;}
      return;
    }
    hold(driver.actor.id,input);
    const gunner=gunnerId(v),gun=gunner?members.get(gunner):undefined;
    if(gun?.actor.bot) {
      const target=m.phase==='support'?vehicleEnemy(gun,v):undefined;
      hold(gun.actor.id,{...(gun===driver?input:{forward:0,steer:0,lift:0,brake:true,boost:false,fire:false}),fire:!!target&&!environment?.passive,...(target?{aim:chestOf(target.actor)}:{})});
    }
  }
  function walkBoatInfantry(entry:InternalActor,goal:BoatPoint,dt:number) {
    const a=entry.actor,target={...goal,y:0};
    if(entry.navigation)entry.navigation.retry-=dt;
    if(navigator&&(!entry.navigation||Math.hypot(entry.navigation.target.x-goal.x,entry.navigation.target.z-goal.z)>.6||!entry.navigation.pending&&!entry.navigation.path.length&&entry.navigation.retry<=0))
      entry.navigation={path:[],target,retry:1.5,pending:navigator.plan({x:a.x,y:feetOf(a),z:a.z},target)};
    while(entry.navigation?.path.length&&Math.hypot(entry.navigation.path[0].x-a.x,entry.navigation.path[0].z-a.z)<.3)entry.navigation.path.shift();
    const next=entry.navigation?.path[0]??goal,dx=next.x-a.x,dz=next.z-a.z,d=Math.hypot(dx,dz),stride=Math.min(d,entry.role!.speed*dt);
    if(d<.01)return;
    const solids=vehicles.filter(v=>!v.despawned&&v.y<2).map(vehicleBounds);
    if(traversal){const p=traversal.move({x:a.x,y:feetOf(a),z:a.z,velocityY:entry.velocityY??0},dx/d*stride,dz/d*stride,dt,.4,1.8,solids);Object.assign(a,{x:p.x,y:p.y+1.75,z:p.z});entry.velocityY=p.velocityY;}
    else Object.assign(a,move(a,dx/d*stride,dz/d*stride,.4,[...groundObstacles,...solids]));
    a.yaw=Math.atan2(-dx,-dz);a.prone=false;
  }
  function boatInfantryEligible(m:InternalActor) {
    const a=m.actor;
    return a.bot&&a.alive&&!m.reserve&&!a.vehicle&&!a.transport&&!a.parachuting&&!a.swimming&&!m.anchor&&!m.temporary&&!m.heal&&
      !(m.order&&m.order.until>elapsed)&&elapsed>=(m.vehicleBoardAfter??0)&&elapsed>=(m.boatIslandUntil??0)&&
      a.health>=m.healthMax*.5&&!arenaConditionModifiers(a.conditions).dazed&&!arenaConditionModifiers(a.conditions).frozen;
  }
  function boatSolids(v:SharedVehicle){return vehicles.filter(o=>o!==v&&!o.despawned).map(vehicleBounds);}
  const onMerlionIsland=(p:BoatPoint)=>Math.hypot(p.x,p.z-MERLION.z)<22;
  function boatGoals(island:boolean){return BOAT_BERTHS.filter(b=>b.island===island);}
  function newBoatSortie(v:SharedVehicle,pilot:InternalActor,route:BoatRoute,crew:string[]):BoatSortie {
    return{pilot:pilot.actor.id,route,index:0,boarded:false,returning:!route.berth.island,started:elapsed,phaseAt:elapsed,phase:'boarding',progressAt:elapsed,last:{x:v.x,z:v.z,yaw:v.yaw},retryAt:elapsed,crew};
  }
  // A boat's dry exit depends only on where it lies and the map, not on who asks: every bot
  // asks every step, so work it out once per boat per step (it tries dozens of deck points).
  const boatLandings=new Map<SharedVehicle,{tick:number;x:number;z:number;yaw:number;speed:number;despawned:boolean;landing:ReturnType<typeof vehicleExit>}>();
  function boatLanding(v:SharedVehicle){
    const speed=vehicleSpeed(v),despawned=!!v.despawned,known=boatLandings.get(v);
    if(!known||known.tick!==tick||known.x!==v.x||known.z!==v.z||known.yaw!==v.yaw||known.speed!==speed||known.despawned!==despawned)
      boatLandings.set(v,{tick,x:v.x,z:v.z,yaw:v.yaw,speed,despawned,landing:vehicleExit(v,obstacles,bounds,exitFloor)});
    const landing=boatLandings.get(v)!.landing;
    return landing&&{...landing};
  }
  /** Approach a real dry exit, never the hull's centre across water. Reservations expire without inventing crew. */
  function tryBoardDragonBoat(entry:InternalActor,dt:number) {
    if(!merlion||entry.actor.vehicle||entry.actor.transport||entry.actor.swimming||entry.actor.parachuting||merlion.state.operator===entry.actor.id)return false;
    const boats=vehicles.filter(v=>isDragonBoat(v.kind)&&!v.despawned&&v.health>VEHICLE_COMBAT[v.kind].health*.35&&vehicleSpeed(v)<1&&v.occupants.includes(null))
      .sort((a,b)=>distance(entry.actor,a)-distance(entry.actor,b));
    for(const v of boats){
      const landing=boatLanding(v);if(!landing||onMerlionIsland(entry.actor)!==onMerlionIsland(landing)||Math.hypot(entry.actor.x-landing.x,entry.actor.z-landing.z)>BOAT_AI.boardRange)continue;
      const driver=v.occupants[0]?members.get(v.occupants[0]):undefined,life=lifeOf(v);
      if(v.occupants.some(id=>id&&members.get(id)?.actor.faction!==entry.actor.faction)||life.unload)continue;
      if(driver&&!driver.actor.bot){
        const order=entry.order&&entry.order.until>elapsed?entry.order:undefined;
        if(!driver.actor.alive||!driver.playing||life.pickupDriver!==driver.actor.id||life.pickupStopped<WORLD_VEHICLES.pickupSeconds||order&&(order.kind!=='gather'||order.by!==driver.actor.id)||entry.anchor||entry.temporary||entry.heal||elapsed<(entry.vehicleBoardAfter??0))continue;
      }else{
        if(!boatInfantryEligible(entry))continue;
        let sortie=boatSorties.get(v.kind);
        if(sortie&&(sortie.phase!=='boarding'||sortie.pilot!==entry.actor.id&&!sortie.crew.includes(entry.actor.id)))continue;
        if(!sortie){
          if(driver||elapsed<(boatDecisionAt.get(v.kind)??0)||[...members.values()].some(m=>!m.actor.bot&&m.actor.alive&&distance(m.actor,v)<12))continue;
          const candidates=[...members.values()].filter(m=>boatInfantryEligible(m)&&m.actor.faction===entry.actor.faction&&Math.hypot(m.actor.x-landing.x,m.actor.z-landing.z)<BOAT_AI.boardRange)
            .sort((a,b)=>Math.hypot(a.actor.x-landing.x,a.actor.z-landing.z)-Math.hypot(b.actor.x-landing.x,b.actor.z-landing.z)||a.actor.id.localeCompare(b.actor.id));
          if(candidates[0]!==entry)continue;
          boatDecisionAt.set(v.kind,elapsed+BOAT_AI.retrySeconds);
          const route=planBoatRoute(v,boatGoals(!onMerlionIsland(v)),boatSolids(v));if(!route)continue;
          sortie=newBoatSortie(v,entry,route,candidates.slice(1,4).map(m=>m.actor.id));boatSorties.set(v.kind,sortie);
        }
        if(!driver&&sortie.pilot!==entry.actor.id){walkBoatInfantry(entry,landing,dt);return true;}
      }
      if(vehicleAction(entry.actor.id,'enter',v.kind)){entry.aimFocus=undefined;return true;}
      walkBoatInfantry(entry,landing,dt);entry.aimFocus=undefined;return true;
    }
    return false;
  }
  function assignBoatLanding(ids:readonly string[],island:boolean){
    ids.forEach((id,n)=>{const m=members.get(id);if(!m?.actor.bot)return;
      m.navigation=undefined;if(island){m.boatIslandUntil=elapsed+BOAT_AI.islandSeconds;m.boatGuard=n;m.actor.objective='Merlion';m.actor.duty='attack';}
    });
  }
  /** Existing boats carry existing soldiers. A surviving bot may replace a lost pilot only when no player remains aboard. */
  function stepDragonBoatBrains(){
    const neutral:VehicleControls={forward:0,steer:0,lift:0,brake:true,boost:false,fire:false};
    for(const v of vehicles){
      if(!isDragonBoat(v.kind))continue;
      let sortie=boatSorties.get(v.kind),driver=v.occupants[0]?members.get(v.occupants[0]):undefined;
      const life=lifeOf(v),hold=(input:VehicleControls)=>{if(driver)controls.set(driver.actor.id,{input,expires:elapsed+.35});};
      if(v.despawned||v.health<=0){boatSorties.delete(v.kind);continue;}
      if(driver&&!driver.actor.bot){boatSorties.delete(v.kind);if(life.unload)unloadVehicle(v);continue;}
      if(!driver&&v.occupants.some(Boolean)){
        if(v.occupants.some(id=>id&&!members.get(id)?.actor.bot))continue;
        if(life.unload&&vehicleSpeed(v)<=.8&&unloadVehicle(v)){boatSorties.delete(v.kind);continue;}
        const survivor=v.occupants.slice(1).map(id=>id?members.get(id):undefined).find(m=>m?.actor.alive);
        if(survivor){releaseSeat(survivor.actor.id,true);v.occupants[0]=survivor.actor.id;life.unload=false;driver=survivor;if(sortie)sortie.pilot=driver.actor.id;syncOccupants();}
      }
      if(!driver){
        if(sortie){const pilot=members.get(sortie.pilot);if(!pilot||!boatInfantryEligible(pilot)||elapsed-sortie.started>40){boatSorties.delete(v.kind);boatDecisionAt.set(v.kind,elapsed+BOAT_AI.retrySeconds);}}
        continue;
      }
      if(!sortie){
        const route=planBoatRoute(v,boatGoals(!onMerlionIsland(v)),boatSolids(v));
        if(!route){hold(neutral);continue;}
        sortie=newBoatSortie(v,driver,route,[]);boatSorties.set(v.kind,sortie);
      }
      if(!sortie.boarded){sortie.boarded=true;sortie.started=sortie.phaseAt=sortie.progressAt=elapsed;}
      if(sortie.phase==='boarding'){
        hold(neutral);
        const waiting=sortie.crew.some(id=>{const m=members.get(id);return m&&boatInfantryEligible(m)&&!v.occupants.includes(id);});
        if(elapsed-sortie.phaseAt<BOAT_AI.minWait||waiting&&elapsed-sortie.phaseAt<BOAT_AI.waitSeconds)continue;
        sortie.phase='sailing';sortie.phaseAt=sortie.progressAt=elapsed;
      }
      if(sortie.phase==='unloading'){
        hold(neutral);const island=sortie.route?.berth.island??false,keepPilot=island&&v.occupants.slice(1).some(Boolean);
        const dropped=v.occupants.slice(keepPilot?1:0).filter((id):id is string=>!!id);
        if(unloadVehicle(v,keepPilot)){
          assignBoatLanding(dropped,island);
          if(!keepPilot){boatSorties.delete(v.kind);continue;}
          sortie.returning=true;sortie.started=elapsed;sortie.route=null;sortie.index=0;sortie.phase='sailing';sortie.retryAt=elapsed;
        }else if(elapsed-sortie.phaseAt>6&&elapsed>=sortie.retryAt){
          const route=planBoatRoute(v,boatGoals(island).filter(b=>b.id!==sortie!.route?.berth.id),boatSolids(v));sortie.retryAt=elapsed+BOAT_AI.retrySeconds;
          if(route){sortie.route=route;sortie.index=0;sortie.phase='sailing';sortie.progressAt=elapsed;}
        }
        continue;
      }
      if(driver.order&&driver.order.until>elapsed||elapsed-sortie.started>BOAT_AI.missionSeconds){
        if(!sortie.returning){sortie.returning=true;sortie.route=null;sortie.index=0;sortie.retryAt=elapsed;}
      }
      const moved=Math.hypot(v.x-sortie.last.x,v.z-sortie.last.z),turned=Math.abs(Math.atan2(Math.sin(v.yaw-sortie.last.yaw),Math.cos(v.yaw-sortie.last.yaw)));
      if(moved>.025||turned>.008){sortie.last={x:v.x,z:v.z,yaw:v.yaw};sortie.progressAt=elapsed;}
      if(elapsed-sortie.progressAt>BOAT_AI.retrySeconds&&elapsed>=sortie.retryAt){sortie.route=null;sortie.index=0;}
      if(!sortie.route){
        hold(neutral);if(elapsed<sortie.retryAt)continue;
        sortie.route=planBoatRoute(v,boatGoals(!sortie.returning),boatSolids(v));sortie.index=0;sortie.retryAt=elapsed+BOAT_AI.retrySeconds;sortie.progressAt=elapsed;
        if(!sortie.route)continue;
      }
      const point=sortie.route.points[sortie.index],next=boatAutopilot(v,point);
      hold(next.input);
      if(next.arrived){sortie.index++;sortie.progressAt=elapsed;if(sortie.index===sortie.route.points.length){sortie.phase='unloading';sortie.phaseAt=elapsed;hold(neutral);}}
    }
  }
  function tryBoardVehicle(entry: InternalActor, dt: number) {
    const order = entry.order && entry.order.until > elapsed && entry.order.since <= elapsed ? entry.order : undefined;
    if (!vehicleOptions?.openWorld || order && order.kind !== 'gather' || entry.anchor || entry.temporary || entry.heal || entry.actor.y > (bounds.groundHeight?.(entry.actor.x, entry.actor.z) ?? 0) + 2 ||
      elapsed < (entry.vehicleBoardAfter ?? 0) || dangerExit(entry.actor) || entry.actor.health < entry.healthMax * .5) return false;
    const v = vehicles.filter(v => !isDragonBoat(v.kind) && (!v.faction || v.faction === entry.actor.faction) && v.health > VEHICLE_COMBAT[v.kind].health * .35 && v.y < (bounds.groundHeight?.(v.x, v.z) ?? 0) + .3 && vehicleSpeed(v) < WORLD_VEHICLES.pickupSpeed && Math.abs(v.climb) <= .5 &&
      !lifeOf(v).unload && v.occupants.includes(null) &&
      v.occupants.every(id => !id || members.get(id)?.actor.faction === entry.actor.faction) &&
      // A player changing seats keeps their crew, but does not invite an AI driver.
      (v.occupants[0] || !v.occupants.some(id => id && !members.get(id)?.actor.bot)) &&
      // Leave an unattended motor pool for a player who is already approaching it.
      (v.occupants[0] || ![...members.values()].some(m => !m.actor.bot && m.actor.alive && distance(m.actor, v) < 12)))
      .sort((a, b) => distance(entry.actor, a) - distance(entry.actor, b))
      .find(v => {
        // Even recruited crew cannot use a hull beyond this range; avoid its cover rays.
        const boardingDistance = distance(entry.actor, v);
        if (boardingDistance >= Math.max(WORLD_VEHICLES.boardRange, WORLD_VEHICLES.crewRange)) return false;
        const driver = v.occupants[0] ? members.get(v.occupants[0]) : undefined;
        const pickup = driver && !driver.actor.bot && driver.actor.alive && driver.playing &&
          lifeOf(v).pickupDriver === driver.actor.id && lifeOf(v).pickupStopped >= WORLD_VEHICLES.pickupSeconds;
        if (driver && !driver.actor.bot && !pickup) return false;
        // Follow the caller into their vehicle; explicit positioning orders still win.
        if (order && (!pickup || order.by !== driver?.actor.id)) return false;
        // Player pickups allow extraction under fire, so they need no threat scan.
        if (!pickup) {
          if (v.ammo <= 0) return false;
          const threat = vehicleEnemy(entry, v);
          // Distant firefights should not stop a squad assembling its patrol.
          if (threat && distance(threat.actor, v) < WORLD_VEHICLES.boardThreatRange) return false;
        }
        if (v.kind === 'helicopter' && (!driver || driver.actor.bot) && !wantsHelicopter(entry, v)) return false;
        const recruited = driver?.actor.bot && (v.kind === 'helicopter' ? airSortie?.mission.reservations.some(r=>r.id===entry.actor.id) : !lifeOf(v).departed && lifeOf(v).crew.includes(entry.actor.id));
        return boardingDistance < (recruited ? WORLD_VEHICLES.crewRange : WORLD_VEHICLES.boardRange);
      });
    if (!v) return false;
    if (vehicleAction(entry.actor.id, 'enter', v.kind)) return true;
    // Walk to the hull's side using the same street collision as infantry.
    entry.navigation = undefined;
    const d = Math.hypot(v.x - entry.actor.x, v.z - entry.actor.z), stride = Math.min(d, entry.role!.speed * dt);
    const dx = (v.x - entry.actor.x) / Math.max(.01, d) * stride, dz = (v.z - entry.actor.z) / Math.max(.01, d) * stride;
    const solids = vehicles.filter(other => !other.despawned && other.y < 2).map(vehicleBounds);
    if (traversal) {
      const next = traversal.move({ x: entry.actor.x, y: feetOf(entry.actor), z: entry.actor.z, velocityY: entry.velocityY ?? 0 }, dx, dz, dt, .4, 1.8, solids);
      Object.assign(entry.actor, { x: next.x, y: next.y + 1.75, z: next.z }); entry.velocityY = next.velocityY;
    } else Object.assign(entry.actor, move(entry.actor, dx, dz, .4, [...groundObstacles, ...solids]));
    entry.actor.yaw = Math.atan2(-dx, -dz); return true;
  }
  /** Observe actual movement each tick: a brief pause or a seat change is not a pickup. */
  function stepVehiclePickups(dt: number) {
    for (const v of vehicles) {
      const life = lifeOf(v), driver = v.occupants[0] ? members.get(v.occupants[0]) : undefined;
      const stopped = driver && !driver.actor.bot && driver.actor.alive && driver.playing && v.health > 0 && !life.unload &&
        vehicleSpeed(v) < WORLD_VEHICLES.pickupSpeed && Math.abs(v.climb) <= .5 && v.y < (bounds.groundHeight?.(v.x, v.z) ?? 0) + .3;
      life.pickupStopped = stopped ? (life.pickupDriver === driver.actor.id ? life.pickupStopped : 0) + dt : 0;
      life.pickupDriver = stopped ? driver.actor.id : undefined;
    }
  }
  function stepVehicleBrains(dt: number) {
    if (airSortie) {
      const pilot=members.get(airSortie.pilot),v=vehicles.find(v=>v.kind==='helicopter');
      if (airSortie.boarded && v && !v.occupants[0]) lifeOf(v).unload=true;
      if (!pilot?.actor.alive || !v || v.health<=0 || airSortie.boarded&&v.occupants[0]!==pilot.actor.id || !airSortie.boarded&&(elapsed-airSortie.created>HELICOPTER_AI.boardingLimit || !eligibleAircrew(pilot,pilot,v))) airSortie=undefined;
    }
    for (const v of vehicles) {
      const life = lifeOf(v), occupied = v.occupants.some(Boolean);
      if(isDragonBoat(v.kind)){
        life.idle=occupied?0:life.idle+dt;
        const spawn=vehicleOptions!.spawns[v.kind]!;
        if(spawn && !occupied && (v.health<=0 && life.wreck>=WORLD_VEHICLES.wreckSeconds || life.idle>=WORLD_VEHICLES.abandonedSeconds && Math.hypot(v.x-spawn.x,v.z-spawn.z)>12) &&
          ![...members.values()].some(m=>m.actor.alive && (distance(m.actor,{...spawn,y:1.75})<WORLD_VEHICLES.protectDistance || !v.despawned && distance(m.actor,v)<WORLD_VEHICLES.protectDistance)) && canPaddle(spawn.x,spawn.z,spawn.yaw,vehicles.filter(o=>o!==v&&!o.despawned).map(vehicleBounds))){Object.assign(v,createSharedVehicle(v.kind,spawn));vehicleLife.delete(v.kind);}
        if(life.unload && !boatSorties.has(v.kind) && vehicleSpeed(v)<=.8 && !v.occupants[0]) unloadVehicle(v);
        continue;
      }
      life.idle = occupied ? 0 : life.idle + dt;
      const facility = facilities?.sites.find(s => s.kind === (v.kind === 'car' ? 'garage' : 'helipad') && facilityOperational(s));
      const spawn = facility?.deployment ?? vehicleOptions!.spawns[v.kind]!;
      const replace = v.health <= 0 ? life.wreck >= WORLD_VEHICLES.wreckSeconds : life.idle >= WORLD_VEHICLES.abandonedSeconds && Math.hypot(v.x - spawn.x, v.z - spawn.z) > 12;
      const near = [...members.values()].some(m => m.actor.alive && (distance(m.actor, { ...spawn, y: 1.75 }) < (m.actor.bot ? 8 : WORLD_VEHICLES.protectDistance) ||
        !v.despawned && distance(m.actor, v) < (m.actor.bot ? 8 : v.health <= 0 ? WORLD_VEHICLES.protectDistance : WORLD_VEHICLES.reclaimDistance)));
      if (!occupied && replace && !near && (!facilities || facility && facility.deployIn === 0) && clearVehicleSpawn(v.kind, spawn, vehicleGround, vehicleOptions!.flightObstacles ?? [], bounds,
        vehicles.filter(other => !other.despawned && other !== v && other.y < 6).map(vehicleBounds)) &&
        (!facilities || facilities.spend(facility!.owner!, v.kind === 'car' ? FACILITY_RULES.carCost : FACILITY_RULES.helicopterCost))) {
        Object.assign(v, createSharedVehicle(v.kind, spawn)); if (facility) { v.faction = facility.owner!; facility.deployIn = 45; }
        vehicleLife.delete(v.kind); continue;
      }
      if (v.health <= 0) continue;
      // Route and visibility queries need a few decisions per second, not one per render frame.
      life.think -= dt; if (life.think > 0) continue;
      life.think = .15; const thinkDt = elapsed - life.lastThink; life.lastThink = elapsed;
      const driver = v.occupants[0] ? members.get(v.occupants[0]) : undefined;
      if(v.kind==='helicopter'&&driver?.actor.bot) {
        stepHelicopterPilot(v,driver,(id,input)=>controls.set(id,{input,expires:elapsed+.35}));continue;
      }
      const enemy = driver?.actor.bot ? vehicleEnemy(driver, v) : undefined;
      const armedCrew = !!v.occupants[1] && v.ammo > 0;
      if (driver?.actor.bot && (enemy && !armedCrew || v.health < VEHICLE_COMBAT[v.kind].health * .3 || dangerExit(driver.actor) || life.stuck > WORLD_VEHICLES.stuckSeconds)) life.unload = true;
      if (driver?.actor.bot && !enemy && driver.mission && Math.hypot(v.x - driver.mission.x, v.z - driver.mission.z) < 15) life.unload = true;
      const neutral: VehicleControls = { forward: 0, steer: 0, lift: 0, brake: true, boost: false, fire: false };
      const hold = (id: string, input: VehicleControls) => controls.set(id, { input, expires: elapsed + .35 });
      if (life.unload) {
        // A missing helicopter pilot brings the craft down before the remaining crew exits.
        if (driver) hold(driver.actor.id, neutral);
        if (vehicleSpeed(v) <= 2 && v.y < .3 && Math.abs(v.climb) <= .5) unloadVehicle(v);
        continue;
      }
      if (driver?.actor.bot) {
        // A patrol needs its gunner. Rally the existing squad instead of adding
        // bots to the district or driving away while they are still approaching.
        if (life.departed && !v.occupants[1]) {
          life.departed = false; life.assembleUntil = elapsed + WORLD_VEHICLES.assembleSeconds;
          life.crew = crewCandidates(driver, v).slice(0, 3).map(m => m.actor.id);
        }
        const outstanding = life.crew.some(id => {
          const ally = members.get(id);
          return ally?.actor.alive && !seatOf(vehicles, id) && elapsed >= (ally.vehicleBoardAfter ?? 0) &&
            !(ally.order && ally.order.until > elapsed) && distance(ally.actor, v) <= WORLD_VEHICLES.crewRange;
        });
        const assembling = !life.departed && elapsed < life.assembleUntil && (!v.occupants[1] || outstanding);
        if (!v.occupants[1] && elapsed >= life.assembleUntil) {
          life.unload = true; hold(driver.actor.id, neutral); unloadVehicle(v); continue;
        }
        if (assembling || elapsed < life.wait) { hold(driver.actor.id, neutral); continue; }
        life.departed = true;
        const ground = [...vehicleGround, ...vehicles.filter(other => !other.despawned && other !== v && other.y < 2).map(vehicleBounds)];
        const clearRoute = (goal: VehicleSpawn) => {
          const d = Math.hypot(goal.x - v.x, goal.z - v.z), yaw = Math.atan2(v.x - goal.x, v.z - goal.z);
          for (let n = 0; n <= d; n += 2) {
            const hull = vehicleBounds({ ...v, x: v.x + (goal.x - v.x) * n / Math.max(d, 1), z: v.z + (goal.z - v.z) * n / Math.max(d, 1), yaw });
            if (hull.minX < bounds.minX || hull.maxX > bounds.maxX || hull.minZ < bounds.minZ || hull.maxZ > bounds.maxZ || ground.some(o => hull.maxX > o.minX && hull.minX < o.maxX && hull.maxZ > o.minZ && hull.minZ < o.maxZ && (!o.footprint || overlapsObstacleRect(o,(hull.minX+hull.maxX)/2,(hull.minZ+hull.maxZ)/2,(hull.maxX-hull.minX)/2,(hull.maxZ-hull.minZ)/2)))) return false;
          }
          return true;
        };
        if (!life.goal || Math.hypot(life.goal.x - v.x, life.goal.z - v.z) < 5 || !clearRoute(life.goal)) {
          life.goal = undefined;
          for (const turn of [0, -.4, .4, -.8, .8, -1.2, 1.2]) {
            const heading = driver.mission ? Math.atan2(v.x - driver.mission.x, v.z - driver.mission.z) : v.yaw;
            const yaw = heading + turn, goal = { x: v.x - Math.sin(yaw) * 24, z: v.z - Math.cos(yaw) * 24, yaw };
            if (clearRoute(goal)) { life.goal = goal; break; }
          }
        }
        const goal = life.goal;
        const heading = goal ? Math.atan2(v.x - goal.x, v.z - goal.z) : v.yaw;
        const error = Math.atan2(Math.sin(heading - v.yaw), Math.cos(heading - v.yaw));
        const fighting = !!enemy && armedCrew;
        const waiting = fighting || !goal;
        hold(driver.actor.id, { ...neutral, forward: waiting ? 0 : vehicleSpeed(v) < 7 ? 1 : 0, steer: clamp(-error * 2, -1, 1), brake: waiting || vehicleSpeed(v) > 8 });
        if (!fighting && ((!waiting && vehicleSpeed(v) < .5) || !goal)) life.stuck += thinkDt; else life.stuck = 0;
      }
      for (const id of v.occupants.slice(2)) {
        const passenger = id ? members.get(id) : undefined;
        if (!passenger?.actor.bot) continue;
        const target = vehicleEnemy(passenger, v);
        if (!target) continue;
        const from = passenger.actor, to = chestOf(target.actor), length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
        passenger.actor.yaw = Math.atan2(from.x - to.x, from.z - to.z);
        passenger.actor.pitch = Math.atan2(to.y - from.y, Math.hypot(to.x - from.x, to.z - from.z));
        shoot(from.id, from, { x: (to.x - from.x) / length, y: (to.y - from.y) / length, z: (to.z - from.z) / length }, from.weapon);
      }
      const gunner = gunnerId(v), gunnerEntry = gunner ? members.get(gunner) : undefined;
      if (gunner && gunnerEntry?.actor.bot) {
        const target = vehicleEnemy(gunnerEntry, v);
        // AI gunfire uses the mounted gun and finite hull ammunition, never the infantry weapon.
        const previous = controls.get(gunner)?.input ?? neutral;
        hold(gunner, { ...previous, fire: !!target && !environment?.passive, ...(target ? { aim: chestOf(target.actor) } : {}) });
      }
    }
  }
  const vehicleCollisions = createVehicleCollisionBuffers(vehicleGround, obstacles);
  /** Who last drove each car, so that one still rolling after its driver bails out is still theirs; and who was last hit, when. */
  const drivenBy = new Map<VehicleKind, string>(), struckAt = new Map<string, number>();
  /** Everybody a car has just driven onto: an enemy of its driver is hurt, by its speed, and whoever is left is put to one side. */
  function runOver(v: SharedVehicle, dt: number) {
    if (v.occupants[0]) drivenBy.set(v.kind, v.occupants[0]);
    const size = hullSize(v.kind), speed = vehicleSpeed(v), driver = members.get(drivenBy.get(v.kind) ?? '');
    const damage = v.health > 0 ? runOverDamage(speed) : 0, near = size.length + 1.5;
    let hit = false;
    if (damage > 0 && driver) for (const { i, point } of rangeHost?.blastPoints() ?? []) {
      if (Math.abs(point.x - v.x) > near || Math.abs(point.z - v.z) > near || Math.abs(point.y - v.y) > 2.5 || !besideHull(v, size, point).length) continue;
      const shot = rangeHost!.hurt(i, damage, elapsed);
      if (shot) { hit = true; if (!driver.actor.bot) landed.set(driver.actor.id, [...landed.get(driver.actor.id) ?? [], shot]); }
    }
    for (const m of members.values()) {
      const a = m.actor;
      if (!a.alive || m.reserve || a.vehicle || a.transport || a.lift !== undefined || a.swimming || a.parachuting || Math.abs(a.x - v.x) > near || Math.abs(a.z - v.z) > near) continue;
      const feet = feetOf(a); if (Math.abs(feet - v.y) > 1.6) continue;
      const places = besideHull(v, size, a); if (!places.length) continue;
      if (damage > 0 && driver && driver !== m && elapsed - (struckAt.get(a.id) ?? -Infinity) >= RUN_OVER.again && elapsed >= (m.shieldUntil ?? 0)) {
        struckAt.set(a.id, elapsed);
        // As with rounds: their own side is not hurt, only thrown off balance.
        if (!hostile(driver.actor, a) && !(!driver.actor.bot && isProxyFaction(a.faction))) joltTeammate(m, m.healthMax * .5, v, driver);
        else {
          const result = hurtActor(m, damage, driver, vehicleName(v.kind), v, false, true); hit = true;
          if (!driver.actor.bot && result.damage > 0) landed.set(driver.actor.id, [...landed.get(driver.actor.id) ?? [], { hitId: result.hitId, killed: result.killed, damage: result.damage }]);
        }
      }
      if (!a.alive) continue;
      const others = [...vehicles.filter(o => o !== v && !o.despawned && o.y < 2).map(vehicleBounds), ...liveLiftBodies()];
      const place = places.find(p => traversal ? traversal.canOccupy(p.x, Math.max(feet, groundHeight(p.x, p.z)), p.z, .35, a.prone ? .6 : 1.8, others) :
        ![...groundObstacles, ...others].some(o => feet < (o.maxY ?? Infinity) && feet + 1.8 > (o.minY ?? 0) && overlapsObstacleRect(o, p.x, p.z, .35, .35)));
      if (!place) continue;
      const d = Math.hypot(place.x - a.x, place.z - a.z), share = d > 0 ? Math.min(1, Math.max(RUN_OVER.aside, speed) * dt / d) : 1;
      a.x += (place.x - a.x) * share; a.z += (place.z - a.z) * share;
    }
    if (!hit) return;
    recordVehicleImpact(v, Math.min(7, speed * .35), { x: Math.sin(v.yaw) * v.speed, y: 0, z: Math.cos(v.yaw) * v.speed });
    v.speed *= RUN_OVER.keeps; if (v.lateralSpeed) v.lateralSpeed *= RUN_OVER.keeps;
  }
  /** The range's standing dummies, as a car meets them: solid at walking pace, knocked down any faster. */
  const dummiesInTheWay = (v: SharedVehicle) => vehicleSpeed(v) > RUN_OVER.harmless ? [] : rangeHost!.boxes().filter(o => !besideHull(v, hullSize(v.kind), { x: (o.minX + o.maxX) / 2, z: (o.minZ + o.maxZ) / 2 }).length);
  function stepVehicles(dt: number) {
    for (const v of vehicles) {
      if (v.despawned) continue;
      v.weaponCooldown = Math.max(0, v.weaponCooldown - dt);
      const held = (id: string | null) => id && (controls.get(id)?.expires ?? 0) > elapsed ? controls.get(id)!.input : undefined;
      const drive = held(v.occupants[0]);
      if (v.health <= 0) {
        if(isDragonBoat(v.kind)) continue;
        Object.assign(v, stepVehicleWreck(v, dt, v.kind === 'car' && vehicleSpeed(v) > .01 ? vehicleCollisions.ground(v, vehicles) : vehicleCollisions.flight(v, vehicles, vehicleOptions?.flightObstacles), bounds).state); if (v.kind === 'car') runOver(v, dt); continue;
      }
      const heading = v.yaw;
      // Substeps keep vehicle physics advancing at wall-clock speed with slow hosts.
      const result = isDragonBoat(v.kind) ? paddleVehicle(v,drive?.forward??0,drive?.steer??0,drive?.brake??!!lifeOf(v).unload,dt,v.occupants.slice(1).filter(Boolean).length,vehicles.filter(other=>!other.despawned&&other!==v).map(vehicleBounds)) : v.kind === 'car' ? driveVehicle(v, drive?.forward ?? 0, drive?.steer ?? 0, drive?.brake ?? !drive, dt, rangeHost ? [...vehicleCollisions.ground(v, vehicles), ...dummiesInTheWay(v)] : vehicleCollisions.ground(v, vehicles), bounds)
        : flyVehicle(v, drive?.forward ?? 0, drive?.steer ?? 0, drive?.lift ?? (vehicleOptions?.openWorld && lifeOf(v).unload && v.y > .13 ? -1 : 0), drive?.boost ?? false, dt, vehicleCollisions.flight(v, vehicles, vehicleOptions?.flightObstacles), bounds);
      Object.assign(v, result.state);
      const collisionDamage = vehicleCollisionDamage(result.impactSpeed);
      if (collisionDamage > 0) damageHull(v, collisionDamage);
      if(isDragonBoat(v.kind)) continue;
      if (v.kind === 'car') runOver(v, dt);
      const gunner = gunnerId(v), gun = held(gunner);
      let off = 0;
      if (gun?.aim) off = swingGun(v, gun.aim, dt);
      // Nobody holding it: it turns with the hull it is bolted to.
      else v.gunYaw = Math.atan2(Math.sin(v.gunYaw + v.yaw - heading), Math.cos(v.gunYaw + v.yaw - heading));
      const ray = vehicleGunRay(v);
      // A player fires wherever it points; a bot waits for it to come round.
      if (gun?.fire && gunner && !(off > GUN_ON_MARK && members.get(gunner)?.actor.bot) && fireVehicleWeapon(v, dt)) {
        const entry = members.get(gunner); if (!entry) continue;
        v.shots++; entry.actor.shots++; entry.shotFlash = { at: elapsed, flare: 1 };
        send({ shooter: entry, origin: ray.origin, direction: ray.direction, ballistics: VEHICLE_COMBAT[v.kind].ballistics, damage: VEHICLE_COMBAT[v.kind].damage, vehicle: v.kind,
          calibre: VEHICLE_COMBAT[v.kind].caliberMm, power: VEHICLE_COMBAT[v.kind].damage }, VEHICLE_COMBAT[v.kind].range);
      }
    }
    syncOccupants();
  }
  /**
   * Whether rendered cover leaves a bot a line to its target. Boxes alone let
   * bots see, and so shoot, through every wall that is only a mesh. The cast
   * is cached briefly per bot so a full arena does not raycast every tick.
   */
  function clearSight(entry: InternalActor, target: string, points: readonly ArenaPoint[], range: number, dt: number) {
    const sight = entry.sight;
    if (sight && sight.target === target && (sight.wait -= dt) > 0) return sight.clear;
    const sightCover = sightThrough ?? cover;
    let clear = false, point = 0;
    for (const [index, at] of points.entries()) {
      const length = distance(entry.actor, at);
      if (length >= range || length < .01) continue;
      const ray = { x: (at.x - entry.actor.x) / length, y: (at.y - entry.actor.y) / length, z: (at.z - entry.actor.z) / length };
      if ((sightCover ? sightCover(entry.actor, ray, length) : worldWallDistance(entry.actor, ray)) >= length - .5) { clear = true; point = index; break; }
    }
    entry.sight = { target, clear, wait: ARENA_SIGHT_RECHECK, point };
    return clear;
  }
  /** How far above the chest is the part of `enemy` a bot can see: 0 with the chest in view, more with only a head over a wall. */
  function exposedRise(entry: InternalActor, enemy: InternalActor) {
    const sight = entry.sight;
    if (!sight?.clear || sight.target !== enemy.actor.id || !sight.point) return 0;
    const points = sightPointsOf(enemy.actor);
    return points[sight.point].y - points[0].y;
  }
  /** The hour and weather where somebody stands. */
  const conditionsAt = (at: ArenaPoint) => at.y - 1.75 < -1.5 && cellarFloor(bounds, at.x, at.z, at.y - 1.75) !== null ? CLEAR_DAY : conditions;
  const tubeOf = (entry: InternalActor) => botTube({ grade: entry.rank?.grade ?? entry.actor.rank, talent: entry.talent?.level, elite: !!entry.role && isEliteRole(entry.role.id), commander: !!entry.operator?.commander });
  function seesThreat(entry: InternalActor, enemy: InternalActor, range: number, dt: number): boolean {
    if (arenaConditionModifiers(entry.actor.conditions).dazed || !enemy.actor.alive || enemy.reserve) return false;
    // Heavies identify helicopters as hulls, rather than acquiring their crew as distant infantry.
    if (entry.role?.id === 'heavy' && (enemy.actor.vehicle === 'helicopter' || enemy.actor.aircrew)) return false;
    return clearSight(entry, enemy.actor.id, sightPointsOf(enemy.actor), range, dt) && !(smokeHides(enemy.insert) && smokeBetween(entry.actor, enemy.actor));
  }
  const homes = new Map<string, { x: number; z: number }[]>();
  function homeSpawns(id: string) {
    let list = homes.get(id);
    if (!list) { const sector = environment?.heat?.sectors.find(s => s.id === id); list = sector ? validSpawns.filter(p => inside(p, sector.bounds)) : []; homes.set(id, list); }
    return list;
  }
  // Vehicles finish moving before infantry is stepped. Every bot observes the
  // same hulls for this tick; casting down through the district per bot repeats
  // identical terrain/roof queries thousands of times a second at larger rosters.
  let botVehicleGeometry: { movement: Obstacle[]; navigation: Obstacle[]; walking?: Obstacle[]; lifts?: readonly Obstacle[] } | undefined;
  function botVehicleObstacles() {
    if (!botVehicleGeometry) {
      const grounded=vehicles.filter(v=>!v.despawned && v.y-groundHeight(v.x,v.z)<2);
      botVehicleGeometry={movement:grounded.map(vehicleBounds),
        navigation:grounded.map(v=>({...vehicleBounds(v),minY:v.y,maxY:v.y+3}))};
    }
    return botVehicleGeometry;
  }
  // Hulls and lift bodies already have a tick lifetime. Share their combined
  // infantry list too; it is discarded with the hull snapshot or changed lifts.
  function botMovementObstacles() {
    const geometry = botVehicleObstacles(), lifts = liveLiftBodies();
    if (!geometry.walking || geometry.lifts !== lifts) { geometry.walking = [...geometry.movement, ...lifts]; geometry.lifts = lifts; }
    return geometry.walking;
  }
  interface AircraftTarget { id: string; point: ArenaPoint; velocity: ArenaPoint }
  /** Heavy gunners identify the hull itself, including raids with no exposed target soldier. */
  function heavyAircraftTarget(entry: InternalActor, dt: number): AircraftTarget | undefined {
    if (entry.role?.id !== 'heavy' || arenaConditionModifiers(entry.actor.conditions).dazed) return;
    const candidates: AircraftTarget[] = [];
    for (const v of vehicles) {
      if (v.kind !== 'helicopter' || v.health <= 0 || v.despawned) continue;
      const crew = v.occupants.flatMap(id => id && members.get(id) ? [members.get(id)!] : []);
      // Empty/abandoned hulls are not threats; a player's spawn shield still holds.
      if (!crew.some(m => m.actor.alive && hostile(entry.actor, m.actor) && elapsed >= (m.shieldUntil ?? 0))) continue;
      candidates.push({ id: 'aircraft-helicopter', point: { x: v.x, y: v.y + 1.6, z: v.z },
        velocity: { x: -Math.sin(v.yaw) * v.speed + Math.cos(v.yaw) * (v.lateralSpeed ?? 0), y: v.climb, z: -Math.cos(v.yaw) * v.speed - Math.sin(v.yaw) * (v.lateralSpeed ?? 0) } });
    }
    for (const r of raiders.values()) {
      const event = events.find(e => e.descriptor.id === r.event);
      if (r.kind !== 'gunship' || r.health <= 0 || !hostile(entry.actor, { bot: true, faction: event?.descriptor.faction ?? DEFAULT_BOT_FACTION })) continue;
      candidates.push({ id: `aircraft-${r.event}`, point: { x: r.x, y: r.y + 1.6, z: r.z }, velocity: { x: r.vx, y: r.vy, z: r.vz } });
    }
    for (const t of transports.values()) {
      const event = events.find(e => e.descriptor.id === t.event);
      if (t.mode !== 'air' || !t.visible || t.health <= 0 || t.state === 'departed' || !hostile(entry.actor, { bot: true, faction: event?.descriptor.faction ?? DEFAULT_BOT_FACTION })) continue;
      const driver = members.get(t.driver);
      candidates.push({ id: `aircraft-${t.event}`, point: { x: t.x, y: t.y + 1.6, z: t.z },
        velocity: { x: driver?.velocity?.x ?? 0, y: 0, z: driver?.velocity?.z ?? 0 } });
    }
    const range = Math.min(220, weaponRange(entry.spec ?? FPS_WEAPONS[entry.actor.weapon]));
    return candidates.filter(c => distance(entry.actor, c.point) <= range)
      .sort((a, b) => distance(entry.actor, a.point) - distance(entry.actor, b.point))
      .find(c => {
        if (distance(entry.actor, c.point) < .1) return false;
        return clearSight(entry, c.id, [c.point], Infinity, dt) && !smokeBetween(entry.actor, c.point);
      });
  }
  /** Island infantry can walk to, operate and yield the same exposed controls as players. */
  function stepMerlionBot(entry: InternalActor,dt:number) {
    if(!merlion)return false;
    const a=entry.actor,s=merlion.state;
    if(entry.anchor||entry.order&&entry.order.until>elapsed){if(s.operator===a.id)merlionAction(a.id,'leave');return false;}
    if(a.swimming||a.parachuting||a.vehicle||a.transport||Math.hypot(a.x,a.z-MERLION.z)>6||arenaConditionModifiers(a.conditions).dazed)return false;
    if(s.operator&&s.operator!==a.id)return false;
    // Keep suppressing the last visible position through our own burst. Do not
    // reacquire or track hidden actors through the mist, or abandon it immediately.
    if(s.operator===a.id&&s.mist>0){
      merlion.input(a,s.firing,true);
      if(s.pressure<.05&&s.recovering>0)merlionAction(a.id,'leave');
      return true;
    }
    const mistReady=s.cooldown===0&&s.pressure>=MERLION.mistCost;
    const targetRange=mistReady?Math.max(MERLION.range,MERLION.mistRange):MERLION.range;
    const target=[...members.values()].filter(m=>{
      const origin=merlionMouth(Math.atan2(-m.actor.x,MERLION.z-m.actor.z)),length=distance(origin,m.actor);
      if(!m.actor.alive||m.reserve||!hostile(a,m.actor)||length<.01||length>targetRange||smokeBetween(a,m.actor))return false;
      const ray={x:(m.actor.x-origin.x)/length,y:(m.actor.y-origin.y)/length,z:(m.actor.z-origin.z)/length};
      return merlionTrace(origin,ray,length)>=length-.1;
    })
      .sort((x,y)=>distance(a,x.actor)-distance(a,y.actor))[0]?.actor;
    if(!target){
      if(s.operator===a.id)merlionAction(a.id,'leave');
      if((entry.boatIslandUntil??0)>elapsed){const posts=[{x:2.6,z:-9},{x:-2.6,z:-9},{x:2.6,z:-15},{x:-2.6,z:-15}],post=posts[(entry.boatGuard??0)%posts.length];
        if(a.health<entry.healthMax*.75&&nearMerlion(a,'cache'))merlionAction(a.id,'supply');
        if(Math.hypot(a.x-post.x,a.z-post.z)>.6)walkBoatInfantry(entry,post,dt);return true;
      }
      return false;
    }
    if(!nearMerlion(a,'console')){
      const goal={...MERLION.console,y:0};
      if(entry.navigation)entry.navigation.retry-=dt;
      if(navigator&&(!entry.navigation||entry.navigation.target.x!==goal.x||entry.navigation.target.z!==goal.z||!entry.navigation.pending&&!entry.navigation.path.length&&entry.navigation.retry<=0))entry.navigation={path:[],target:goal,retry:1.5,pending:navigator.plan({x:a.x,y:feetOf(a),z:a.z},goal)};
      while(entry.navigation?.path.length&&Math.hypot(entry.navigation.path[0].x-a.x,entry.navigation.path[0].z-a.z)<.35)entry.navigation.path.shift();
      const next=entry.navigation?.path[0]??goal;
      const dx=next.x-a.x,dz=next.z-a.z,d=Math.hypot(dx,dz),step=Math.min(d,entry.role!.speed*dt);
      if(traversal){const p=traversal.move({x:a.x,y:feetOf(a),z:a.z,velocityY:0},dx/d*step,dz/d*step,dt,.4,1.8);Object.assign(a,{x:p.x,y:p.y+1.75,z:p.z});}
      else Object.assign(a,move(a,dx/d*step,dz/d*step,.4,obstacles));
      return true;
    }
    entry.navigation=undefined;
    if(!s.operator)merlionAction(a.id,'operate');
    a.prone=false;a.yaw=Math.atan2(-target.x,MERLION.z-target.z);
    const origin=merlionMouth(a.yaw);a.pitch=Math.atan2(target.y-origin.y,Math.hypot(target.x-origin.x,target.z-origin.z));
    if(mistReady&&inMerlionMist(s,target))merlionAction(a.id,'mist');
    merlion.input(a,distance(origin,target)<=MERLION.range,true);
    // Relieve an exhausted post rather than permanently occupying it.
    if(s.pressure<.05&&s.recovering>0)merlionAction(a.id,'leave');
    return true;
  }
  function streakTarget(entry: InternalActor) {
    if (!streaks) return undefined;
    const device = streaks.effects.flatMap(e => {
      const owner = members.get(e.owner)?.actor;
      if (!owner || !streaks.enemy(entry.actor, owner) || e.kind === 'strike') return [];
      const target = e.event ? raiders.get(e.event) : e;
      if (!target || target.health <= 0 || distance(entry.actor, target) > 30 || !lineClear(entry.actor, target)) return [];
      return [{ id: e.id, point: { x: target.x, y: target.y, z: target.z }, distance: distance(entry.actor, target), velocity: { x: 0, y: 0, z: 0 } }];
    }).sort((a, b) => a.distance - b.distance)[0];
    return device;
  }
  /** The control station a bot should be at: this one, or the next when it is time to go. */
  function stationFor(entry: InternalActor) {
    const { actor } = entry, peers = [...members.values()].filter(m => m.actor.bot && m.actor.team === actor.team).sort((a, b) => a.actor.id.localeCompare(b.actor.id));
    const { site, next, remaining } = controlAt(elapsed, environment!.hardpoint!.sites), far = (m: InternalActor, to: ControlSite) => Math.hypot(m.actor.x - to.x, m.actor.z - to.z) + Math.max(0, Math.abs(m.actor.y - 1.75 - to.y) - 3) * 2;
    const on = inControlSite(actor, site), holders = [...members.values()].filter(m => m.actor.team === actor.team && inControlSite(m.actor, site)).sort((a, b) => far(a, site) - far(b, site) || a.actor.id.localeCompare(b.actor.id));
    // Once on its way to the next one it does not turn back.
    const rotate = next.id !== site.id && (actor.objective === next.id && remaining <= BOT_HOLD.ahead && !on || leavesForNext({ remaining, preview: HARDPOINT_RULES.previewSeconds, toSite: far(entry, site), toNext: far(entry, next), on, holding: holders.length, rank: holders.indexOf(entry) }));
    return { site: rotate ? next : site, slot: peers.indexOf(entry), rotate, on: on && !rotate };
  }
  /** What each bot is about in Stock take, thought over a few times a second for the whole side at once. */
  const stockChores = new Map<string, StockErrand>(); let stockPlannedAt = -Infinity;
  /** Where those who stay by a side's stores stand: round them, a few paces off, wherever there is room. */
  const stockPosts = stockTake && (Object.fromEntries(ARENA_TEAMS.map(team => {
    const room = stockTake.rooms[team], round = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: room.x + Math.cos(i * Math.PI / 4) * BOT_STOCK.post, y: room.y, z: room.z + Math.sin(i * Math.PI / 4) * BOT_STOCK.post }))
      .filter(p => clearSpawn(p) && Math.abs(patrolGround(p.x, p.z) - room.y) < .5);
    return [team, round.length ? round : [room]];
  })) as Record<ArenaTeam, ArenaPoint[]>);
  function choreFor(entry: InternalActor): StockErrand | undefined {
    if (elapsed - stockPlannedAt >= BOT_STOCK.think || elapsed < stockPlannedAt) {
      stockPlannedAt = elapsed;
      const present = [...members.values()].filter(m => !m.reserve && m.away === undefined), was = new Map(stockChores), items = stock!.items();
      stockChores.clear();
      for (const team of ARENA_TEAMS) for (const [id, chore] of stockErrands(team, present.filter(m => m.actor.bot && m.actor.team === team && !(m.quirk === 'solo' && !m.actor.carrying)).map(m => m.actor), items, stockTake!.rooms, present.map(m => m.actor), was)) stockChores.set(id, chore);
    }
    const chore = stockChores.get(entry.actor.id);
    if (chore?.duty !== 'guard') return chore;
    const posts = stockPosts![entry.actor.team!], turn = Math.floor(elapsed / BOT_STOCK.stands) + [...entry.actor.id].reduce((n, c) => n + c.charCodeAt(0), 0) * 3;
    return { ...chore, to: posts[turn % posts.length] };
  }
  /** Out of its hands, or off its back, and onto the ground where it stands. */
  function putDown(entry: InternalActor) {
    if (!isHeavy(entry.actor.carrying)) return;
    stock?.drop(entry.actor.id, { x: entry.actor.x, y: floorAt(entry.actor), z: entry.actor.z }, elapsed); delete entry.actor.carrying;
  }
  function stepStock() {
    const present = [...members.values()].filter(m => !m.reserve && !preparingPlayers.has(m.actor.id));
    for (const entry of present) {
      const { actor } = entry;
      // Anything that takes a hand: the trigger, a grenade, the knife, a dressing.
      if (actor.shots !== (entry.carryShots ?? actor.shots) || entry.lastGrenadeAt !== undefined && elapsed - entry.lastGrenadeAt < .1) { stock!.fired(actor.id, elapsed); putDown(entry); }
      else if (actor.knife || actor.healing) putDown(entry);
      entry.carryShots = actor.shots;
    }
    for (const event of stock!.step(elapsed, present.map(m => m.actor), actor => floorAt(actor))) {
      const by = event.by ? members.get(event.by) : undefined, item = STOCK_ITEMS[event.kind], owner = TEAM_NAMES[event.side];
      if (event.type === 'taken' && by) { by.shieldUntil = 0; if (item.load === 'heavy') { stopReload(by, by.actor.weapon); delete by.actor.gesture; } score?.stock(by.actor.id, 'stock-taken', elapsed); announce(`${by.actor.name} has ${owner}'s ${item.name}`); }
      else if (event.type === 'back') { if (by) score?.stock(by.actor.id, 'stock-back', elapsed); announce(by ? `${by.actor.name} returned ${owner}'s ${item.name}` : `${owner}'s ${item.name} is back in the stores`); }
      else if (event.type === 'home' && by) { score?.stock(by.actor.id, 'stock-home', elapsed, item.points / 2); announce(`${by.actor.name} brought ${owner}'s ${item.name} home · ${TEAM_NAMES[by.actor.team!]} +${item.points}`); }
    }
    for (const m of members.values()) { const kind = stock!.carrying(m.actor.id); if (kind) m.actor.carrying = kind; else delete m.actor.carrying; }
    const scores = stock!.scores();
    if (Math.max(scores.alpha, scores.bravo) >= stockLimits.scoreLimit) { finished = true; winner = teamWinner(scores); announce(`${winner} wins · stores full`); }
  }
  /** The few patrol points nearest a side's own end. */
  function homeHalf(team: ArenaTeam) {
    const own = teamArea!.spawns[team], x = own.reduce((n, p) => n + p.x, 0) / own.length, z = own.reduce((n, p) => n + p.z, 0) / own.length;
    return [...teamArea!.patrols].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, Math.max(2, Math.ceil(teamArea!.patrols.length / 3)));
  }
  function stepBot(entry: InternalActor, dt: number) {
    const actor = entry.actor;
    const riding=!!actor.lift && !!traversalWorld?.lifts?.some(l=>l.id===actor.lift && liftSample(l,elapsed).moving);
    // Crouched behind cover at the end of the last tick: everything below reckons from standing eye height, so stand first.
    const stanceWas = entry.stance;
    if (entry.lowered) { actor.y += entry.lowered; entry.lowered = 0; actor.prone = false; entry.stance = undefined; }
    if(riding && entry.heal){entry.heal=undefined;delete actor.healing;}
    const conditions = arenaConditionModifiers(actor.conditions);
    if (conditions.frozen) { entry.target = ''; entry.burst = 0; entry.aimFocus = undefined; return; }
    // Nobody at the keyboard.
    if (entry.toilet !== undefined) {
      const hit = entry.lastHurt > -Infinity;
      if (!hit && elapsed < entry.toilet) { if (actor.habit !== 'toilet' && elapsed > 4) caught(entry, 'toilet'); entry.target = ''; return; }
      entry.toilet = undefined; chat(entry, 'manners', undefined, { pool: hit ? TOILET.hurt : TOILET.says, answer: true });
    }
    // Flood water slows a bot as it slows a player (Levolution).
    const wading = levolution?.pace(elapsed, entry.actor.x, entry.actor.z, entry.actor.y - 1.75) ?? 1, role = wading < 1 ? { ...entry.role!, speed: entry.role!.speed * wading } : entry.role!;
    // Up a ledge or over a wall: the body follows the climb's own path, as a player's does, with both hands busy.
    if (entry.mantle?.active) {
      const at = advanceMantle(entry.mantle, dt);
      Object.assign(actor, { x: at.x, y: at.y + 1.75, z: at.z, yaw: Math.atan2(-entry.mantle.dirX, -entry.mantle.dirZ), pitch: 0 });
      entry.velocityY = 0; if (entry.motion) entry.motion.x = entry.motion.z = 0;
      entry.sprintOut = elapsed + BOT_PACE.raise; entry.target = ''; entry.burst = 0; entry.aimFocus = undefined; entry.footing = undefined;
      const path = entry.navigation?.path;
      if (!entry.mantle.active && path?.length && Math.hypot(path[0].x - actor.x, path[0].z - actor.z) < 1) path.shift();
      return;
    }
    // Patching up: kneeling still, weapon down, until it is done or a hit interrupts it.
    if (entry.heal) {
      const heal = entry.heal;
      if (entry.lastHurt >= heal.started) { entry.heal = undefined; delete actor.healing; actor.y = heal.feet + 1.75; }
      else {
        heal.time += dt; actor.healing = clamp(heal.time / BOT_HEAL.seconds, 0, 1);
        if (heal.time < BOT_HEAL.seconds) return;
        actor.health = Math.min(entry.healthMax, actor.health + entry.healthMax * BOT_HEAL.restore);
        entry.medkits--; entry.heal = undefined; delete actor.healing; actor.y = heal.feet + 1.75;
        entry.reaction = role.reaction;
      }
    }
    const mood = moodOf(entry);
    // Only the other side, never crew-mates. A sniper perched on a roof is only
    // worth looking up at for someone it has hit: nobody stares at the skyline. A
    // bot with a home sector holds it: contacts beyond the leash are someone else's.
    const grudge = entry.grudge && entry.grudge.until > elapsed ? entry.grudge.id : '';
    if (entry.threat && entry.threat.until <= elapsed) entry.threat = undefined;
    const threat: BotThreat | undefined = entry.threat;
    // A side that is surging hunts beyond its own ground.
    const leash = HOME_LEASH * (1 + (factionHeat && entry.home && isSquad(actor.faction) ? factionHeat.surgeAt(actor.faction, entry.home) : 0));
    const enemies = [...members.values()].filter(m => m !== entry && m.actor.alive && !m.reserve && hostile(actor, m.actor) && !(entry.temporary && m.temporary?.event === entry.temporary.event && m.actor.faction === actor.faction) &&
      (m.anchor?.y === undefined || m.actor.id === grudge) && (!entry.home || distance(actor, m.actor) < leash));
    const reported = threat ? members.get(threat.id) : undefined;
    // Eyes: sharp ahead, dim to the sides, nothing behind (bot-senses). The one it is fighting is not lost by a turn of the head.
    const attentionOn = (m: InternalActor) => { const mx = m.actor.x - actor.x, mz = m.actor.z - actor.z; return botAttentionOn(bearingError(actor.yaw, Math.atan2(-mx, -mz)), Math.hypot(mx, mz), entry.target === m.actor.id); };
    const confirmed: InternalActor | undefined = reported && elapsed >= (entry.startleUntil ?? 0) && attentionOn(reported) > 0 && hostile(actor, reported.actor) && seesThreat(entry, reported, weaponRange(entry.spec ?? FPS_WEAPONS[actor.weapon]), dt) ? reported : undefined;
    const picked = soreTarget(entry, enemies, dt), focused = focusTarget(entry) ?? (picked?.seen ? picked.target : undefined);
    // Somebody a teammate has nearly finished is worth crossing the room for, to one of them.
    const stealable = entry.quirk === 'steal' ? new Set([...members.values()].flatMap(m => { const hit = m.lastHit, prey = hit && m !== entry && m.actor.team === actor.team && elapsed - hit.at <= STEAL.within ? members.get(hit.id) : undefined; return prey && prey.actor.health <= prey.healthMax * STEAL.weak ? [prey.actor.id] : []; })) : undefined;
    const nearness = (m: InternalActor) => distance(actor, m.actor) * (m.actor.bot ? 1.1 : 1) * (m === picked?.target ? 1 - BOT_GRUDGE.nearer * picked.level : 1) * (stealable?.has(m.actor.id) ? STEAL.nearer : 1);
    const candidates = enemies.sort((a, b) => nearness(a) - nearness(b));
    for (const priority of [focused, confirmed]) if (priority && !candidates.includes(priority)) candidates.push(priority);
    const spotting = entry.spotting ??= createBotSpotting();
    const recon = streaks?.reconContacts(actor, elapsed) ?? [];
    const informed = (id: string, point: ArenaPoint) => recon.some(c => c.id === id && Math.hypot(c.x - point.x, c.z - point.z) <= BOT_INTEL.positionRadius);
    // Dark and weather shorten its sight, by what it wears against the dark; down in a station there is neither.
    const around = conditionsAt(actor), sight = botSight(around, tubeOf(entry));
    const observations: SpottingCandidate[] = candidates.map(m => ({ id: m.actor.id, life: m.actor.deaths,
      position: m.actor, distance: distance(actor, chestOf(m.actor)), referenceRange: sightRangeAgainst(role.sightRange, m.insert) * sight,
      speed: m.speed ?? 0, stance: m.actor.vehicle || m.actor.transport ? 'stand' : spottingStance(m.actor.prone, m.actor.y, m.actor.ground ?? floorAt(m.actor)),
      flashAt: m.shotFlash?.at, flare: m.shotFlash && m.shotFlash.flare * flashInTheDark(around), informed: informed(m.actor.id, m.actor), attention: attentionOn(m), keenness: entry.character ? (entry.talent?.notice ?? 1) * mood.notice : entry.talent?.notice }));
    const identified = spotting.update(observations, elapsed, dt, c => {
      const target = members.get(c.id);
      return !!target && attentionOn(target) > 0 && seesThreat(entry, target, weaponRange(entry.spec ?? FPS_WEAPONS[actor.weapon]), ARENA_SIGHT_RECHECK);
    }, focused?.actor.id, confirmed?.actor.id);
    const enemy: InternalActor | undefined = identified ? members.get(identified) : undefined;
    const aircraft = heavyAircraftTarget(entry, dt) ?? streakTarget(entry);
    if (streaks && Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) {
      const ready = streaks.state(actor.id).ready;
      for (const kind of ready) {
        const aim = kind === 'strike' || kind === 'barrage' ? enemy?.actor : { x: actor.x - Math.sin(actor.yaw) * 2, y: floorAt(actor), z: actor.z - Math.cos(actor.yaw) * 2 };
        if ((kind === 'strike' || kind === 'barrage') && !enemy) continue;
        if (activateStreak(actor.id, kind, aim ? { x: aim.x, y: floorAt({ ...aim, y: aim.y + .8 }), z: aim.z } : undefined)) break;
      }
    }
    const targetId = aircraft?.id ?? enemy?.actor.id;
    const focusKey = aircraft?.id ?? (enemy ? `${enemy.actor.id}:${enemy.actor.deaths}` : undefined);
    entry.patrolTime -= dt;
    if (entry.patrolTime <= 0) {
      const home = sitting && actor.team === sitting && teamArea ? homeHalf(sitting) : environment?.freeForAll ? environment.freeForAll.patrols : teamArea ? teamArea.patrols : entry.home ? homeSpawns(entry.home) : validSpawns, pool = home.length ? home : validSpawns;
      entry.patrol = pool[Math.floor(random() * pool.length)]; entry.patrolTime = teamArea ? 10 + random()*6 : 3 + random() * 3;
      // `strafe` is also the dodge direction: a new patrol point must not reverse a dodge under way.
      if (!(threat && elapsed < threat.evadeUntil)) entry.strafe *= -1;
    }
    const ping = recon.sort((a, b) => Math.hypot(a.x - actor.x, a.z - actor.z) - Math.hypot(b.x - actor.x, b.z - actor.z))[0];
    // Recon has no elevation: use terrain at the reported position, never the hidden actor's height.
    const reconPoint = ping ? { x: ping.x, y: floorAt({ ...ping, y: actor.y }) + 1.75, z: ping.z } : undefined;
    // Ears: a bot free to wander, with nothing better to go on, makes for hostile gunfire it can hear. Not a bot with ground
    // of its own to hold (a home sector, a patrol): drawing those to every shot would heat a whole district from one fight.
    if (!environment?.passive && !environment?.hardpoint && !stock && !entry.mission && !entry.order && !entry.anchor && !entry.home && !actor.patrolSector && !riding && elapsed - (entry.heard?.checked ?? -Infinity) >= BOT_TACTICS.hearing.every) {
      const shooter = enemies.filter(m => m.shotFlash && elapsed - m.shotFlash.at <= BOT_TACTICS.hearing.fresh).sort((a, b) => distance(actor, a.actor) - distance(actor, b.actor))[0];
      const guess = shooter && botHearsShot(actor, shooter.actor, shooter.shotFlash!.flare, tacticRandom, botHearing(around));
      // A car alarm, with no shooting to go to: some of those who hear it go and look, once each.
      const alarm = guess ? undefined : liveProps?.alarms(elapsed).find(a => distance(actor, { ...a, y: a.y + 1.75 }) < LIVE_PROP.heard * botHearing(around) && entry.alarm !== `${a.i}/${a.at}`);
      if (alarm) entry.alarm = `${alarm.i}/${alarm.at}`;
      const turn = alarm && tacticRandom() < .5 ? tacticRandom() * Math.PI * 2 : undefined;
      const beside = turn === undefined ? undefined : { x: alarm!.x + Math.cos(turn) * 4, z: alarm!.z + Math.sin(turn) * 4 };
      // One place at a time: more shots from the same fight keep it worth the walk, and shots elsewhere wait until it is forgotten.
      // Forgotten on arrival; otherwise remembered for as long as the walk there takes, so a slow soldier still gets there.
      const going = entry.heard?.point && entry.heard.until > elapsed && Math.hypot(entry.heard.point.x - actor.x, entry.heard.point.z - actor.z) > BOT_TACTICS.hearing.arrive ? entry.heard.point : undefined;
      const same = !!going && !!guess && Math.hypot(guess.x - going.x, guess.z - going.z) <= BOT_TACTICS.hearing.sameFight;
      const walk = (to: { x: number; z: number }) => elapsed + Math.min(BOT_TACTICS.hearing.longest, BOT_TACTICS.hearing.memory + Math.hypot(to.x - actor.x, to.z - actor.z) / role.speed * 1.3);
      const place = guess ?? beside, allowed = place && clearSpawn(place, storeyOf(actor));
      entry.heard = going ? { point: going, until: same ? Math.max(entry.heard!.until, elapsed + BOT_TACTICS.hearing.memory) : entry.heard!.until, checked: elapsed }
        : allowed ? { point: { x: place.x, y: floorAt({ ...place, y: actor.y }) + 1.75, z: place.z }, until: walk(place), checked: elapsed }
        : { until: 0, checked: elapsed };
    }
    const heard = entry.heard?.point && entry.heard.until > elapsed ? entry.heard.point : undefined;
    // A bot free to chase remembers where it last had an enemy in view for as long as the chase lasts, not only for
    // the few seconds its eyes do: long enough to get there and look.
    const chased = entry.lastContact && elapsed - entry.lastContact.time < BOT_TACTICS.chase && Math.abs(entry.lastContact.y - actor.y) < 6 && !environment?.hardpoint && !stock && !entry.mission && !entry.order && !entry.anchor && !actor.patrolSector
      ? { x: entry.lastContact.x, y: entry.lastContact.y, z: entry.lastContact.z } : undefined;
    // Sitting on a lead, a side goes looking for nobody.
    const searching = threat?.point ?? (sitting && actor.team === sitting ? undefined : spotting.lastKnown(elapsed, ping?.at) ?? reconPoint ?? chased ?? heard);
    const target: ArenaPoint = aircraft?.point ?? enemy?.actor ?? (searching ?? { ...(entry.mission ?? entry.patrol), y: 1.75 + storeyAt(entry.mission ?? entry.patrol) });
    const dx = target.x - actor.x; const dz = target.z - actor.z; const horizontal = Math.hypot(dx, dz);
    const direction = { x: dx / Math.max(horizontal, 0.01), y: 0, z: dz / Math.max(horizontal, 0.01) };
    const line = { x: target.x - actor.x, y: (aircraft ? target.y : enemy?.actor.prone ? target.y - PRONE_EYE_HEIGHT + .35 : target.y - .65) - actor.y, z: target.z - actor.z };
    const visible = !conditions.dazed && (!!enemy || !!aircraft);
    if (visible && !aircraft && threat && enemy?.actor.id === threat.id) { threat.point = { x: target.x, y: target.y, z: target.z }; threat.until = elapsed + BOT_THREAT.memory; }
    if (visible) entry.lastContact = { x: target.x, y: target.y, z: target.z, time: elapsed, ...(enemy && !aircraft ? { id: enemy.actor.id, life: enemy.actor.deaths } : {}) };
    const contact = entry.lastContact;
    if (!environment?.passive && !riding && !visible && contact && elapsed - contact.time < 6 && horizontal <= 25 && actor.grenade && grenadeSystem.live.filter(g => members.get(g.caller)?.actor.bot).length < 3 && elapsed - (entry.lastGrenadeAt ?? -Infinity) >= 20) {
      const dx = contact.x - actor.x, dz = contact.z - actor.z, d = Math.hypot(dx, dz), speed = itemById(actor.grenade)!.grenade!.throwSpeed;
      if (d >= 5 && d <= 25) { const angle = Math.asin(Math.min(.95, 9.8 * d / (speed * speed))) / 2;
        throwGrenade(actor.id, { id: actor.grenade, origin: actor, direction: { x: dx / d * Math.cos(angle), y: Math.sin(angle), z: dz / d * Math.cos(angle) }, under: false, cooked: 0 }); }
    }
    if (!riding && !aircraft && actor.duty!=='sentry'&&!actor.patrolSector&&tryBoardVehicle(entry, dt)) { entry.aimFocus = undefined; return; }
    if (role.id === 'overwatch') { if (visible) actor.aiming = true; else delete actor.aiming; }
    if (visible) { if (elapsed - (entry.lastFight ?? -Infinity) > 6) bark(entry, 'contact'); entry.lastFight = elapsed; }
    const patrolling=actor.patrolSector&&(actor.duty==='patrol'||actor.duty==='investigate')&&!entry.order;
    if(patrolling&&sectorPatrols) {
      const before=entry.investigation,clue=enemy?.actor??searching;
      entry.investigation=advancePatrolInvestigation(before,clue,actor,elapsed,p=>sectorPatrols.contains(actor.patrolSector!,p,SECTOR_PATROL.pursuitMargin)&&clearSpawn(p,storeyOf(actor)));
      const active=entry.investigation&&elapsed<entry.investigation.until;
      if(!!active!==(!!before&&elapsed-dt<before.until))entry.navigation=undefined;
      actor.duty=active?'investigate':'patrol';
    }
    const intent = role.think({ distance: horizontal, visible, healthFraction: actor.health / entry.healthMax, strafeDirection: entry.strafe });
    let approach = Number.isFinite(intent.approach) ? clamp(intent.approach, -1, 1) : 0;
    // The gas cylinder beside whoever has just gone out of sight: it stands and shoots that.
    const gas = !visible && !riding && !conditions.dazed ? gasShot(entry) : (entry.gas = undefined);
    const wounded = botWantsHeal({ health: actor.health, healthMax: entry.healthMax, medkits: entry.medkits, sinceHurt: elapsed - entry.lastHurt, visible, danger: !!dangerExit(actor) });
    if (!riding && wounded === 'heal') {
      const feet = feetOf(actor);
      entry.aimFocus = undefined;
      entry.heal = { time: 0, feet, started: elapsed }; actor.healing = 0; actor.y = feet + BOT_HEAL.kneelEye; entry.burst = 0; entry.target = '';
      bark(entry, 'healing');
      return;
    }
    // Wounded with someone in view: back away to break the line before patching up.
    if (wounded === 'retreat' && visible && entry.quirk !== 'rush') { approach = -1; bark(entry, 'retreat'); }
    let strafe = Number.isFinite(intent.strafe) ? clamp(intent.strafe, -1, 1) : 0;
    // What it has decided to do about this fight, held for a second or so (bot-tactics).
    // A bot with an objective, a mission or a player's order keeps its feet for that: the tactic steers only the uncommitted.
    // (One of them has better things to do than stand on a station.)
    const wandering = entry.quirk === 'solo' && (!!environment?.hardpoint || !!stock && !actor.carrying) && !entry.order;
    const committed = (!!environment?.hardpoint || !!stock) && !wandering || !!entry.mission || !!entry.order;
    const tactics = tacticsOf(entry), engaged = visible && !aircraft && !!enemy;
    advanceBotTactics(tactics, dt);
    const gun = entry.ammo[actor.weapon], capacity = entry.weapons[actor.weapon]?.capacity ?? 0, reloading = (gun?.reloadRemaining ?? 0) > 0;
    const targetWeak = engaged && (enemy.actor.health <= enemy.healthMax * BOT_TACTICS.weak || (enemy.ammo[enemy.actor.weapon]?.reloadRemaining ?? 0) > 0);
    if (engaged) { tactics.lostWeak = targetWeak; tactics.lost = 0; entry.lostRun = enemy.velocity ? { x: enemy.velocity.x, z: enemy.velocity.z } : undefined; }
    // Seen where it meant to be hidden: that spot is no shelter.
    // (Out firing from cover is meant to be seen; only a bot that has been back behind it a moment counts.)
    const exposed = engaged && tactics.since > 1 && !!tactics.shelter && Math.hypot(tactics.shelter.x - actor.x, tactics.shelter.z - actor.z) < BOT_TACTICS.sheltered && (!entry.cover || !entry.cover.stance.peeking && entry.cover.hidden > .5);
    if (exposed) tactics.shelter = undefined;
    if (!environment?.passive && !riding && (tactics.decideIn <= 0 || exposed || engaged && !tactics.engaged)) {
      let allies = 0, foes = 0;
      for (const m of members.values()) if (m !== entry && m.actor.alive && !m.reserve && distance(m.actor, actor) <= BOT_TACTICS.nearby) {
        if (hostile(actor, m.actor)) foes++; else if (alongside(m.actor, actor)) allies++;
      }
      decideBotTactic(tactics, { visible: engaged, trail: !visible && !!searching, wounded: wounded === 'retreat',
        magazine: gun && capacity > 0 ? gun.magazine / capacity : 1, reloading, targetWeak, allies, foes, distance: horizontal,
        flankers: [...members.values()].filter(m => m !== entry && m.actor.alive && alongside(m.actor, actor) && m.tactics?.tactic === 'flank').length }, tacticRandom);
      // Somewhere near that breaks the line to whoever it is falling back from, when there is one.
      const from = enemy?.actor ?? searching;
      // The best fight from a corner when one is at hand, out for a burst and back, without being pressed to it (botPeek).
      // Too pleased with itself, or too angry, to go looking for somewhere better to shoot from.
      if (mood.open && tactics.tactic === 'fallback' && tactics.positioning) abandonBotPosition(tactics);
      if (!mood.open && entry.talent && botPeek(entry.talent.level).corners && engaged && tactics.tactic === 'fight' && !committed && !entry.anchor && !tactics.shelter && horizontal > BOT_COVER.tooNear) {
        const spot = findCover(entry, enemy.actor, BOT_COVER.corner);
        if (spot && takeBotPosition(tactics)) { releaseCover(entry); spot.owner = actor.id; entry.cover = { spot, stance: createBotCoverStance(tacticRandom), hidden: 0 }; tactics.shelter = { x: spot.x, y: spot.y + 1.75, z: spot.z }; }
      }
      if (tactics.tactic === 'fallback' && !tactics.shelter && !entry.anchor && !committed && from) {
        // Proper cover first (bot-cover); failing that, anywhere round a corner; failing that, a bot that only wanted
        // a better place fights where it is and one that had to move backs away.
        const spot = findCover(entry, from, tactics.positioning ? BOT_COVER.chosen : BOT_COVER.pressed);
        releaseCover(entry);
        if (spot) { spot.owner = actor.id; entry.cover = { spot, stance: createBotCoverStance(tacticRandom), hidden: 0 }; tactics.shelter = { x: spot.x, y: spot.y + 1.75, z: spot.z }; }
        else if (!tactics.positioning) tactics.shelter = fallbackShelter(entry, from);
        abandonBotPosition(tactics);
      }
    }
    // No plan at all: straight in, whoever is there.
    if (entry.quirk === 'rush' && !committed && !entry.anchor && (engaged || tactics.tactic === 'fallback')) {
      if (tactics.tactic === 'fallback') { tactics.shelter = undefined; releaseCover(entry); }
      tactics.tactic = 'push'; if (engaged && horizontal < 20) caught(entry, 'rush');
    }
    // Going round: somewhere to one side of where the enemy was that can see the place, or it is a plain hunt.
    if (tactics.tactic === 'flank' && !tactics.goal) {
      let goal: ArenaPoint | undefined;
      if (searching && !committed && !entry.anchor && !actor.patrolSector) for (const p of botFlankPoints(actor, searching, tacticRandom)) {
        if (shelterQueries >= 12) break;
        if (!clearSpawn(p, storeyOf(searching))) continue;
        const point = { x: p.x, y: floorAt({ ...p, y: searching.y }) + 1.75, z: p.z }, length = distance(point, searching);
        if (Math.abs(point.y - searching.y) > 1.5 || length < .01) continue;
        shelterQueries++;
        if (worldWallDistance(point, { x: (searching.x - point.x) / length, y: (searching.y - point.y) / length, z: (searching.z - point.z) / length }, length) < length - .5) continue;
        goal = point; break;
      }
      setBotFlank(tactics, goal);
    }
    if (tactics.tactic === 'flank' && tactics.goal && (engaged || Math.hypot(tactics.goal.x - actor.x, tactics.goal.z - actor.z) < BOT_TACTICS.flank.arrive)) finishBotFlank(tactics);
    // Looking for someone who was not where they were last seen: a look round, then the places near, hidden ones first.
    let gaze: number | undefined;
    if (tactics.tactic === 'search' && tactics.search && !engaged) {
      gaze = botSearchGaze(tactics, dt);
      if (tactics.since > 25 || committed) continueBotSearch(tactics, undefined);
      else if (gaze === undefined && !tactics.goal) {
        let next: ArenaPoint | undefined;
        for (const p of botSearchPoints(tactics, actor, entry.lostRun, tacticRandom)) {
          if (!clearSpawn(p, storeyOf(tactics.search.centre))) continue;
          const point = { x: p.x, y: floorAt({ ...p, y: tactics.search.centre.y }) + 1.75, z: p.z }, length = distance(actor, point);
          if (Math.abs(point.y - tactics.search.centre.y) > 1.6 || length < .01) continue;
          next ??= point;
          if (shelterQueries >= 12) break;
          shelterQueries++;
          if (worldWallDistance(actor, { x: (point.x - actor.x) / length, y: (point.y - actor.y) / length, z: (point.z - actor.z) / length }, length) < length - .5) { next = point; break; }
        }
        continueBotSearch(tactics, next);
      } else if (tactics.goal && Math.hypot(tactics.goal.x - actor.x, tactics.goal.z - actor.z) < BOT_TACTICS.search.arrive) arriveBotSearch(tactics, actor.yaw, tacticRandom);
    }
    tactics.engaged = engaged;
    if (entry.cover && (tactics.tactic !== 'fallback' || !tactics.shelter || tactics.shelter.x !== entry.cover.spot.x || tactics.shelter.z !== entry.cover.spot.z)) releaseCover(entry);
    // At its cover: out to fire for a while, back behind it for a while, and down for as long as it has to be.
    const cover = entry.cover, atCover = !!cover && Math.hypot(cover.spot.x - actor.x, cover.spot.z - actor.z) < BOT_COVER.step + .6;
    if (cover) {
      if (atCover) advanceBotCoverStance(cover.stance, dt, reloading || wounded === 'retreat' || actor.health < entry.healthMax * BOT_COVER.stayDown.health * (1 - (1 - BOT_TILT.stayDown) * (entry.character?.bravado ?? 0)) || tactics.suppression > BOT_COVER.stayDown.suppression, tacticRandom, botPeek(entry.talent?.level));
      else cover.stance.peeking = false;
      cover.hidden = atCover && !cover.stance.peeking ? cover.hidden + dt : 0;
    }
    const post = cover ? atCover ? botCoverPost(cover.spot, cover.stance) : { x: cover.spot.x, z: cover.spot.z, crouched: false } : undefined;
    // Out of sight with nowhere better to go: where it stands is the shelter.
    if (tactics.tactic === 'fallback' && !tactics.shelter && !engaged && !entry.anchor) tactics.shelter = { x: actor.x, y: actor.y, z: actor.z };
    const bent = committed ? { approach, strafe, pace: 1 } : botTacticMovement(tactics.tactic, { approach, strafe }, engaged, horizontal, botComfortRange(role));
    approach = bent.approach; strafe = bent.strafe;
    // A careful pace is for following a trail, never for getting out of the way.
    // Feet in a firefight: a sidestep into room it has, a stop to shoot, a back-and-forth, or down on one knee. The role
    // still sets how far it sidesteps. Not at cover, where the stance there has its feet.
    let kneel = false, lying = false;
    // A star goes back and forth quicker the better it is, and from an ace up keeps it going on an objective (botJiggle).
    const jiggle = botJiggle(entry.talent?.level), agility = Math.abs(strafe);
    if (engaged && (committed ? jiggle.committed : !entry.cover && !tactics.shelter && (tactics.tactic === 'fight' || tactics.tactic === 'push')) && !entry.anchor) {
      const footing = entry.footing ??= createBotFooting(), rx = -direction.z, rz = direction.x;
      if (advanceBotFooting(footing, dt, tacticRandom, jiggle)) chooseBotFightMove(footing, { distance: horizontal, right: botRoom(entry, rx, rz), left: botRoom(entry, -rx, -rz),
        marksman: tactics.style === 'marksman', agility, jiggle, committed }, tacticRandom);
      if (committed) { /* Its way is the objective's; the back-and-forth is laid over it below. */ }
      else if (footing.move === 'crouch' || footing.move === 'prone') { kneel = true; lying = footing.move === 'prone'; approach = 0; strafe = 0; }
      else if (footing.move === 'jiggle') { strafe = agility * botJiggleSide(footing); kneel = footing.pause === 2; }
      else strafe = footing.move === 'stop' ? 0 : agility * footing.side;
    } else entry.footing = undefined;
    // No backing into a wall or off an edge.
    if (engaged && !committed && approach < 0 && botRoom(entry, -direction.x, -direction.z) < BOT_MOVES.room) approach = 0;
    // (Fresh fire with nowhere to dash to is answered on its feet, sidestepping and shooting back, as before.)
    // Three paces, as a player has: the role's own for fighting, a walk for covering ground, a sprint for closing,
    // going round, making for cover and getting out from under fire. A sprint lowers the gun (bot-moves, BOT_PACE).
    // Which station it is making for, and whether it is on it.
    const station = environment?.hardpoint && actor.team && !wandering ? stationFor(entry) : undefined;
    // Stock take: whose errand it is to fetch, carry, chase or stay by the stores.
    const chore = stock && actor.team && !wandering ? choreFor(entry) : undefined, laden = isHeavy(actor.carrying);
    const gait = botPace({ tactic: tactics.tactic, engaged, committed, running: !!station && runsToStation({ distance: Math.hypot(station.site.x - actor.x, station.site.z - actor.z), engaged }) || !!chore && runsToStation({ distance: Math.hypot(chore.to.x - actor.x, chore.to.z - actor.z), engaged: engaged && chore.duty !== 'carry' && !(chore.duty === 'fetch' && Math.hypot(chore.to.x - actor.x, chore.to.z - actor.z) < BOT_STOCK.dash && horizontal > BOT_STOCK.tooNear) }), fleeing: !!(threat?.cover && elapsed < threat.evadeUntil && Math.hypot(threat.cover.x - actor.x, threat.cover.z - actor.z) > BOT_PACE.shelterBeyond) || !!dangerExit(actor), posted: !!entry.home || !!actor.patrolSector,
      distance: horizontal, shelter: tactics.shelter ? Math.hypot(tactics.shelter.x - actor.x, tactics.shelter.z - actor.z) : undefined,
      rusher: tactics.style === 'rusher', comfort: botComfortRange(role), tacticPace: bent.pace });
    // The knife for somebody nearly dead, thought of once for each life of theirs.
    if (engaged && !committed && !entry.anchor && !riding && !entry.errand && !onBlade(entry) && entry.character) considerKnife(entry, enemy, horizontal);
    if (entry.spoils && !engaged && !entry.errand && !entry.anchor && !riding && !actor.carrying) considerSpoils(entry);
    const errand = (onBlade(entry) && !riding ? stepBlade(entry, engaged ? enemy : undefined) : undefined) ?? (entry.errand && !riding && !entry.anchor ? stepErrand(entry, engaged, dt) : undefined);
    const strolling = laden || !!mood.stroll && gait.sprinting && !dangerExit(actor);
    const pace = entry.anchor || riding ? 1 : errand ? errand.pace : laden ? BOT_PACE.walk * STOCK_RULES.heavyPace : strolling ? BOT_PACE.walk : gait.pace, sprinting = (errand ? errand.pace === BOT_PACE.sprint : gait.sprinting && !strolling) && !entry.anchor && !riding && !gas;
    if (sprinting) { entry.sprintOut = elapsed + BOT_PACE.raise; if (engaged) { approach = 1; strafe = 0; kneel = false; lying = false; } }
    // Objective movement and danger avoidance take priority over deliberate fire.
    // It would rather be nearer than shoot from here.
    const tooFar = !!mood.within && horizontal > mood.within && !threat && engaged;
    if (tooFar && !wounded && !committed) approach = 1;
    else if (visible && entry.aimFocus?.target === focusKey && horizontal >= BOT_AIM.controlledRange && (entry.aimFocus?.exposure ?? 0) >= .6 &&
      !entry.mission && !entry.order && !threat && !wounded && (committed || !engaged || tactics.tactic === 'fight')) { approach = 0; strafe = 0; }
    // Brace against aircraft instead of trying to navigate to a point in the sky.
    if (aircraft && !wounded) { approach = 0; strafe = 0; }
    // An unseen walk goal (patrol point, last known contact) is somewhere to stand,
    // not something to circle: full-stride steps used to overshoot it every tick.
    if (!visible && horizontal < BOT_TURN.arrive) {
      approach = 0; strafe = 0;
      // Got to where the enemy was and nobody is there: while the chase lasts, look for them.
      if (searching && (tactics.tactic === 'hunt' || tactics.tactic === 'push') && tactics.lost < BOT_TACTICS.chase && !tactics.searched && !committed && !entry.anchor && !actor.patrolSector) {
        const run = entry.lostRun;
        beginBotSearch(tactics, { x: target.x, y: target.y, z: target.z }, run && Math.hypot(run.x, run.z) > 1 ? Math.atan2(-run.x, -run.z) : actor.yaw, tacticRandom);
      }
      // A quiet patrol that has reached its point looks about briefly, then walks on to the
      // next. Not under fire: a new point flips `strafe`, which is also its dodge direction.
      if (!searching && !threat && !entry.mission && entry.patrolTime > BOT_TURN.linger) entry.patrolTime = BOT_TURN.linger;
    }
    const normal = Math.max(1, Math.hypot(approach, strafe));
    let dxStep = (direction.x * approach - direction.z * strafe) / normal * role.speed * pace * dt;
    let dzStep = (direction.z * approach + direction.x * strafe) / normal * role.speed * pace * dt;
    const evading = threat && elapsed < threat.evadeUntil ? threat : undefined;
    const assignment = entry.assignment;
    if (assignment?.via && (elapsed >= assignment.until || Math.hypot(actor.x-assignment.via.x,actor.z-assignment.via.z)<5)) {
      assignment.via=undefined; entry.navigation=undefined;
    }
    // A patrol with an enemy in view fights it as its tactic says, so long as that keeps it on its own ground.
    const investigation=patrolling&&entry.investigation&&elapsed<entry.investigation.until&&!(engaged&&sectorPatrols?.contains(actor.patrolSector!,actor,SECTOR_PATROL.pursuitMargin))?entry.investigation.point:undefined;
    // Never mind the fight or the station: that crate is his.
    const hogging = entry.quirk === 'hog' && !actor.carrying && !errand && !entry.order && !!(centralDrop ?? incomingDrop) && contenders.has(actor.id);
    if (hogging && actor.habit !== 'hog') caught(entry, 'hog');
    const objective = environment?.hardpoint && actor.team && !wandering && !hogging ? (()=>{
      const {site:destination,slot,rotate,on}=station!;
      if(actor.objective!==destination.id)entry.navigation=undefined;
      actor.objective=destination.id;actor.duty=rotate?'patrol':on?'sentry':'attack';
      return controlGoal(destination,slot);
    })():chore && !hogging ? (() => {
      const about = chore.item ?? 'stores';
      if (actor.objective !== about) entry.navigation = undefined;
      actor.objective = about; actor.duty = chore.duty === 'guard' ? 'sentry' : chore.duty === 'escort' ? 'patrol' : 'attack';
      return { x: chore.to.x, y: chore.to.y + 1.75, z: chore.to.z };
    })() : undefined;
    const pursueDrop = !errand && !actor.carrying && contenders.has(actor.id) && (hogging || !visible && !threat && !wounded) ? centralDrop ?? incomingDrop : undefined;
    if (pursueDrop && centralDrop && (!objective || Math.hypot(actor.x-objective.x, actor.z-objective.z) < 3)
      && canReachWeapon(entry, centralDrop) && !dangerExit(actor)) {
      if (!centralDrop.claim) beginCentralClaim(entry, centralDrop);
      if (centralDrop.claim?.by === actor.id) return;
    }
    const mission = errand ? undefined : objective ?? pursueDrop ?? (investigation?{...investigation,y:patrolGround(investigation.x,investigation.z,storeyOf(actor))+1.75}:assignment?.via??entry.mission);
    // Standing orders and objectives outrank a tactic's shelter; a dash from fresh fire outranks both.
    const ownShelter = !evading?.cover && !mission && !committed && !entry.anchor ? tactics.shelter : undefined;
    // A flank's far point, a search's next place, or standing still for the look round.
    const quest = !evading?.cover && !mission && !committed && !entry.anchor && !engaged ? tactics.tactic === 'flank' ? tactics.goal : tactics.tactic === 'search' ? tactics.goal ?? { x: actor.x, y: actor.y, z: actor.z } : undefined : undefined;
    // Hurt, with nobody about and nothing better to do: a drink lying close by is worth the few steps.
    const can = liveProps?.states.size && !visible && !threat && !mission && !committed && !entry.anchor && actor.health < entry.healthMax * .7 ? liveProps.can(actor, 9, elapsed)?.point : undefined;
    const shelter = errand?.to ?? evading?.cover ?? (can && { x: can.x, y: can.y + 1.75, z: can.z }) ?? (ownShelter && post ? { x: post.x, y: ownShelter.y, z: post.z } : ownShelter) ?? quest ?? (entry.quirk === 'bait' && !mission && !committed && !entry.anchor && !engaged && !threat && !wounded ? behindSomebody(entry, dt) : undefined);
    const destination: ArenaPoint = shelter ?? (mission ? { ...mission, y: mission.y ?? 1.75 } : target);
    // Fallen back and out of sight is the time to top up.
    if (ownShelter && !engaged && !reloading && gun && capacity > 0 && gun.magazine < capacity * BOT_TACTICS.topUp) startReload(entry, actor.weapon);
    if (shelter) {
      const d = Math.hypot(destination.x - actor.x, destination.z - actor.z), step = Math.min(Math.max(0, d - .4), role.speed * pace * dt);
      dxStep = (destination.x - actor.x) / Math.max(.001, d) * step; dzStep = (destination.z - actor.z) / Math.max(.001, d) * step;
    }
    if (evading && !shelter) {
      dxStep = -direction.z * entry.strafe * role.speed * pace * dt;
      dzStep = direction.x * entry.strafe * role.speed * pace * dt;
    }
    if (mission && !evading) {
      const step = objectiveStep(actor, mission, { dx: dxStep, dz: dzStep }, role.speed * (sprinting ? pace : 1) * dt);
      dxStep = step.dx; dzStep = step.dz;
    }
    if (aircraft && !mission && !shelter) entry.navigation = undefined;
    // A straight walk the scenery keeps refusing (a patrol point behind a wall) gets a route (BOT_TACTICS.blocked).
    const rerouting = !visible && elapsed < (entry.blocked?.until ?? 0);
    const routeNeeded = !!mission || !visible && !!searching || !!shelter || rerouting || !aircraft && Math.abs(target.y - actor.y) > .6 || !!entry.navigation?.pending || !!entry.navigation?.path.length;
    if (!routeNeeded) entry.navigation = undefined;
    if(!riding && !entry.anchor && (!evading || !!shelter) && ((navigator && routeNeeded) || entry.navigation?.path.length)) {
      const feet={x:actor.x,y:feetOf(actor),z:actor.z};
      const goal={x:destination.x,y:!objective && pursueDrop ? pursueDrop.y : floorAt(destination),z:destination.z};
      if(entry.navigation) entry.navigation.retry-=dt;
      if(navigator && (!entry.navigation || !entry.navigation.pending && entry.navigation.retry<=0 && (!entry.navigation.path.length && distance(feet,goal)>.7 || distance(entry.navigation.target,goal)>4))) {
        // In a match the whole side is company (bot-routes); out in a district only other squads are, since a squad walks together.
        const company=teamArea?BOT_ROUTES.company:12,near=teamArea?BOT_ROUTES.near:8;
        const traffic=[...members.values()].filter(m=>m!==entry && m.actor.alive && (teamArea ? !!actor.team && m.actor.team===actor.team : alongside(m.actor,actor) && m.actor.squad!==actor.squad))
          .flatMap(m=>m.navigation?.path.filter((_,i)=>i%3===0) ?? []);
        const blockers=botVehicleObstacles().navigation, down=hasShutters ? liveProps!.down(elapsed).map(s=>liveProps!.sites[s.i]) : [];
        entry.navigation={path:[],target:goal,retry:1.5,pending:navigator.plan(feet,goal,p=>traffic.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<near)?company:0,blockers,elapsed>=(entry.noClimbUntil??0),entry.way===undefined?undefined:routeLeaning(entry.way),down.length?(p,q)=>down.some(s=>throughShutter(s,p,q))?BOT_SHUTTER.toll:0:undefined)};
      }
      if (entry.navigation?.pending) { dxStep=0; dzStep=0; }
      const path=entry.navigation?.path;
      while(path?.length && (distance(feet,path[0])<.12 || (entry.velocityY ?? 0) !== 0 && Math.hypot(feet.x-path[0].x,feet.z-path[0].z)<.12 && Math.abs(feet.y-path[0].y)<1.6))path.shift();
      // The next stretch is a climb: check it from where the bot actually stands, by the player's own rules, and go.
      // One that cannot be made here keeps this bot to walked routes for a while.
      if (path?.length && path[0].climb && traversal && !entry.mantle?.active) {
        const p = path[0], reach = Math.hypot(p.x - feet.x, p.z - feet.z), plan = reach > .05 && reach < 4 ? planMantle(traversal, feet, (p.x - feet.x) / reach, (p.z - feet.z) / reach, { minLift: MANTLE_GROUND_MIN, reach: MANTLE_REACH, vault: true }) : null;
        if (plan) { startMantle(entry.mantle ??= createMantle(), feet, plan); return; }
        entry.noClimbUntil = elapsed + 12; entry.navigation!.path = []; entry.navigation!.retry = 0;
      }
      if(path?.length){const p=path[0],d=Math.hypot(p.x-actor.x,p.z-actor.z),step=Math.min(d,role.speed*pace*dt);dxStep=(p.x-actor.x)/Math.max(d,.001)*step;dzStep=(p.z-actor.z)/Math.max(d,.001)*step;}
    }
    // With nobody in sight, a patrol makes for a supply crate on the ground.
    const crate = !visible && !searching && !entry.temporary && !entry.order && !mission ? lureFor(actor) : null;
    if (crate) {
      const cx = crate.x - actor.x, cz = crate.z - actor.z, d = Math.hypot(cx, cz), stride = Math.max(0, Math.min(d - 1, role.speed * dt));
      dxStep = d > .01 ? cx / d * stride : 0; dzStep = d > .01 ? cz / d * stride : 0;
    }
    if (entry.evacuating && (elapsed >= entry.evacuating.until || Math.hypot(entry.evacuating.x - actor.x, entry.evacuating.z - actor.z) < .5)) entry.evacuating = undefined;
    const escaping = entry.evacuating;
    // A player's order steers the feet and leaves the eyes and trigger alone.
    const ordered = hardpoint || stock ? null : orderedStep(entry, role.speed, dt);
    if (ordered) { dxStep = ordered.dx; dzStep = ordered.dz; }
    if (escaping) {
      const dx = escaping.x - actor.x, dz = escaping.z - actor.z, d = Math.hypot(dx, dz), stride = Math.min(d, role.speed * 1.3 * dt);
      dxStep = dx / Math.max(d, .001) * stride; dzStep = dz / Math.max(d, .001) * stride;
    }
    if (mission && !ordered && !escaping && !evading && !entry.navigation?.pending) {
      const step = spacedObjectiveStep(actor, {dx:dxStep,dz:dzStep}, [...members.values()]
        .filter(m=>m!==entry && m.actor.alive && !m.reserve && !m.actor.vehicle && alongside(m.actor, actor)).map(m=>m.actor),
        role.speed*(sprinting?pace:1)*dt, Math.min(Math.hypot(destination.x-actor.x,destination.z-actor.z),
          entry.navigation?.path[0] ? Math.hypot(entry.navigation.path[0].x-actor.x,entry.navigation.path[0].z-actor.z) : Infinity));
      dxStep=step.dx; dzStep=step.dz;
    }
    // A star on an objective weaves across the line of fire as it goes, at the cost of some of its way forward.
    if (committed && engaged && entry.footing?.move === 'jiggle' && !ordered && !escaping && !evading && !sprinting && !entry.navigation?.pending) {
      const side = agility * botJiggleSide(entry.footing) * role.speed * pace * dt, limit = role.speed * pace * dt;
      dxStep += -direction.z * side; dzStep += direction.x * side;
      const length = Math.hypot(dxStep, dzStep);
      if (length > limit && length > 1e-9) { dxStep *= limit / length; dzStep *= limit / length; }
      if (entry.footing.pause === 2) kneel = true;
    }
    // Bots run from a marked barrage, still firing if they can see someone. An event's crew holds its post.
    const exit = entry.anchor ? null : dangerExit(actor);
    if (exit) { dxStep = exit.x * role.speed * Math.max(1.3, pace) * dt; dzStep = exit.z * role.speed * Math.max(1.3, pace) * dt; }
    if (exit && !entry.barkFleeing) bark(entry, 'incoming');
    entry.barkFleeing = !!exit;
    // Stepping out from whatever it is wedged against (see `blocked` below), unless something more pressing has its feet.
    if (!visible && !exit && !escaping && !ordered && entry.blocked && elapsed < entry.blocked.dodge) {
      const length = Math.hypot(dxStep, dzStep);
      if (length > 1e-6) { const stride = role.speed * dt / length, side = entry.blocked.side; [dxStep, dzStep] = side ? [-dzStep * stride * side, dxStep * stride * side] : [-dxStep * stride, -dzStep * stride]; }
    }
    if (gas && !mission && !exit && !evading && !escaping && !ordered && !errand) { dxStep = 0; dzStep = 0; }
    if (elapsed < (entry.doorUntil ?? 0) && !engaged && !exit && !evading && !escaping && !ordered && !errand) { dxStep = 0; dzStep = 0; }
    // Weight: a bot builds up and sheds speed as a player does, so it cannot stop dead or reverse a sidestep in one
    // tick. The same function and constants as the player's own ground movement; a bot on its belly crawls.
    if (!entry.anchor && !riding && dt > 1e-6) {
      if (stanceWas === 'prone') { dxStep *= BOT_PACE.crawl; dzStep *= BOT_PACE.crawl; }
      const carried = advanceGroundMotion(entry.motion ??= createMovementMotion(), dxStep / dt, dzStep / dt, true, clamp(entry.spec?.mobility ?? .85, 0, 1), stanceWas === 'prone' ? 'prone' : stanceWas === 'crouch' ? 'crouch' : 'stand', false, dt);
      dxStep = carried.x; dzStep = carried.z;
    }
    // Up and down all the way along, on the beat.
    // (Not on a station: a hop is above its height, and would not count.)
    if (entry.quirk === 'hop' && !station?.on && traversal && !riding && !entry.anchor && !errand && !entry.cover && !stanceWas && !kneel && (entry.velocityY ?? 0) === 0 && elapsed >= (entry.hopAt ?? 0) && Math.hypot(dxStep, dzStep) > role.speed * dt * .6) {
      entry.velocityY = INFANTRY_JUMP_SPEED; entry.hopAt = elapsed + HOP.every; if (actor.habit !== 'hop') caught(entry, 'hop');
    }
    // On the station it means to hold, it dodges inside the circle, and nobody shoulders it out.
    const holding = !!station?.on && !exit && !escaping && !errand && !hogging && !riding;
    if (holding) { const held = holdStep(actor, { dx: dxStep, dz: dzStep }, station!.site); dxStep = held.dx; dzStep = held.dz; }
    if (hasShutters && !riding && !entry.anchor) workShutter(entry, dxStep, dzStep, !!visible, !!wounded || !!reloading || tactics.tactic === 'fallback' || actor.health < (entry.healthMax ?? 100) * BOT_SHUTTER.hurt);
    const vehicleSolids = shuttered(botMovementObstacles(), actor);
    const beforeMove={x:actor.x,z:actor.z};
    // People are solid: out of a teammate's way when they keep walking into it, round anybody else, and never through them.
    const wantedX = dxStep, wantedZ = dzStep;
    if (!riding && !entry.anchor) {
      if (entry.pressed && elapsed < entry.pressed.until && !exit) { dxStep = entry.pressed.x * BODY.yieldSpeed * dt; dzStep = entry.pressed.z * BODY.yieldSpeed * dt; }
      if (Math.hypot(dxStep, dzStep) > 1e-6) {
        const people = solidPeople(entry);
        if (people.length) {
          // Somebody is standing on the next point of its route: near enough counts.
          const next = entry.navigation?.path[0];
          if (next && !next.climb && Math.hypot(next.x - actor.x, next.z - actor.z) < 1.1 && people.some(p => Math.hypot(p.x - next.x, p.z - next.z) < BODY.gap)) entry.navigation!.path.shift();
          const round = steerPastBodies(actor, dxStep, dzStep, people), step = stepPastBodies(actor, round.dx, round.dz, people);
          if (step.by && Math.hypot(step.dx, step.dz) < Math.hypot(dxStep, dzStep) * .5) { const other = step.by.id ? members.get(step.by.id) : undefined; if (other) pressAgainst(other, entry, Math.atan2(-dxStep, -dzStep)); }
          dxStep = step.dx; dzStep = step.dz;
          if (holding) { const held = holdStep(actor, step, station!.site); dxStep = held.dx; dzStep = held.dz; }
        }
      }
    }
    if (riding) { dxStep=0; dzStep=0; }
    else if (entry.anchor) Object.assign(actor, { x: entry.anchor.x, z: entry.anchor.z });
    else if (traversal) {
      const step = traversal.move({ x: actor.x, y: feetOf(actor), z: actor.z, velocityY: entry.velocityY ?? 0 }, dxStep, dzStep, dt, .4, 1.8, vehicleSolids);
      Object.assign(actor, { x: step.x, z: step.z, y: step.y + 1.75 }); entry.velocityY = step.velocityY;
    } else Object.assign(actor, move(actor, dxStep, dzStep, .4, [...groundObstacles, ...vehicleSolids]));
    if (navigator && !visible && !riding && !entry.anchor && !ordered && !committed && !mission && !entry.navigation?.path.length && !entry.navigation?.pending) {
      const intended=Math.hypot(wantedX,wantedZ),actual=Math.hypot(actor.x-beforeMove.x,actor.z-beforeMove.z),blocked=entry.blocked??={time:0,until:0,last:-Infinity,tries:0,side:1,dodge:0};
      blocked.time=intended>.02 && actual<intended*BOT_TACTICS.blocked.progress ? blocked.time+dt : 0;
      if (blocked.time>BOT_TACTICS.blocked.after) {
        // First a route. Blocked again soon after, there was none to be had from here (hard against a wall or a
        // column): step out to one side, then the other, then straight back off it, and try again from there.
        blocked.tries=elapsed-blocked.last<BOT_TACTICS.blocked.again ? blocked.tries+1 : 0;
        blocked.time=0; blocked.last=elapsed; blocked.until=elapsed+BOT_TACTICS.blocked.route;
        if (blocked.tries>0) { const turn=blocked.tries%3; blocked.side=turn===1?1:turn===2?-1:0; blocked.dodge=elapsed+(turn?BOT_TACTICS.blocked.sidestep:BOT_TACTICS.blocked.backstep); }
      }
    }
    // Down behind low cover once there, or on one knee in the open: applied once this step is over, since the shot
    // below is aimed from standing eye height.
    if (post?.crouched && ownShelter && Math.hypot(post.x - actor.x, post.z - actor.z) < .8 || kneel && !riding && !entry.anchor) entry.stanceNext = lying ? 'prone' : 'crouch';
    // Getting down on its belly or up off it takes the gun off the target for a moment.
    if ((entry.stanceNext === 'prone') !== (stanceWas === 'prone')) entry.sprintOut = Math.max(entry.sprintOut ?? 0, elapsed + BOT_MOVES.settle);
    if (errand?.low) entry.stanceNext = 'crouch';
    if (entry.footing && engaged) balkBotFooting(entry.footing, Math.hypot(dxStep, dzStep), Math.hypot(actor.x - beforeMove.x, actor.z - beforeMove.z), dt);
    if (entry.navigation?.path.length && !ordered) {
      const intended=Math.hypot(dxStep,dzStep),actual=Math.hypot(actor.x-beforeMove.x,actor.z-beforeMove.z);
      entry.navigation.stuck=intended>.02 && actual<intended*.2 ? (entry.navigation.stuck??0)+dt : 0;
      if (entry.navigation.stuck>1.5) {entry.navigation.path=[];entry.navigation.retry=0;}
    }
    const stride = entry.anchor || riding ? 0 : Math.hypot(dxStep, dzStep) / Math.max(1e-6, role.speed * dt);
    // Eyes on a contact, or on a last known position worth walking toward; otherwise
    // the way it is going, level, and held still when standing. Never the point it
    // is standing on, whose bearing is noise and whose pitch is its own boots.
    const bearing = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(line.y, Math.max(horizontal, .75)) };
    // Ears: footsteps close by turn its head, whoever it could not see making them.
    if (!visible && elapsed - (entry.noticed?.checked ?? -Infinity) >= BOT_SENSES.steps.every) {
      const drowned = !!liveProps?.drowned(actor, elapsed);
      const stepping = enemies.filter(m => !drowned && botHearsSteps(distance(actor, m.actor) / ((entry.talent?.ears ?? 1) * botHearing(around)), m.actor.y - actor.y, m.speed ?? 0, !!m.actor.vehicle || spottingStance(m.actor.prone, m.actor.y, m.actor.ground ?? floorAt(m.actor)) !== 'stand'))
        .sort((a, b) => distance(actor, a.actor) - distance(actor, b.actor))[0];
      entry.noticed = stepping ? { x: stepping.actor.x, z: stepping.actor.z, until: elapsed + BOT_SENSES.steps.look, checked: elapsed } : { x: entry.noticed?.x ?? 0, z: entry.noticed?.z ?? 0, until: entry.noticed?.until ?? 0, checked: elapsed };
    }
    // Whoever waved, until the answer is done.
    if (entry.greeting && (elapsed >= entry.greeting.until || entry.lastHurt > entry.greeting.since)) entry.greeting = undefined;
    const greeted = entry.greeting && (!visible || entry.greeting.hold) ? members.get(entry.greeting.id)?.actor : undefined;
    const noticed = !visible && entry.noticed && entry.noticed.until > elapsed ? entry.noticed : undefined;
    // Walking, a look to one side now and then; standing, a slow look about. Otherwise it would only ever see ahead.
    const walking = stride > .25, ahead = walking ? Math.atan2(-dxStep, -dzStep) : (entry.rest ??= actor.yaw);
    if (walking) entry.rest = undefined;
    const idle = walking ? sprinting ? 0 : advanceBotGlance(entry.glance ??= createBotGlance(tacticRandom), dt, tacticRandom) : Math.sin(elapsed * BOT_SENSES.watch.rate + actor.id.length + actor.id.charCodeAt(actor.id.length - 1)) * BOT_SENSES.watch.turn;
    const wanted = errand?.face ? { yaw: Math.atan2(actor.x - errand.face.x, actor.z - errand.face.z), pitch: Math.atan2(errand.face.y - actor.y, Math.max(.75, Math.hypot(errand.face.x - actor.x, errand.face.z - actor.z))) } : escaping && !exit || errand && entry.errand?.kind !== 'knife' ? { yaw: stride > .25 ? Math.atan2(-dxStep, -dzStep) : actor.yaw, pitch: 0 }
      : !visible && elapsed < (entry.startleUntil ?? 0) ? { yaw: actor.yaw, pitch: actor.pitch }
      : gas ? bearingTo(actor, gas)
      : greeted?.alive ? { yaw: Math.atan2(actor.x - greeted.x, actor.z - greeted.z), pitch: 0 }
      : noticed ? { yaw: Math.atan2(-(noticed.x - actor.x), -(noticed.z - actor.z)), pitch: 0 }
      : gaze !== undefined && !visible ? { yaw: gaze, pitch: 0 }
      : visible || searching && horizontal >= BOT_TURN.arrive && tactics.tactic !== 'search' ? bearing
      : { yaw: ahead + idle, pitch: 0 };
    Object.assign(actor, botTurn(actor, wanted, dt));
    const aligned = botAligned(actor, bearing);
    // An event's crew may not open fire before the event has been announced; a bot waiting its turn on a player holds fire.
    const reaction = Math.max(.1, (role.reaction + (entry.rank?.reaction ?? 0)) * (entry.talent?.reaction ?? 1) * mood.reaction);
    // Both hands are full. It puts the thing down for somebody near, or who has hurt it; anybody else it walks away from.
    const burdened = laden && !(enemy && horizontal <= BOT_STOCK.putsDown) && elapsed - entry.lastHurt > BOT_STOCK.stung;
    if (gas && !escaping && !errand && !burdened && !actor.carrying && !entry.greeting?.hold && elapsed >= (entry.sprintOut ?? 0) && elapsed >= (entry.startleUntil ?? 0) && !(entry.temporary && elapsed < entry.temporary.from) && botAligned(actor, bearingTo(actor, gas)))
      fireAtGas(entry, gas, (Number.isFinite(intent.spread) ? clamp(intent.spread, .005, .2) : .05) * mood.aim, dt);
    if (environment?.passive || escaping || errand || tooFar || burdened || !visible || entry.greeting?.hold || !intent.fire || elapsed < (entry.sprintOut ?? 0) || (entry.temporary && elapsed < entry.temporary.from) || (!aircraft && (!enemy || !takeTurn(entry, enemy)))) { entry.aimFocus = advanceBotAimFocus(entry.aimFocus, undefined, dt); entry.reaction = reaction; entry.target = ''; entry.burst = 0; return; }
    // Aim only settles while the muzzle is on the target: a long swing costs time, not just a turn.
    entry.aimFocus = advanceBotAimFocus(entry.aimFocus, focusKey, aligned ? dt : 0);
    if (entry.target !== targetId) {
      const prepared = !aircraft && enemy && (confirmed?.actor.id === enemy.actor.id || informed(enemy.actor.id, enemy.actor));
      entry.target = targetId!; entry.reaction = Math.max(.1, (reaction + random() * .3) * (prepared ? BOT_INTEL.reactionScale : 1) * (aircraft ? 1 : botCloseReaction(horizontal))); entry.burst = 0;
      const call = entry.operator?.call;
      if (call && enemy && elapsed - (entry.calledAt ?? -Infinity) >= call.again) { entry.calledAt = elapsed; entry.reaction += call.hold; say(actor.id, call.line, 'contact'); }
    }
    entry.reaction -= dt;
    if (entry.reaction <= 0 && aligned) {
      // Recheck at the trigger: a cached visual sample or recon ping cannot authorize fire through new cover.
      if (enemy && !aircraft && !seesThreat(entry, enemy, weaponRange(entry.spec ?? FPS_WEAPONS[actor.weapon]), ARENA_SIGHT_RECHECK)) return;
      if (enemy && !aircraft && !environment?.passive && botStabs(entry, enemy)) { entry.burst = 0; entry.reaction = KNIFE.recover; return; }
      // Bursts at the weapon's own cycle, then a pause the role decides.
      // Across a room, the trigger held down (BOT_HOSE).
      const hose = !aircraft && !!entry.spec && botHoses(entry.spec, horizontal);
      // Kneeling or lying, the round leaves from where its eye is, and the gun kicks less, by the player's own shares.
      const low = entry.stanceNext, muzzle = low ? { ...actor, y: actor.y - (1.75 - (low === 'prone' ? PRONE_EYE_HEIGHT : BOT_COVER.crouchEye)) } : actor;
      const kick = (low ? STANCE_RECOIL_MULTIPLIERS[low] : 1) * (entry.talent?.control ?? 1);
      // Only a head over a wall in view (`exposedRise`).
      const rise = !aircraft && enemy ? exposedRise(entry, enemy) : 0;
      if (entry.burst <= 0) {
        const [least, most] = hose ? BOT_HOSE.rounds : role.burst ?? [1, 1], drawn = least + Math.floor(random() * (most - least + 1));
        // As long as it can hold the gun on the target: longer kneeling or lying, in better hands, with a gun that kicks less.
        entry.burst = hose || !entry.spec ? botBurstRounds(role.id, horizontal, drawn) : botBurstRounds(role.id, horizontal, drawn, botBurstEase(entry.spec, kick)); entry.burstFired = 0;
        // A star picks the head for some of its bursts. Drawn only by one who can, so nobody else's match changes.
        entry.headAim = !!entry.talent?.head && !aircraft && !enemy?.actor.prone && random() < entry.talent.head;
        if (mood.lesson && !aircraft) { entry.burst = 1; entry.headAim = !enemy?.actor.prone; }
        // Over a wall, a burst goes at the body out of habit and into the wall, or at the head that shows: more often the
        // longer it has had its sights on them, and sooner for a sharper eye. Drawn only then, so nobody else's match changes.
        const settled = Math.min(1, (entry.aimFocus?.exposure ?? 0) / (OVER_COVER_HEAD.settle * (entry.talent?.aim ?? 1)));
        entry.overHead = rise > 0 && random() < Math.min(.9, OVER_COVER_HEAD.first + (OVER_COVER_HEAD.settled - OVER_COVER_HEAD.first) * settled + (entry.talent?.head ?? 0));
      }
      // The role's aim error, steadier with rank, wide on first sight and against a mover; recoil opens it through a burst.
      // A star's is smaller, settles sooner, and its next burst follows sooner; a dud's the other way.
      const base = (Number.isFinite(intent.spread) ? clamp(intent.spread, 0.005, 0.2) : 0.05) * (entry.rank?.aim ?? 1) * (entry.talent?.aim ?? 1) * mood.aim * botAimScale((entry.aimFocus?.exposure ?? 0) / (entry.talent?.aim ?? 1), botTransverseSpeed(direction, aircraft?.velocity ?? enemy?.velocity), stride * (entry.talent?.moving ?? 1), horizontal, onHostSide(actor) ? 'normal' : difficulty());
      const spread = (entry.spec ? botShotSpread(base, kick !== 1 ? { ...entry.spec, recoil: entry.spec.recoil * kick } : entry.spec, entry.burstFired) : base) * botFlinchSpread(entry.flinch, elapsed) * (elapsed < shakenUntil && entry.actor.faction === 'mercenaries' && entry !== boss?.entry ? COMMANDER.spread : 1);
      // Over a wall, the head or the body behind it, as drawn for the burst; otherwise the chest, or a star's pick of the head.
      const lift = rise > 0 ? entry.overHead ? rise : 0 : entry.headAim && !aircraft && !enemy?.actor.prone ? BOT_HEAD_ABOVE_CHEST : 0;
      const chest = { x: line.x + actor.x, y: line.y + actor.y + lift, z: line.z + actor.z };
      const aim = aircraft ? leadPoint(entry, muzzle, chest, aircraft.velocity) : leadRay(entry, muzzle, enemy!, chest);
      // Not through a vehicle nobody hostile is in: a soldier waiting by its own helicopter used to shoot it out
      // from under its crew to get at someone on the far side.
      // (Its own side's: one it is standing against does not count, nor does a wreck or a stranger's car.)
      if (!aircraft && vehicles.some(v => { const friendly = v.faction === actor.faction || v.occupants.some(id => !!id && !!members.get(id) && !hostile(actor, members.get(id)!.actor));
        const hull = friendly ? vehicleRayDistance(v, actor, aim) : Infinity; return hull >= 1 && hull < Math.hypot(line.x, line.y, line.z); })) return;
      shoot(actor.id, muzzle, { x: aim.x + (random() - 0.5) * spread, y: aim.y + (random() - 0.5) * spread, z: aim.z + (random() - 0.5) * spread }, actor.weapon);
      entry.burst--; entry.burstFired++;
      if (entry.quirk === 'reload' && entry.burst <= 0 && gun && gun.magazine < capacity) { startReload(entry, actor.weapon); if (actor.habit !== 'reload') caught(entry, 'reload'); }
      const drawn = random(), pause = hose ? BOT_HOSE.pause[0] + drawn * (BOT_HOSE.pause[1] - BOT_HOSE.pause[0]) : ((Number.isFinite(intent.shotDelay) ? clamp(intent.shotDelay, 0.1, 5) : 0.5) + drawn * 0.15) * (entry.talent?.reaction ?? 1) * mood.reaction;
      entry.reaction = entry.burst > 0 && entry.spec ? hose ? entry.spec.interval - 1e-6 : botFireCadence(entry.spec) : Math.max(pause, entry.spec?.interval ?? 0);
    }
  }
  const bearingTo = (from: ArenaPoint, to: ArenaPoint) => ({ yaw: Math.atan2(from.x - to.x, from.z - to.z), pitch: Math.atan2(to.y - from.y, Math.max(.75, Math.hypot(to.x - from.x, to.z - from.z))) });
  /**
   * The gas cylinder a bot means to shoot, if it has lost somebody beside one
   * and thought of it (bot-gas): by where it last saw them, with a clear shot
   * at the cylinder and nothing between the cylinder and that place.
   */
  function gasShot(entry: InternalActor): ArenaPoint | undefined {
    const { actor, lastContact: lost } = entry;
    if (!liveProps || environment?.passive || !entry.spec || !lost?.id || elapsed - lost.time > BOT_GAS.memory) return entry.gas = undefined;
    const them = members.get(lost.id);
    // Dead, back at the start, or just landed with a shield up: nobody to shoot it for.
    if (!them?.actor.alive || them.actor.deaths !== lost.life || !them.actor.bot && elapsed < (them.shieldUntil ?? 0)) return entry.gas = undefined;
    let gas = entry.gas;
    if (gas?.id !== lost.id || gas.lost !== lost.time) {
      // Drawn only with one there to shoot, so nobody else's match changes.
      if (!gasBeside(liveProps.sites, liveProps.states, elapsed, actor, lost).length) return entry.gas = undefined;
      gas = entry.gas = { id: lost.id, lost: lost.time, looked: -Infinity, ready: BOT_GAS.think * (entry.talent?.reaction ?? 1), rounds: 0,
        keen: tacticRandom() < gasThought({ grade: entry.rank?.grade, talent: entry.talent?.level, elite: !!entry.role && isEliteRole(entry.role.id) }) };
    }
    if (!gas.keen || gas.rounds >= BOT_GAS.rounds) return undefined;
    const clearTo = (from: ArenaPoint, to: ArenaPoint) => { const d = distance(from, to); return d < .4 || worldWallDistance(from, { x: (to.x - from.x) / d, y: (to.y - from.y) / d, z: (to.z - from.z) / d }, d) >= d - .3; };
    if (elapsed - gas.looked >= BOT_GAS.look && gas.i === undefined) {
      gas.looked = elapsed;
      gas.i = gasBeside(liveProps.sites, liveProps.states, elapsed, actor, lost).find(g => clearTo(actor, g.at) && clearTo(g.at, { x: lost.x, y: lost.y - .65, z: lost.z }))?.i;
    }
    if (gas.i === undefined) return undefined;
    const state = liveProps.states.get(gas.i);
    if (state && (state.phase === 'gone' || !gasTwice({ talent: entry.talent?.level }))) { gas.rounds = BOT_GAS.rounds; return undefined; }
    return gasBelly(liveProps.sites[gas.i], state, elapsed);
  }
  function fireAtGas(entry: InternalActor, at: ArenaPoint, spread: number, dt: number) {
    const { actor } = entry, gas = entry.gas!, state = liveProps!.states.get(gas.i!);
    gas.ready -= dt;
    if (gas.ready > 0 || state && elapsed - state.at < BOT_GAS.again) return;
    const far = distance(actor, at), off = botShotSpread(spread * (entry.rank?.aim ?? 1) * (entry.talent?.aim ?? 1) * botAimScale(BOT_GAS.settled, 0, 0, far, onHostSide(actor) ? 'normal' : difficulty()), entry.spec!, 0) * botFlinchSpread(entry.flinch, elapsed);
    // Not through somebody of its own, nor a vehicle of theirs.
    const line = leadPoint(entry, actor, at);
    if ([...members.values()].some(m => { if (m === entry || !m.actor.alive || m.reserve || hostile(actor, m.actor)) return false; const along = (m.actor.x - actor.x) * line.x + (m.actor.z - actor.z) * line.z; return along > 0 && along < far && Math.hypot(m.actor.x - actor.x - line.x * along, m.actor.z - actor.z - line.z * along) < .6; })
      || vehicles.some(v => { const hull = v.faction === actor.faction ? vehicleRayDistance(v, actor, line) : Infinity; return hull >= 1 && hull < far; })) return;
    const before = actor.shots;
    shoot(actor.id, actor, { x: line.x + (random() - .5) * off, y: line.y + (random() - .5) * off, z: line.z + (random() - .5) * off }, actor.weapon);
    if (actor.shots !== before) { gas.rounds++; gas.ready = Math.max(.25, botFireCadence(entry.spec!)); }
  }
  /**
   * Where a bot points to hit `enemy` at `chest` with a travelling round: ahead
   * by its rank's share of the target's travel during the flight, and up by the
   * round's drop over it.
   */
  function leadRay(entry: InternalActor, from: ArenaPoint, enemy: InternalActor, chest: ArenaPoint) {
    return leadPoint(entry, from, chest, enemy.velocity);
  }
  function leadPoint(entry: InternalActor, from: ArenaPoint, chest: ArenaPoint, motion?: { x: number; y?: number; z: number }) {
    const ballistics = entry.spec?.ballistics ?? entry.weapons[entry.actor.weapon]?.ballistics;
    const range = Math.hypot(chest.x - from.x, chest.y - from.y, chest.z - from.z);
    const flight = ballistics && !isInstant(ballistics) ? range / ballistics.velocity : 0, lead = clamp((entry.rank?.lead ?? .6) + (entry.talent?.lead ?? 0), 0, 1) * flight, velocity = motion ?? { x: 0, z: 0 };
    const point = { x: chest.x + velocity.x * lead - from.x, y: chest.y + (velocity.y ?? 0) * lead + .5 * (ballistics?.drop ?? 0) * flight * flight - from.y, z: chest.z + velocity.z * lead - from.z };
    const length = Math.hypot(point.x, point.y, point.z) || 1;
    return { x: point.x / length, y: point.y / length, z: point.z / length };
  }
  /** A player's spawn shield as the snapshot carries it: seconds left, while it holds. */
  /** A player's wait for HQ's next transport, as the snapshot carries it. */
  const reinforceOf = (m: InternalActor) => {
    const wait = m.reinforcedAt !== undefined && m.reinforcedAt <= elapsed ? ORDER_TUNING.reinforce.cooldown - (elapsed - m.reinforcedAt) : 0;
    return !m.actor.bot && wait > 0 ? { reinforceIn: Math.ceil(wait) } : {};
  };
  const shieldOf = (m: InternalActor) => {
    // A respawn descent holds it for longer, but it only starts to count down on landing.
    const shield = Math.round(Math.min(SPAWN_SHIELD_SECONDS, Math.max(0, (m.shieldUntil ?? 0) - elapsed)) * 100) / 100;
    return (teamArea || environment?.freeForAll || !m.actor.bot) && m.actor.alive && shield > 0 ? { shield } : {};
  };
  /**
   * Whether a bot may fire on `enemy`: always on a bot, and on a player only
   * once their spawn shield is down and while it holds one of BOT_AIM.shooters
   * turns. A bot without a turn starts its aim afresh when it gets one.
   */
  function takeTurn(entry: InternalActor, enemy: InternalActor) {
    if (enemy.actor.bot) return true;
    if (elapsed < (enemy.shieldUntil ?? 0)) return false;
    if (entry.talent?.eager) return true;
    const id = enemy.actor.id, held = entry.turn?.target === id && entry.turn.until > elapsed;
    if (!held && [...members.values()].filter(m => m !== entry && m.actor.alive && m.turn?.target === id && m.turn.until > elapsed).length >= BOT_AIM.shooters) return false;
    entry.turn = { target: id, until: elapsed + BOT_AIM.shooterHold }; return true;
  }
  /** Lets go of the gun and does it. Nobody can in water, in a vehicle, lying down, or with the knife out. */
  function pose(entry: InternalActor, id: GestureId) {
    const { actor } = entry; if (!canKnife(entry) || isHeavy(actor.carrying) || actor.prone || actor.knife || entry.away !== undefined) return false;
    if (!actor.bot) stopReload(entry, actor.weapon);
    actor.gesture = { id, at: elapsed }; entry.posing = { shots: actor.shots, x: actor.x, z: actor.z }; return true;
  }
  function stepGestures() {
    for (const entry of members.values()) {
      const { actor } = entry, g = actor.gesture, posing = entry.posing, due = entry.gestureDue;
      if (g) {
        const age = elapsed - g.at;
        if (posing && g.id === 'sit' && posing.low === undefined && age >= GESTURE.settle) posing.low = actor.y;
        if (!posing || !canKnife(entry) || actor.prone || actor.knife || actor.shots !== posing.shots || entry.lastHurt > g.at || age >= GESTURE_SECONDS[g.id]
          || g.id === 'sit' && (Math.hypot(actor.x - posing.x, actor.z - posing.z) > GESTURE.stray || posing.low !== undefined && actor.y > posing.low + GESTURE.rise)) { delete actor.gesture; entry.posing = undefined; }
      }
      if (due && elapsed >= due.at) { entry.gestureDue = undefined; if (actor.gesture || ducking(entry) || !pose(entry, due.id)) entry.greeting = undefined; }
    }
  }
  /** What the bots who see a player's gesture make of it: a teammate does it back, and an enemy takes a wave as cheek. */
  function answerGesture(caller: InternalActor, id: GestureId) {
    const due = (m: InternalActor, back: GestureId, hold?: true) => {
      const at = elapsed + GESTURE.after + barkRandom() * GESTURE.more;
      m.gestureDue = { id: back, at }; m.greeting = { id: caller.actor.id, since: elapsed, until: at + GESTURE_SECONDS[back], ...(hold ? { hold } : {}) };
    };
    const near = (m: InternalActor) => distance(m.actor, caller.actor);
    // Facing them if anybody is: a salute to somebody's back is no answer.
    const away = (m: InternalActor) => { const d = near(m) || 1; return (-(caller.actor.x - m.actor.x) * Math.sin(m.actor.yaw) - (caller.actor.z - m.actor.z) * Math.cos(m.actor.yaw)) / d > .2 ? 0 : 1; };
    const bots = [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.reserve && m.away === undefined && clearTo(m.actor, caller.actor));
    const mate = bots.filter(m => !hostile(caller.actor, m.actor) && near(m) <= GESTURE.mate && !m.errand && !m.heal && !m.gestureDue && !m.actor.gesture && canKnife(m) && elapsed - (m.lastFight ?? -Infinity) > MANNERS.calm)
      .sort((a, b) => away(a) - away(b) || near(a) - near(b))[0];
    if (mate) due(mate, answerTo(id));
    const foes = bots.filter(m => hostile(caller.actor, m.actor) && near(m) <= GESTURE.foe);
    if (id === 'wave' && foes.length) {
      const polite = foes.find(m => GENTLEMEN.includes(m.callsign ?? '') && m.greeted !== m.actor.deaths && !ducking(m) && canKnife(m));
      if (polite) { polite.greeted = polite.actor.deaths; due(polite, 'wave', true); } else answerCallout(caller, 'taunt');
    } else if (id === 'thumbs' || id === 'salute') answerCallout(caller, 'praise');
  }
  /** Answers owed to players' callouts, and now and then a quiet soldier near a player passing the time. */
  function stepBarks(dt: number) {
    stepChat(dt); stepBobbing(); stepMoods(); stepGestures();
    for (let i = replies.length - 1; i >= 0; i--) {
      if (replies[i].at > elapsed) continue;
      const [reply] = replies.splice(i, 1), entry = members.get(reply.id);
      if (entry) bark(entry, reply.event);
    }
    if ((idleIn -= dt) > 0) return;
    const [low, high] = BARK_TUNING.idleEvery; idleIn = low + barkRandom() * (high - low);
    const humans = [...members.values()].filter(m => !m.actor.bot && m.actor.alive), near = (m: InternalActor) => Math.min(Infinity, ...humans.map(h => distance(h.actor, m.actor)));
    const calm = [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.reserve && !m.heal && !m.temporary && elapsed - (m.lastFight ?? -Infinity) > BARK_TUNING.calm && near(m) <= BARK_TUNING.idleRange)
      .sort((a, b) => near(a) - near(b))[0];
    if (calm) bark(calm, 'idle');
  }
  /**
   * A player's callout from the wheel, by id. Returns what was said (no words, for a gesture), or null
   * when the id is unknown or the player is speaking too soon. The fallen may
   * speak (that is when most people say "Knn"), but point at nothing. A
   * callout that asks for a reply gets one from the nearest bot that would
   * give it: a friendly for an order, an enemy within earshot for a taunt.
   */
  function callout(id: string, calloutId: string, at?: ArenaPoint): ArenaBark | null {
    const entry = members.get(id), spoken = getPlayerCallout(calloutId);
    if (!entry || entry.actor.bot || !spoken || elapsed - (entry.lastCallout ?? -Infinity) < CALLOUT_COOLDOWN) return null;
    if (spoken.gesture) {
      if (!pose(entry, spoken.gesture)) return null;
      entry.lastCallout = elapsed; answerGesture(entry, spoken.gesture); return { id: '', actor: id, text: '', kind: 'callout', callout: spoken.id };
    }
    entry.lastCallout = elapsed;
    const text = spoken.lines[Math.min(spoken.lines.length - 1, Math.floor(barkRandom() * spoken.lines.length))];
    const mark = spoken.ping && entry.actor.alive && at && finitePoint(at) ? { x: clamp(at.x, bounds.minX, bounds.maxX), y: clamp(at.y, 0, 124), z: clamp(at.z, bounds.minZ, bounds.maxZ) } : undefined;
    const outcome = spoken.order ? giveOrder(entry, spoken.order, mark) : undefined;
    const said = say(id, text, 'callout', { callout: spoken.id, ...(mark ? { at: mark } : {}), ...(outcome ? { order: outcome } : {}) });
    if (spoken.chat) answerCallout(entry, spoken.chat);
    if (spoken.reply) {
      const listener = [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.reserve && hostile(entry.actor, m.actor) && distance(m.actor, entry.actor) <= BARK_RANGE.overheard)
        .sort((a, b) => distance(a.actor, entry.actor) - distance(b.actor, entry.actor))[0];
      if (listener && !replies.some(r => r.id === listener.actor.id)) replies.push({ id: listener.actor.id, event: 'taunted', at: elapsed + .7 + barkRandom() * .6 });
    }
    return said;
  }
  /** Friendly soldiers within order range of a player, nearest first, as many as take one. */
  function alliesOf(caller: InternalActor) {
    return [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.reserve && !m.temporary && !hostile(caller.actor, m.actor) && distance(m.actor, caller.actor) <= ORDER_TUNING.range)
      .sort((a, b) => distance(a.actor, caller.actor) - distance(b.actor, caller.actor)).slice(0, ORDER_TUNING.most);
  }
  /** The nearest ally who took an order says so, in the words for that order and their rank. */
  function acknowledge(ally: InternalActor | undefined, kind: OrderKind) {
    if (!ally) return;
    const lines = ORDER_ACKS[kind][RANK_IDS[clamp((ally.actor.rank ?? 2) - 1, 0, 2)]];
    say(ally.actor.id, lines[Math.min(lines.length - 1, Math.floor(barkRandom() * lines.length))], 'ack');
  }
  /**
   * Carries out an order from the wheel (squad-orders) and says how it went:
   * how many allies took it and, where something stopped it, why. The fallen
   * give no orders.
   */
  function giveOrder(caller: InternalActor, kind: OrderKind, at?: ArenaPoint): { allies: number; note?: string } {
    if(hardpoint)return {allies:0,note:'Squad assigned to control stations.'};
    if (stock) return { allies: 0, note: 'Squad is busy with the stock take.' };
    if (!caller.actor.alive) return { allies: 0, note: 'You are down. Nobody takes orders from the fallen.' };
    if (kind === 'reinforce') return callReinforcements(caller);
    const allies = alliesOf(caller);
    if (!allies.length) return { allies: 0, note: `No allies within ${ORDER_TUNING.range} m.` };
    if (kind === 'focus') {
      const mark = at ?? caller.actor;
      const target = [...members.values()].filter(m => m.actor.alive && !m.reserve && hostile(caller.actor, m.actor) && Math.hypot(m.actor.x - mark.x, m.actor.z - mark.z) <= ORDER_TUNING.focus.reach)
        .sort((a, b) => Math.hypot(a.actor.x - mark.x, a.actor.z - mark.z) - Math.hypot(b.actor.x - mark.x, b.actor.z - mark.z))[0];
      if (!target) return { allies: 0, note: 'No enemy near where you pointed.' };
      for (const ally of allies) ally.focus = { id: target.actor.id, until: elapsed + ORDER_TUNING.focus.seconds, since: elapsed };
      acknowledge(allies[0], kind);
      return { allies: allies.length, note: `Target: ${target.actor.name}.` };
    }
    allies.forEach((ally, slot) => {
      ally.order = { ...standingOrder(kind, caller.actor.id, elapsed, slot, allies.length, caller.actor, ally.actor, at), since: elapsed };
      // A new order replaces the old, and a hold or a scatter drops a focus target too.
      if (kind === 'hold' || kind === 'scatter') ally.focus = undefined;
    });
    acknowledge(allies[0], kind);
    return { allies: allies.length };
  }
  /**
   * HQ sends a transport with a fresh fireteam to land near the caller, who
   * then gather on them. Only where the district has transports, and at most
   * one per player per cooldown.
   */
  function callReinforcements(caller: InternalActor): { allies: number; note?: string } {
    if (!environment?.reinforcements) return { allies: 0, note: 'HQ: No transports out here. Nobody is coming.' };
    if (facilities) {
      const post = facilities.sites.find(s => s.kind === 'command' && facilityOperational(s, caller.actor.faction));
      return { allies: 0, note: post ? `HQ: Reinforcements deploy at ${post.name}. Next wave in ${Math.ceil(post.deployIn)} s, subject to supplies and a clear exit.` : 'HQ: Command posts offline. Reserve transports arrive on the slower reserve schedule. Secure or rebuild a post.' };
    }
    const { cooldown, squad, drop } = ORDER_TUNING.reinforce, last = caller.reinforcedAt;
    // A rematch rewinds the clock; a transport "sent" after now is from the last match.
    if (last !== undefined && last <= elapsed && elapsed - last < cooldown) return { allies: 0, note: `HQ: Negative. Next transport in ${Math.ceil(cooldown - (elapsed - last))} s.` };
    const room = Math.min(squad, regularLimit - [...members.values()].filter(m => m.actor.bot && !m.temporary).length, Math.max(0, MAX_ARENA_ACTORS - members.size - 1));
    if (room <= 0) return { allies: 0, note: 'HQ: Negative. Every seat is out already.' };
    const from = { x: caller.actor.x, z: caller.actor.z }, [near] = TRANSPORT_DROP_RANGE;
    const close = validSpawns.filter(p => { const d = Math.hypot(p.x - from.x, p.z - from.z); return d >= near && d <= drop; });
    const view = { humans: [from], bounds, clearRun, openSky };
    const plan = (close.length ? planTransport({ ...view, drops: close }, random) : null) ?? planTransport({ ...view, drops: validSpawns }, random);
    const descriptor = plan && startEvent({ ...plan, seed: Math.floor(random() * 0xffffffff) >>> 0, intensity: 1, troops: room, faction: PLAYER_FACTION });
    if (!descriptor) return { allies: 0, note: 'HQ: Negative. No way in to your position.' };
    const home = factionHeat?.sectorAt(descriptor.target.x, descriptor.target.z)?.id;
    for (let slot = 0; slot < room; slot++) {
      const member = enlist(true, PLAYER_FACTION);
      member.ride = { event: descriptor.id, slot }; member.reportTo = caller.actor.id; if (home) member.home = home;
    }
    transports.get(descriptor.id)!.passengers = room;
    caller.reinforcedAt = elapsed;
    const meters = Math.round(Math.hypot(descriptor.target.x - from.x, descriptor.target.z - from.z) / 5) * 5;
    return { allies: room, note: `HQ: ${plan!.kind === 'transport-land' ? 'Truck' : 'Helicopter'} inbound with ${room}, landing ${meters} m out. They will find you.` };
  }
  /** Off the transport: a player's fireteam goes looking for them. */
  function reportIn(member: InternalActor, slot: number, count: number) {
    const caller = member.reportTo ? members.get(member.reportTo) : undefined; member.reportTo = undefined;
    if (!caller?.actor.alive) return;
    member.order = { ...standingOrder('gather', caller.actor.id, elapsed, slot, count, caller.actor, member.actor), until: elapsed + ORDER_TUNING.reinforce.follow, since: elapsed };
    if (slot === 0) acknowledge(member, 'reinforce');
  }
  /** The enemy a player told this bot to go after, while it lives and the order holds. */
  /**
   * The one a named bot is sore at, if they are about, and whether it can see them: then it leaves whoever it was
   * shooting at for them, unless that one is a good deal nearer. It looks round for them once a second, no more.
   */
  function soreTarget(entry: InternalActor, enemies: readonly InternalActor[], dt: number) {
    const most = entry.actor.sore, target = most ? enemies.find(m => m.actor.id === most.id) : undefined;
    if (!most || !target) return undefined;
    if (!entry.soreLook || elapsed - entry.soreLook.at >= BOT_GRUDGE.look) {
      const { actor } = entry, mx = target.actor.x - actor.x, mz = target.actor.z - actor.z, far = Math.hypot(mx, mz);
      const other = entry.target ? enemies.find(m => m.actor.id === entry.target) : undefined;
      entry.soreLook = { at: elapsed, seen: far <= weaponRange(entry.spec ?? FPS_WEAPONS[actor.weapon]) && (!other || other === target || distance(actor, other.actor) > far * (1 - BOT_GRUDGE.nearer * most.level))
        && botAttentionOn(bearingError(actor.yaw, Math.atan2(-mx, -mz)), far, entry.target === target.actor.id) > 0 && seesThreat(entry, target, weaponRange(entry.spec ?? FPS_WEAPONS[actor.weapon]), dt) };
    }
    return { target, seen: entry.soreLook.seen, level: most.level };
  }
  function focusTarget(entry: InternalActor) {
    const focus = entry.focus;
    if (!focus) return undefined;
    const target = members.get(focus.id);
    if (focus.until <= elapsed || focus.since > elapsed || !target?.actor.alive || target.reserve || !hostile(entry.actor, target.actor)) { entry.focus = undefined; return undefined; }
    return target;
  }
  /** This tick's step on a standing order, or null when it has none or is where it should be; a hold stands still. */
  function orderedStep(entry: InternalActor, speed: number, dt: number) {
    const order = entry.order;
    if (!order) return null;
    const caller = members.get(order.by);
    if (order.until <= elapsed || order.since > elapsed || order.kind === 'gather' && !caller?.actor.alive) { entry.order = undefined; return null; }
    const step = orderStep(entry.actor, orderGoal(order, caller?.actor), order.slack, speed * (order.kind === 'scatter' ? ORDER_TUNING.scatter.pace : 1), dt);
    if (step) return step;
    // There: a scatter is done; a hold or a move stands its ground; a gather keeps its own feet near the caller.
    if (order.kind === 'scatter') { entry.order = undefined; return null; }
    return order.kind === 'gather' ? null : { dx: 0, dz: 0 };
  }
  let navigationDeadline = 0, navigationCursor = 0;
  function stepNavigation() {
    const pending=[...members.values()].filter(m=>m.actor.alive && m.navigation?.pending);
    if (!pending.length) return;
    navigationDeadline = performance.now() + NAVIGATION_BUDGET;
    let work=0;
    // Rotate the first job every tick; a large roster cannot starve its last squads.
    while (performance.now()<navigationDeadline && pending.length && work++<4000) {
      navigationCursor%=pending.length;
      const navigation=pending[navigationCursor].navigation!;
      const result=navigation.pending!.next();
      if (result.done) { navigation.path=result.value; navigation.pending=undefined; pending.splice(navigationCursor,1); }
      else navigationCursor++;
    }
    navigationCursor++;
  }
  function step(dt: number) {
    if (finished || !Number.isFinite(dt) || dt <= 0) return;
    navigationDeadline = performance.now() + NAVIGATION_BUDGET;
    threatCoverQueries = 0; shelterQueries = 0;
    dt = Math.min(dt, 0.25);
    for (const entry of members.values()) if (!entry.actor.bot && entry.actor.alive && entry.playing) {
      entry.actor.rentalTimeMs = (entry.actor.rentalTimeMs ?? 0) + dt * 1000;
      for (const weapon of new Set([...entry.weapons, ...(entry.spawnWeapons?.weapons ?? []), ...(entry.nextWeapons?.weapons ?? [])])) if (weapon.rentalRemainingMs !== undefined) weapon.rentalRemainingMs = Math.max(0, weapon.rentalRemainingMs - dt * 1000);
      for (const id of Object.keys(entry.equipmentRentals ?? {})) entry.equipmentRentals![id] = Math.max(0, entry.equipmentRentals![id] - dt * 1000);
    }
    const previousElapsed=elapsed;
    elapsed = environment?.endless || environment?.passive ? elapsed + dt : Math.min(duration + (overtime ? OVERTIME.seconds : 0), elapsed + dt); tick++;
    stepFacilities(dt); stepSquads(dt);
    // Wreck cleanup is independent of nearby players, facility supply and replacement safety.
    for (const v of vehicles) {
      const life = lifeOf(v);
      life.wreck = v.health <= 0 ? life.wreck + dt : 0;
      if (v.health <= 0 && !v.occupants.some(Boolean) && life.wreck >= WORLD_VEHICLES.despawnSeconds) v.despawned = true;
    }
    if (vehicleOptions?.openWorld) stepVehicleBrains(dt);
    if(merlion&&vehicleOptions)stepDragonBoatBrains();
    for (let remaining = dt; remaining > 1e-6; remaining -= Math.min(.05, remaining)) stepVehicles(Math.min(.05, remaining));
    if (vehicleOptions?.openWorld||merlion&&vehicleOptions) stepVehiclePickups(dt);
    stepRounds(dt);
    factionHeat?.step(dt);
    stepEvents(dt);
    if (levolution) levolution.step(elapsed, matchShare());
    stepProxies(dt);
    if (streaks) {
      for (let i = grenadeSystem.live.length - 1; i >= 0; i--) {
        const g = grenadeSystem.live[i]; if (streaks.intercept(g.caller, g.position)) grenadeSystem.live.splice(i, 1);
      }
      streaks.step(elapsed);
    }
    stepGrenades(dt);
    const waterOperator=merlion?.state.operator?members.get(merlion.state.operator):undefined;
    if(waterOperator&&arenaConditionModifiers(waterOperator.actor.conditions).frozen)merlion?.action(waterOperator.actor,'leave');
    merlion?.step(dt,[...members.values()].filter(m=>!m.reserve).map(m=>m.actor),(a,strength)=>{
      const entry=members.get(a.id)!;
      (entry.actor.conditions??={})['water-eyes']={strength,remaining:.24,seconds:.24};
      if(strength>.8){entry.target='';entry.burst=0;entry.aimFocus=undefined;}
    });
    botVehicleGeometry=undefined;
    for(const entry of members.values()) {
      const a=entry.actor;
      if(a.alive&&!a.vehicle&&!a.parachuting)for(const l of traversalWorld?.lifts??[]){
        const before=liftSample(l,elapsed-dt),eye=a.y-before.y;
        if(eye<.5||eye>2.8)continue;
        const threshold=liftDeparture(l,elapsed-dt,elapsed,{x:a.x,z:a.z,y:before.y});
        if(threshold){a.x=threshold.x;a.z=threshold.z;if(threshold.board)a.lift=l.id;}
      }
      const lift=a.alive&&!a.vehicle&&!a.parachuting?(traversalWorld?.lifts??[]).find(l=>{const eye=a.y-liftSample(l,elapsed-dt).y;return insideLift(l,a)&&eye>=.5&&eye<=2.8;}):undefined;
      if(lift){a.y+=liftSample(lift,elapsed).y-liftSample(lift,elapsed-dt).y;a.lift=lift.id;}
      else delete a.lift;
    }
    for (const entry of members.values()) {
      entry.movementBudget = Math.min(8, entry.movementBudget + 40 * dt);
      entry.swimBudget=Math.min(.25,(entry.swimBudget??.08)+SWIMMING.speed*dt);
      if (entry.actor.bailoutAt !== undefined && (!entry.actor.alive || entry.actor.vehicle || elapsed - entry.actor.bailoutAt >= BAILOUT_ROLL_SECONDS)) delete entry.actor.bailoutAt;
      if (!entry.actor.alive) {
        if (entry.away !== undefined && stayAway(entry, dt)) continue;
        entry.actor.respawnIn = Math.max(0, entry.actor.respawnIn - dt);
        // An event's crew does not come back: the body is cleared away once it has been seen to fall.
        if (entry.temporary) { if (entry.actor.respawnIn === 0) dismiss(entry.actor.id); continue; }
        if (entry.actor.respawnIn === 0) {
          // With reinforcements, a fallen bot comes back on a transport; only one left waiting too long walks back in.
          if (entry === boss?.entry) bossSpawn();
          else if (facilities && !entry.actor.bot) respawnPlayer(entry);
          else if (!environment?.reinforcements || !entry.actor.bot) spawn(entry);
          else { entry.waiting ??= elapsed; if (!facilities && !entry.ride && elapsed - entry.waiting > REINFORCEMENT_FALLBACK) spawn(entry); }
        }
        continue;
      }
      if (entry.parachute) { stepParachute(entry); continue; }
      if (entry.navalTransit) { stepNavalTransit(entry); continue; }
      const from = entry.lastAt ?? entry.actor, was = entry.velocity ?? { x: 0, z: 0 }, smooth = Math.min(1, dt * 6);
      const vx = clamp((entry.actor.x - from.x) / dt, -12, 12), vz = clamp((entry.actor.z - from.z) / dt, -12, 12);
      entry.velocity = { x: was.x + (vx - was.x) * smooth, z: was.z + (vz - was.z) * smooth }; entry.speed = Math.hypot(entry.velocity.x, entry.velocity.z); entry.still = entry.speed < .3 ? (entry.still ?? 0) + dt : 0;
      entry.lastAt = { x: entry.actor.x, z: entry.actor.z };
      if (entry.playing && !preparingPlayers.has(entry.actor.id)) {
        if (!environment?.endless) entry.actor.health = matchRegeneratedHealth(entry.actor.health, entry.healthMax, entry.lastHurt, elapsed, dt);
        else if (entry.debugRegen) entry.actor.health = regenerateHealth(entry.actor.health, entry.healthMax, Math.min(dt, elapsed - entry.lastHurt - FPS_REGEN_DELAY));
        advanceSecondWind(entry.actor, entry.healthMax, dt);
      }
      if (!entry.actor.bot) stepMeals(entry, dt);
      const food = entry.meals ? arenaFoodModifiers(entry.meals) : NO_FOOD;
      entry.ammo.forEach((state, index) => advanceWeapon(state, index, dt, entry.weapons, { reload: food.reloadRate * arenaConditionModifiers(entry.actor.conditions).reload, cycle: food.cycleRate }));
      if (entry.actor.bot && !entry.actor.transport && !seatOf(vehicles, entry.actor.id)) {
        if(!tryBoardDragonBoat(entry,dt)&&!stepMerlionBot(entry,dt))stepBot(entry, dt);
        if (entry.stanceNext && entry.actor.alive && !entry.lowered && !entry.heal) {
          entry.lowered = 1.75 - (entry.stanceNext === 'prone' ? PRONE_EYE_HEIGHT : BOT_COVER.crouchEye);
          entry.actor.y -= entry.lowered; entry.stance = entry.stanceNext; if (entry.stanceNext === 'prone') entry.actor.prone = true;
        }
        entry.stanceNext = undefined;
        const reloading = (entry.ammo[entry.actor.weapon]?.reloadRemaining ?? 0) > 0;
        if (reloading && !entry.barkReload) bark(entry, 'reloading');
        entry.barkReload = reloading;
      }
      if (finished) break;
    }
    if (!finished && !ladder && !environment?.endless && !environment?.passive && elapsed < duration) stepCentralDrop(previousElapsed);
    if (!finished) stepCommander();
    stepNavigation();
    stepBarks(dt);
    if(hardpoint && !finished) {
      const actors=[...members.values()].filter(m=>!m.reserve&&!preparingPlayers.has(m.actor.id)).map(m=>m.actor);
      const active=controlAt(elapsed,environment!.hardpoint!.sites).site;
      for(const entry of members.values())if(!preparingPlayers.has(entry.actor.id)&&inControlSite(entry.actor,active))entry.shieldUntil=0;
      hardpoint.step(previousElapsed,elapsed,actors,(actor,seconds)=>{const a=actor as ArenaActor;a.controlSeconds=Math.min(HARDPOINT_RULES.duration,(a.controlSeconds??0)+seconds);streaks?.hold(a.id,seconds);score?.hold(a.id,seconds,elapsed);});
      const scores=hardpoint.scores();
      if(Math.max(scores.alpha,scores.bravo)>=HARDPOINT_RULES.scoreLimit){finished=true;winner=teamWinner(scores);announce(`${winner} wins · control limit`);}
    }
    if (stock && !finished) stepStock();
    if (!environment?.endless && !environment?.passive && elapsed >= duration && !finished) {
      const leaders = [...members.values()].map(m => m.actor).sort((a, b) => ladderClimbed(b.ladder) - ladderClimbed(a.ladder) || b.kills - a.kills || a.deaths - b.deaths);
      const ahead = teamArea ? teamWinner(sideScores()) : leaders.length > 1 && ladderClimbed(leaders[0].ladder) === ladderClimbed(leaders[1].ladder) && leaders[0].kills === leaders[1].kills && leaders[0].deaths === leaders[1].deaths ? 'Draw' : leaders[0]?.name ?? 'Draw';
      if (ahead === 'Draw' && !overtime) {
        overtime = true; hardpoint?.overtime(OVERTIME.seconds);
        // The weapon drop was only ever out until the whistle, and nobody should be running for it now.
        centralDrop = undefined; incomingDrop = undefined; claimStart = undefined; contenders.clear();
        announce(`Overtime · ${overtimeRule(hardpoint ? 'hardpoint' : stock ? 'stock-take' : teamArea ? 'team-deathmatch' : ladder ? 'weapon-ladder' : 'free-for-all')}`);
      } else if (ahead !== 'Draw' || elapsed >= duration + OVERTIME.seconds) {
        finished = true; winner = ahead;
        announce(`${winner === 'Draw' ? 'Draw' : `${winner} wins`} · ${overtime ? 'overtime' : 'time limit'}`);
      }
    }
  }
  /**
   * Black Kite's commander (commander-arrival). `boss.view` is what every screen is told, from when he is sent for;
   * `boss.was` is the soldier whose place he took, to put back when the match starts over.
   */
  function sendForBoss(entry: InternalActor) {
    const at = bossLanding(), { actor } = entry;
    boss!.entry = entry;
    boss!.was = { role: entry.role, healthMax: entry.healthMax, absorption: entry.absorption, armorMax: entry.armorMax, insert: entry.insert, weapons: entry.weapons, allowedWeapons: entry.allowedWeapons, callsign: entry.callsign, talent: entry.talent, matchRank: entry.matchRank, slot: entry.slot };
    boss!.view = { name: boss!.cast.name, actor: actor.id, phase: 'inbound', since: elapsed, arrivals: 0, ...(at ? { at: { x: at.x, z: at.z }, air: true as const } : {}) };
    actor.respawnIn = COMMANDER.warning;
    if (at) startEvent({ kind: 'commander-drop', seed: Math.floor(random() * 0x100000000), target: at, heading: Math.floor(random() * 8) * Math.PI / 4, intensity: 1, faction: 'mercenaries' });
    announce('A Black Kite commander is on his way');
  }
  /** Open ground with nothing over it, off by itself but as near the middle as that allows, so that everybody sees him come down. */
  function bossLanding() {
    const middle = { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 };
    const open = (p: CombatPlane) => {
      const floor = patrolGround(p.x, p.z);
      return [[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]].every(([dx, dz]) => {
        const q = { x: p.x + dx, z: p.z + dz };
        return worldWallDistance({ ...q, y: floor + 2 }, { x: 0, y: 1, z: 0 }, COMMANDER.height + 6) >= COMMANDER.height + 5;
      });
    };
    const enemies = [...members.values()].filter(m => m.actor.alive && m.actor.team === 'alpha');
    const room = (p: CombatPlane) => Math.min(20, ...enemies.map(m => Math.hypot(m.actor.x - p.x, m.actor.z - p.z)));
    return [...teamArea!.patrols, ...validSpawns].filter(p => clearSpawn(p) && open(p))
      .map(p => ({ p, worth: room(p) * 3 - Math.hypot(p.x - middle.x, p.z - middle.z) })).sort((a, b) => b.worth - a.worth)[0]?.p;
  }
  /** He is due on his feet: under a canopy the first time, where there is sky for one, and from the side's own ground after that. */
  function bossSpawn() {
    const { entry, cast, view } = boss!; if (!entry || !view) return;
    if (!view.arrivals) {
      // He is a rifleman in the way he fights, since that is what his skill is measured against, in the plates the open world's commander wears, and no quicker on his feet in them.
      const { health, armor, absorption, stops, speed, medkits } = getArenaRole('elite-commander')!, role: ArenaRolePlugin = { ...getArenaRole('assault')!, health, armor, absorption, stops, speed, medkits, profile: cast.profile, armament: cast.armament };
      Object.assign(entry, { role, healthMax: role.health, absorption: role.absorption, callsign: cast.name, operator: cast, talent: cast.skill, matchRank: undefined, slot: entry.slot ?? entry.role?.id });
      const armed = armamentFamilies(cast);
      entry.weapons = sanitizeWeapons(FPS_WEAPONS.map((w, index) => armed.includes(index) ? role.weapon : w)); entry.allowedWeapons = allowedIndexes(entry.weapons, undefined);
      entry.spawnArmor = undefined; entry.spawnWeapons = undefined;
    }
    const at = view.arrivals ? undefined : view.at;
    if (!at) { spawn(entry); if (entry.actor.alive) bossLanded(); return; }
    const floor = patrolGround(at.x, at.z), middle = { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 };
    spawn(entry, { ...at, y: floor, yaw: Math.atan2(at.x - middle.x, at.z - middle.z) });
    entry.actor.y = floor + COMMANDER.height + 1.75; entry.actor.parachuting = true;
    entry.parachute = { event: 'commander', since: elapsed, floor, height: COMMANDER.height, seconds: COMMANDER.descent };
    // Nobody ends his entrance before he has made it: he is as safe as anybody just back until his boots are down.
    entry.shieldUntil = elapsed + COMMANDER.descent + TDM_RULES.shieldSeconds / 2;
  }
  /** Those near him have something to say about it: his own side, or whoever of the other can see him. */
  function aboutBoss(lines: readonly string[], team: ArenaTeam) {
    const { entry } = boss!;
    const speaker = [...members.values()].filter(m => m !== entry && m.actor.bot && m.actor.alive && m.actor.team === team).sort((a, b) => distance(a.actor, entry!.actor) - distance(b.actor, entry!.actor))[0];
    if (speaker && lines.length) say(speaker.actor.id, lines[Math.floor(random() * lines.length)], 'contact');
  }
  function bossLanded() {
    const { entry, cast, view } = boss!, command = cast.commander!; if (!entry || !view) return;
    view.phase = 'here'; view.since = elapsed; view.arrivals++; delete view.at; delete view.air; boss!.next = elapsed + 1;
    if (view.arrivals === 1) { announce(`${cast.name} has landed`); aboutBoss(command.welcome, 'bravo'); aboutBoss(command.seen, 'alpha'); }
    else { announce(`${cast.name} is back`); say(entry.actor.id, command.returns[(view.arrivals - 2) % command.returns.length], 'contact'); }
  }
  function bossDown() {
    const { entry, cast, view } = boss!; if (!entry || !view) return;
    view.phase = 'down'; view.since = elapsed; delete view.quarry;
    entry.actor.respawnIn = COMMANDER.back; shakenUntil = elapsed + COMMANDER.shaken;
    aboutBoss(cast.commander!.fallen, 'bravo');
  }
  /** Sends for him when he is due, in the place of the next ordinary soldier to fall, and after that sees to what he does. */
  function stepCommander() {
    if (!boss) return;
    const { entry, view, cast } = boss;
    if (!entry || !view) {
      const scores = sideScores();
      if (elapsed < duration * COMMANDER.due && Math.max(scores.alpha, scores.bravo) < sideLimit() * COMMANDER.due || duration - elapsed < COMMANDER.latest) return;
      const place = [...members.values()].find(m => m.actor.bot && m.actor.team === 'bravo' && !m.actor.alive && !m.operator && m.role?.id === 'assault') ?? [...members.values()].find(m => m.actor.bot && m.actor.team === 'bravo' && !m.actor.alive && !m.operator);
      if (place) sendForBoss(place);
      return;
    }
    if (view.phase !== 'here' || elapsed < (boss.next ?? 0)) return;
    boss.next = elapsed + COMMANDER.every;
    const command = cast.commander!;
    if (command.does === 'hunts') {
      const quarry = [...members.values()].filter(m => m.actor.team === 'alpha' && m.actor.alive && m.actor.kills > 0).sort((a, b) => b.actor.kills - a.actor.kills)[0];
      if (!quarry) { delete view.quarry; return; }
      view.quarry = quarry.actor.id;
      // Word of where the man was seen, some seconds old by the time he gets there. In a fight he has his hands full.
      if (!entry.target) entry.lastContact = { x: quarry.actor.x, y: quarry.actor.y, z: quarry.actor.z, time: elapsed };
      return;
    }
    const target = entry.target ? members.get(entry.target) : undefined;
    if (!target?.actor.alive || !hostile(entry.actor, target.actor)) return;
    const near = [...members.values()].filter(m => m !== entry && m.actor.bot && m.actor.alive && m.actor.team === entry.actor.team && distance(m.actor, entry.actor) <= COMMANDER.reach);
    if (!near.length) return;
    for (const m of near) m.focus = { id: target.actor.id, until: elapsed + COMMANDER.every, since: elapsed + .6 };
    const orders = command.orders ?? []; if (orders.length) say(entry.actor.id, orders[Math.floor(random() * orders.length)], 'contact');
  }
  /** The match starts over: the soldier has his place back, and the commander is still to come. */
  function dismissBoss() {
    shakenUntil = -Infinity; if (!boss) return;
    const { entry, was } = boss;
    if (entry && was) { Object.assign(entry, was); entry.operator = undefined; delete entry.actor.operator; entry.spawnArmor = undefined; entry.spawnWeapons = undefined; entry.parachute = undefined; delete entry.actor.parachuting; }
    boss.entry = boss.was = boss.view = boss.next = undefined;
  }
  function dropMatchWeapon(entry: InternalActor) {
    if (environment?.endless || !entry.actor.alive) return;
    if (entry.actor.bot) {
      const p = move(entry.actor, .65, 0, .2, obstacles);
      const x = clamp(p.x, bounds.minX, bounds.maxX), z = clamp(p.z, bounds.minZ, bounds.maxZ);
      armorDrops.push({ id: `match-armor-${++dropSerial}`, catalogId: matchBotArmor(entry.role?.id, entry.actor.rank),
        x, y: floorAt({ ...entry.actor, x, z }), z, expires: elapsed + MATCH_DROP_LIFETIME });
      if (armorDrops.length > MAX_MATCH_ARMOR_DROPS) armorDrops.shift();
    }
    // A gun off the floor would be a way round the ladder.
    if (ladder) return;
    const family = primaryWeaponFamily(entry.actor.weapon);
    const catalogId = entry.actor.bot ? entry.actor.variant ?? DEFAULT_VARIANTS[family]
      : entry.weapons[family]?.equipment?.variant ?? DEFAULT_VARIANTS[family];
    if (entry.actor.centralAward === catalogId || itemById(catalogId)?.family !== family) return;
    weaponDrops.push({ id: `match-drop-${++dropSerial}`, catalogId, x: entry.actor.x,
      y: floorAt(entry.actor), z: entry.actor.z, expires: elapsed + MATCH_DROP_LIFETIME });
    if (weaponDrops.length > MAX_MATCH_DROPS) weaponDrops.shift();
  }
  function pickupArmor(id: string, dropId: string) {
    const entry = members.get(id), drop = armorDrops.find(d => d.id === dropId);
    if (environment?.endless || !entry || entry.actor.bot || !entry.actor.alive || !entry.playing || finished || !drop || drop.expires <= elapsed
      || entry.actor.vehicle || arenaConditionModifiers(entry.actor.conditions).frozen) return false;
    const feet = floorAt(entry.actor), target = { x: drop.x, y: drop.y + .25, z: drop.z };
    if (Math.abs(feet - drop.y) > 1.2 || Math.hypot(entry.actor.x - drop.x, feet - drop.y, entry.actor.z - drop.z) > 2.8) return false;
    const d = distance(entry.actor, target), ray = { x: (target.x-entry.actor.x)/d, y: (target.y-entry.actor.y)/d, z: (target.z-entry.actor.z)/d };
    if (worldWallDistance(entry.actor, ray, d) < d - .1) return false;
    const item = itemById(drop.catalogId)!, gain = matchArmorGain(entry.actor.armor, entry.armorMax, item.id);
    if (gain.blocked) return false;
    let plateId = entry.actor.armorPickup?.plateId;
    if (gain.equip) {
      entry.spawnArmor ??= { armorMax: entry.armorMax, absorption: entry.absorption, insert: entry.insert };
      entry.armorMax = item.protection!; entry.absorption = item.absorption!; wearInsert(entry, insertTraits(item)); plateId = item.id;
    }
    entry.actor.armor = gain.armor;
    entry.actor.armorPickup = { serial: ++pickupSerial, catalogId: item.id, ...(plateId ? { plateId } : {}) };
    armorDrops.splice(armorDrops.indexOf(drop), 1);
    return true;
  }
  function canReachWeapon(entry: InternalActor, drop: MatchWeaponDrop) {
    if (!entry.actor.alive || !entry.playing || entry.actor.vehicle || entry.actor.transport || arenaConditionModifiers(entry.actor.conditions).frozen) return false;
    const feet = floorAt(entry.actor), target = { x: drop.x, y: drop.y + .25, z: drop.z };
    if (Math.abs(feet - drop.y) > 1.2 || Math.hypot(entry.actor.x - drop.x, feet - drop.y, entry.actor.z - drop.z) > 2.8) return false;
    const d = distance(entry.actor, target), ray = { x: (target.x-entry.actor.x)/d, y: (target.y-entry.actor.y)/d, z: (target.z-entry.actor.z)/d };
    return worldWallDistance(entry.actor, ray, d) >= d - .1;
  }
  function centralContested(entry: InternalActor, drop: MatchWeaponDrop) {
    return [...members.values()].some(m => contestsCentralDrop(m.actor, entry.actor, drop));
  }
  function beginCentralClaim(entry: InternalActor, drop: MatchWeaponDrop) {
    if (drop.claim || entry.actor.centralAward || entry.actor.y > drop.y + 2 || elapsed + CENTRAL_DROP.secure >= drop.expires || centralContested(entry, drop)) return false;
    drop.claim = { by: entry.actor.id, until: elapsed + CENTRAL_DROP.secure };
    claimStart = { x: entry.actor.x, y: entry.actor.y, z: entry.actor.z, shots: entry.actor.shots, started: elapsed, grenade: entry.lastGrenadeAt };
    entry.shieldUntil = 0;
    return true;
  }
  function stepCentralDrop(previous: number) {
    if (!centralDrop && previous < nextCentralAt - CENTRAL_DROP.warning && elapsed >= nextCentralAt - CENTRAL_DROP.warning) {
      const at = centralLanding();
      incomingDrop = at;
      if (at) {
        announce(`Weapon drop in ${CENTRAL_DROP.warning}s · ${centralSite.name}`);
        // One runner on each team keeps the remaining bots on the match objective.
        contenders.clear();
        const teams = new Set<string>();
        const bots = [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.actor.centralAward && !m.reserve)
          .sort((a,b) => distance(a.actor, at) - distance(b.actor, at));
        for (const m of bots) {
          const team = m.actor.team ?? m.actor.id;
          if (!teams.has(team) && contenders.size < 2) { teams.add(team); contenders.add(m.actor.id); }
        }
        for (const m of bots) if (m.quirk === 'hog') contenders.add(m.actor.id);
      }
    }
    if (elapsed >= nextCentralAt) {
      incomingDrop = undefined;
      nextCentralAt += CENTRAL_DROP.interval;
      if (!centralDrop) {
        const at = centralLanding();
        if (!at) return;
        const item = rollCentralWeapon(dropRandom);
        centralDrop = { id: `central-drop-${++dropSerial}`, catalogId: item.id, ...at, expires: duration };
        announce(`${item.tier} weapon at ${centralSite.name} · clear the area to secure it`);
      }
    }
    const drop = centralDrop;
    if (!drop?.claim || !claimStart) return;
    const entry = members.get(drop.claim.by);
    if (!entry || !canReachWeapon(entry, drop) || entry.actor.y > drop.y + 2 || distance(entry.actor, claimStart) > .35 || entry.actor.shots !== claimStart.shots
      || entry.lastHurt >= claimStart.started || entry.lastGrenadeAt !== claimStart.grenade || centralContested(entry, drop)) {
      delete drop.claim; claimStart = undefined;
    } else if (elapsed >= drop.claim.until) {
      equipMatchWeapon(entry, drop); if (entry.quirk === 'hog') { caught(entry, 'hog'); chat(entry, 'manners', undefined, { pool: HOG.says, answer: true }); }
      announce(`${entry.actor.name} secured the ${itemById(drop.catalogId)!.tier} weapon`);
      centralDrop = undefined; claimStart = undefined;
    }
  }
  function pickupWeapon(id: string, dropId: string) {
    const entry = members.get(id), drop = centralDrop?.id === dropId ? centralDrop : weaponDrops.find(d => d.id === dropId);
    if (environment?.endless || finished || !entry || entry.actor.bot || !drop || drop.expires <= elapsed || !canReachWeapon(entry, drop)) return false;
    if (drop === centralDrop) return beginCentralClaim(entry, drop);
    equipMatchWeapon(entry, drop);
    weaponDrops.splice(weaponDrops.indexOf(drop), 1);
    return true;
  }
  function equipMatchWeapon(entry: InternalActor, drop: MatchWeaponDrop) {
    const item = itemById(drop.catalogId)!, family = item.family!, spec = fittedVariantSpec(item)!;
    entry.spawnWeapons ??= { weapons: entry.weapons.slice(), allowed: [...entry.allowedWeapons] };
    stopReload(entry, entry.actor.weapon);
    entry.allowedWeapons = matchPickupCarry(entry.allowedWeapons, family, entry.actor.weapon);
    entry.weapons[family] = sanitizeWeapons([{ ...spec, equipment: { variant: item.id } }])[0];
    entry.ammo[family] = hostAmmo(entry.weapons[family]);
    const launcher = launcherOf(family);
    if (launcher !== undefined) {
      const mode = itemById(launcherVariant(launcher, item.id)!)!;
      entry.weapons[launcher] = sanitizeWeapons([{ ...fittedVariantSpec(mode)!, equipment: { variant: mode.id } }])[0];
      entry.ammo[launcher] = hostAmmo(entry.weapons[launcher]);
    }
    entry.actor.weapon = family; entry.wasReloading = false;
    if (drop === centralDrop) entry.actor.centralAward = item.id;
    if (entry.actor.bot) {
      entry.spec = spec; entry.actor.variant = item.id;
      return;
    }
    entry.actor.weaponPickup = { ...(drop === centralDrop ? { central: true as const } : {}), serial: ++pickupSerial, catalogId: item.id, carried: [...entry.allowedWeapons],
      variants: DEFAULT_VARIANTS.map((id, i) => entry.weapons[i]?.equipment?.variant ?? id) };
  }
  function snapshot(): ArenaSnapshot {
    const reinforcementClocks: ReinforcementClocks = { airborne: { mercenaries: Math.max(0, airborneAt.mercenaries - elapsed), 'armed-forces': Math.max(0, airborneAt['armed-forces'] - elapsed) }, naval: { mercenaries: Math.max(0, navalAt.mercenaries - elapsed), 'armed-forces': Math.max(0, navalAt['armed-forces'] - elapsed) }, external: { mercenaries: Math.max(0, reserveAt.mercenaries - elapsed), 'armed-forces': Math.max(0, reserveAt['armed-forces'] - elapsed) } };
    if (finished) { streaks?.reset(); if (!lastWordsSaid) { for (const m of members.values()) unmask(m, true); lastWords(); settleSore(); } }
    const drops = weaponDrops.filter(d => d.expires > elapsed);
    if (centralDrop && !finished) drops.push(centralDrop);
    const stage = levolution?.snapshot();
    return { type: 'arena-snapshot', tick, elapsed, ...(overtime ? { overtime: true as const } : {}), ...(stage ? { levolution: stage } : {}), ...(liveProps?.states.size ? { props: liveProps.snapshot() } : {}), ...(rangeHost ? { range: rangeHost.snapshot(elapsed) } : {}), ...(streaks ? { streaks: streaks.snapshot() } : {}), ...(boss?.view ? { commander: { ...boss.view, ...(boss.view.at ? { at: { ...boss.view.at } } : {}) } } : {}), ...(score ? { score: score.snapshot(elapsed) } : {}), ...(!environment?.endless ? { armorDrops: armorDrops.filter(d => d.expires > elapsed).map(d => ({ ...d })), weaponDrops: drops.slice(-MAX_MATCH_DROPS).map(d => ({ ...d, ...(d.claim ? { claim: { ...d.claim } } : {}) })) } : {}), ...(environment?.freeForAll?{freeForAll:{area:environment.freeForAll.id,...(ladder?{ladder:true as const}:{})}}:{}), ...(environment?.teamDeathmatch?{teamDeathmatch:{area:teamArea!.id,scores:{...teamScores}}}:{}), ...(stock ? { stockTake: stock.snapshot() } : {}), ...(hardpoint?{hardpoint:hardpoint.snapshot(elapsed,[...members.values()].filter(m=>!m.reserve).map(m=>m.actor))}:{}), ...(merlion?{merlion:merlion.snapshot()}:{}), ...(proxies ? { proxies: proxies.snapshot() } : {}), ...(facilities || environment?.navalSites?.length || environment?.paratroopers ? { reinforcementClocks } : {}), ...(facilities ? { facilities: facilities.snapshot() } : {}), grenades: grenadeSystem.live.map(g => ({ ...g, position: { ...g.position }, velocity: { ...g.velocity }, landing: { ...g.landing } })), grenadeEvents: grenadeSystem.events.map(e => ({ ...e, point: { ...e.point } })), actors: [...members.values()].filter(m => !m.reserve).map(m => ({ ...m.actor, ...(!m.actor.bot && m.weapons[m.actor.weapon]?.equipment ? { variant: m.weapons[m.actor.weapon].equipment!.variant, ...(m.weapons[m.actor.weapon].equipment!.skin ? { skin: m.weapons[m.actor.weapon].equipment!.skin } : {}) } : {}), ...(m.actor.armorPickup ? { armorPickup: { ...m.actor.armorPickup } } : {}), ...(m.actor.weaponPickup ? { weaponPickup: structuredClone(m.actor.weaponPickup) } : {}), ...(m.actor.proxyTargets ? { proxyTargets: [...m.actor.proxyTargets] } : {}), ...(m.actor.conditions ? { conditions: structuredClone(m.actor.conditions) } : {}), ...shieldOf(m), ...reinforceOf(m) })), feed: feed.map(event => ({ ...event })), finished, winner, ...(vehicleOptions ? { vehicles: vehicles.map(v => ({ ...v, occupants: [...v.occupants], shotEnd: v.shotEnd ? { ...v.shotEnd } : null })) } : {}),
      ...(events.length ? { events: events.map(e => ({ ...e.descriptor, target: { ...e.descriptor.target }, ...(e.descriptor.origin ? { origin: { ...e.descriptor.origin } } : {}) })) } : {}),
      ...(transports.size ? { transports: [...transports.values()].map(({ event, mode, x, y, z, yaw, health, maxHealth, state, visible, driver, driverAlive, passengers, ramp }) => ({ event, mode, x, y, z, yaw, health, maxHealth, state, visible, driver, driverAlive, passengers, ...(ramp !== undefined ? { ramp } : {}) })) } : {}),
      ...(raiders.size ? { raiders: [...raiders.values()].map(({ event, kind, x, y, z, yaw, health, maxHealth, state, aim, shots, ammo }) => ({ event, kind, x, y, z, yaw, health, maxHealth, state, aim: aim ? { ...aim } : null, shots, ...(ammo !== undefined ? { ammo } : {}) })) } : {}),
      impacts: impacts.filter(e => elapsed - e.time <= IMPACT_LIFETIME).map(e => ({ ...e, point: { ...e.point }, direction: { ...e.direction } })),
      ...(factionHeat ? { heat: factionHeat.snapshot() } : {}), ...(flying.length ? { rounds: roundViews() } : {}),
      ...(barks.length ? { barks: barks.map(b => ({ ...b, ...(b.at ? { at: { ...b.at } } : {}) })) } : {}) };
  }
  function reset() {
    // Straight into another match: a finished one is carried on from, and one cut short never happened.
    for (const entry of members.values()) { entry.felled = undefined; if (entry.character) takeSeat(entry, (finished ? entry.sore : entry.soreBefore) ?? new Map()); }
    levolution?.reset(); liveProps?.reset(); rangeHost?.reset(Math.floor(random() * 0x100000000));
    streaks?.reset(); score?.reset(); dismissBoss();
    centralDrop = undefined; incomingDrop = undefined; claimStart = undefined; nextCentralAt = CENTRAL_DROP.first; contenders.clear();
    weaponDrops.length = 0; armorDrops.length = 0;
    hardpoint?.reset(); stock?.reset(); stockChores.clear(); stockPlannedAt = -Infinity;
    teamScores.alpha=teamScores.bravo=0;
    merlion?.reset();boatSorties.clear();boatDecisionAt.clear();
    if (proxies?.current()) { proxies.current()!.phase='complete'; proxies.current()!.cargo='resolved'; proxies.current()!.targets={'freedom-force':[],'collective-cops':[]}; }
    grenadeSystem.reset();
    facilities = environment?.facilities ? createFacilities(environment.facilities.sites) : null;
    botVehicleGeometry=undefined;
    squadObjectives.clear(); squadApproaches.clear(); sectorPatrols?.reset(); approachSerial = 0; squadThink = 0;
    for (const f of SQUAD_FACTIONS) { reserveAt[f] = FACILITY_RULES.reserveSeconds; navalAt[f] = NAVAL.interval; airborneAt[f] = PARATROOPERS.interval; }
    tick = 0; elapsed = 0; finished = false; overtime = false; winner = ''; feed.length = 0; barks.length = 0; replies.length = 0; barker.reset(); typing.length = 0; chatter.reset(); helloAt = undefined; chatIdleIn = 0; flames.clear(); flameAfter = -Infinity; lastWordsSaid = false; hushedUntil = -Infinity; mannersAt = -Infinity; coachedAt = -Infinity; sitting = undefined; sat = false; idleIn = BARK_TUNING.idleEvery[0]; controls.clear(); vehicleLife.clear(); airSortie=undefined;airDecisionAt.clear();aviationSeed=173821; events.length = 0; raiders.clear(); transports.clear(); airborneMissions.clear(); liveClouds = []; heat.clear(); interests.length = 0; director?.reset();
    flying.length = 0; landed.clear(); struckAt.clear(); drivenBy.clear(); impacts.length = 0;
    for (const [id, entry] of members) if (entry.temporary) dismiss(id);
    // Back to the starting garrison: recruits were the reinforcements' doing.
    for (const [id, entry] of members) if (entry.recruit) members.delete(id);
    enlisted = Math.max(count, ...[...members.keys()].map(id => Number(/^bot-(\d+)$/.exec(id)?.[1] ?? 0))); factionHeat?.reset(); clock = dispatchClock();
    vehicles = vehicleOptions ? VEHICLE_KINDS.filter(kind=>vehicleOptions.spawns[kind]).map(kind => createSharedVehicle(kind, vehicleOptions.spawns[kind]!)) : [];
    if (facilities) for (const v of vehicles) { if(isDragonBoat(v.kind)) continue; const site = facilities.sites.find(s => s.kind === (v.kind === 'car' ? 'garage' : 'helipad')); if (!site || !facilityOperational(site)) v.health = 0; else v.faction = site.owner!; }
    if(teamArea || environment?.freeForAll) for(const entry of members.values())entry.actor.alive=false;
    for (const entry of members.values()) { entry.actor.kills = 0; if (ladder) { entry.actor.ladder = { ...LADDER_START }; entry.ladderGuns = undefined; } delete entry.actor.controlSeconds; delete entry.actor.carrying; entry.actor.deaths = 0; entry.actor.shots = 0; delete entry.actor.merlionSupply; entry.grenadeSupplies = { ...entry.initialGrenades }; entry.lastGrenadeAt = entry.lastMissionAt = undefined; delete entry.actor.utilityReadyAt; spawn(entry); }
    for (const id of preparingPlayers) preparePlayer(id);
    announce('New arena match');
  }
  let count = teamArea ? 0 : environment?.battlefield ? BATTLEFIELD_POPULATIONS[environment.battlefield.size].mercenaries : Number.isFinite(botCount) ? Math.floor(clamp(botCount, 0, mostBots(environment?.freeForAll))) : 0;
  const fixedPopulation = environment?.reinforcements && Number.isFinite(environment.population) ? Math.floor(clamp(environment.population!, count, regularLimit)) : count;
  let enlisted = 0, friendly = 0;
  // The first human, the host, joins the first team, whose bots are signed up first: that side is the friendly one.
  // In the real thing nobody with a name is on the other side, so nobody from a match before is there to settle it.
  const lobby = environment?.lobby && story === 'not-a-drill' ? { ...togetherLobby(environment.lobby), roll: environment.lobby.roll } : environment?.lobby;
  const lobbyCast = castBotLobby(lobby, teamArea ? { friendly: sized.teamSize, enemy: story === 'not-a-drill' ? 0 : sized.teamSize } : { friendly: 0, enemy: count });
  // Whoever wants nobody out of the ordinary in a match gets nobody here either.
  const stars = story === 'not-a-drill' && teamArea && lobby ? lobby.friendly.stars * lobby.friendly.star : 0;
  const kiteCast = castKiteOperators(stars > 0 ? lobby!.roll : NaN, sized.teamSize), commanding = castKiteCommander(stars > 0 ? lobby!.roll : NaN);
  if (commanding) boss = { cast: commanding };
  /** Armed Forces bots carry issued rifles, Ultimax support weapons or FN MAGs in every mode. */
  const forcesFamily = (role: ArenaRolePlugin) => role.id === 'heavy' ? 3 : role.id === 'tank' ? 1 : 0;
  /** Fill missing roles per team, including when a departing human is replaced. */
  function teamBotRole(team: ArenaTeam) {
    const bots = [...members.values()].filter(m => m.actor.bot && m.actor.team === team);
    const roster = [['assault', 2], ['tank', 1], ['heavy', 1]] as const;
    return roster.find(([role, slots]) => bots.filter(m => (m.slot ?? m.role?.id) === role).length < slots)?.[0] ?? 'assault';
  }
  /** A recruit's role under heat: the hotter the side, the more support gunners and marksmen in the mix. */
  function heatedRole(faction: SquadFaction) {
    const s = factionHeat!.districtStrength(faction), weights = faction === PLAYER_FACTION ? [1, .3 * s, .3 * s, .2 * s] : [1, .2 + .8 * s, .2 + .5 * s, .2 + .5 * s];
    let roll = armamentRandom() * weights.reduce((a, b) => a + b, 0);
    return (['assault', 'tank', 'sniper', 'heavy'] as const).find((_, i) => (roll -= weights[i]) <= 0) ?? 'assault';
  }
  /**
   * Signs up the next soldier for a squad faction. The garrison spawns at once; a recruit is
   * held in reserve, dead and waiting, until the transport that booked it
   * sets it down.
   */
  function enlist(recruit = false, faction: SquadFaction = story ? PLAYER_FACTION : 'mercenaries', team?: ArenaTeam) {
    const i = enlisted++, id = `bot-${i + 1}`;
    // Black Kite's side is signed up second.
    const operator = team === 'bravo' ? kiteCast.get(i - sized.teamSize) : undefined;
    const slot = recruit && factionHeat && (composition === 'mixed' || faction === PLAYER_FACTION) ? heatedRole(faction)
      : teamArea && team ? teamBotRole(team) : ladder || issuedWeapon(faction) ? 'assault' : composition === 'mixed' ? ['assault', 'heavy', 'sniper', 'tank'][i % 4] : composition;
    const role = getArenaRole(operator?.role ?? slot) ?? getArenaRole('assault')!;
    const armed = operator ? armamentFamilies(operator) : issuedWeapon(faction) ? [forcesFamily(role)] : armamentFamilies(role), weapons = FPS_WEAPONS.map((w, index) => armed.includes(index) ? role.weapon : w);
    // Each spawn puts their rank's title before this. The match's star or dud, if it has one, goes by its own name.
    const cast = recruit ? undefined : lobbyCast.get(i);
    const taken = new Set([...members.values()].map(m => m.plain));
    if (faction === PLAYER_FACTION) for (let tries = 1; tries < FORCES_NAMES.length && taken.has(FORCES_NAMES[friendly % FORCES_NAMES.length]); tries++) friendly++;
    const name = faction === PLAYER_FACTION ? FORCES_NAMES[friendly++ % FORCES_NAMES.length] : CALLSIGNS[i % CALLSIGNS.length];
    // Recruits arrive unannounced: the transport's banner is their entrance.
    if (team) addMember(id, name, role.armor, role.absorption, weapons, false, undefined, role, team); else if (recruit) addMember(id, name, role.armor, role.absorption, weapons, false, undefined, role); else addPlayer(id, name, role.armor, role.absorption, weapons, undefined, false, undefined, role);
    const entry = members.get(id)!; entry.role = role; entry.healthMax = role.health; entry.callsign = operator?.name ?? cast?.name ?? name; entry.plain = name; entry.talent = operator?.skill ?? cast?.talent; if (operator) { entry.operator = operator; entry.slot = slot; } if (cast) { entry.actor.talent = cast.talent.level; entry.character = BOT_CHARACTERS[cast.name]; const sore = lobby?.sore, level = Math.min(1, sore?.bots[cast.name] ?? 0); takeSeat(entry, new Map(sore && level > 0 ? [[sore.by, level]] : [])); }
    Object.assign(entry.actor, { bot: true, role: role.id, faction });
    if (facilities || sectorPatrols?.areas.length) { const sameSide = [...members.values()].filter(m => m !== entry && m.actor.bot && !m.temporary && m.actor.faction === faction).length; entry.actor.squad = `${faction}-${Math.floor(sameSide / 4) + 1}`; }
    spawn(entry);
    if (facilities && !facilities.sites.some(s => s.kind === 'command' && facilityOperational(s, faction))) { entry.reserve = true; entry.actor.alive = false; entry.actor.respawnIn = 0; entry.waiting = elapsed; }
    if (recruit) { entry.recruit = true; entry.reserve = true; Object.assign(entry.actor, { alive: false, respawnIn: 0 }); entry.waiting = elapsed; }
    return entry;
  }
  function configureBots(nextCount: number, nextComposition: string) {
    if (teamArea || environment?.endless || elapsed > 0 || !Number.isInteger(nextCount) || nextCount < 0 || nextCount > mostBots(environment?.freeForAll) || !['mixed', 'assault', 'tank', 'heavy', 'sniper'].includes(nextComposition)) return false;
    for (const [id, entry] of members) if (entry.actor.bot) { streaks?.removePlayer(id); score?.removePlayer(id); releaseSeat(id); members.delete(id); }
    count = nextCount; composition = nextComposition; enlisted = 0;
    for (let i = 0; i < count; i++) enlist();
    return true;
  }
  function fillTeams() {
    if(!teamArea) return;
    for(const team of ARENA_TEAMS) while([...members.values()].filter(m=>m.actor.team===team).length<sized.teamSize) enlist(false,teamFaction(team,story),team);
  }
  fillTeams();
  for (let i = 0; i < count; i++) enlist();
  if (facilities) for (let i = 0; i < (environment?.battlefield ? BATTLEFIELD_POPULATIONS[environment.battlefield.size][PLAYER_FACTION] : 4); i++) enlist(false, PLAYER_FACTION);
  for (const id of environment?.departedCrew ?? []) members.delete(id);
  /** Snapshot only a living player's occupied hull and its living bot crew. */
  function vehicleTravel(id: string, district: string): VehicleCrewTransfer | null {
    const mounted = seatOf(vehicles, id);
    if (!mounted || !members.get(id)?.actor.alive || mounted.vehicle.health <= 0) return null;
    const sourceCrewIds = mounted.vehicle.occupants.filter((key): key is string => !!key && key !== id);
    if (sourceCrewIds.some(key => !members.get(key)?.actor.bot || !members.get(key)?.actor.alive)) return null;
    const names = new Map(sourceCrewIds.map(key => [key, key.includes(':') ? key : `${district}:${key}`]));
    const vehicle = structuredClone(mounted.vehicle);
    vehicle.occupants = vehicle.occupants.map(key => key ? names.get(key) ?? key : null);
    const crew = sourceCrewIds.map(key => {
      const { role: _role, navigation: _navigation, spotting: _spotting, ...data } = members.get(key)!;
      const copy = structuredClone(data); copy.actor.id = names.get(key)!;
      return copy;
    });
    return { vehicle, playerId: id, sourceCrewIds, elapsed, crew };
  }
  function detachVehicle(id: string) {
    const mounted = seatOf(vehicles, id); if (!mounted) return;
    for (const key of mounted.vehicle.occupants) if (key) {
      controls.delete(key);
      if (key !== id) members.delete(key);
      else { const actor = members.get(key)?.actor; if (actor) { delete actor.vehicle; delete actor.seat; } }
    }
    vehicles = vehicles.filter(v => v !== mounted.vehicle); vehicleLife.delete(mounted.vehicle.kind);
  }
  function restoreVehicleTravel(transfer: VehicleCrewTransfer, id: string) {
    if (!members.get(id)?.actor.alive || seatOf(vehicles, id) || !vehicleOptions || transfer.vehicle.health <= 0) return false;
    const resident = vehicles.find(v => v.kind === transfer.vehicle.kind);
    // Called during district construction, before any resident can board.
    if (resident?.occupants.some(Boolean)) return false;
    const v = structuredClone(transfer.vehicle);
    v.occupants = v.occupants.map(key => key === transfer.playerId ? id : key);
    if (transfer.crew.some(m => members.has(m.actor.id)) || members.size + transfer.crew.length > MAX_ARENA_ACTORS) return false;
    for (const data of transfer.crew) {
      const m: InternalActor = { ...structuredClone(data), role: getArenaRole(data.actor.role) };
      // Local goals and enemy references belong to the previous district.
      m.navigation = undefined; m.target = ''; m.sight = undefined; m.threat = undefined; m.grudge = undefined;
      m.mission = m.assignment = m.anchor = m.guardPatrol = m.investigation = undefined;
      m.focus = undefined; m.home = undefined; m.actor.objective = undefined;
      if (m.order?.kind === 'gather') { m.order.by = m.order.by === transfer.playerId ? id : m.order.by; m.order.until += elapsed - transfer.elapsed; m.order.since += elapsed - transfer.elapsed; }
      else m.order = undefined;
      if (m.reportTo === transfer.playerId) m.reportTo = id;
      m.actor.squad = `${v.faction ?? m.actor.faction}-travelling-crew`;
      m.patrol = { x: v.x, z: v.z }; m.patrolTime = 0; m.lastAt = undefined;
      m.lastHurt += elapsed - transfer.elapsed; m.flinch = undefined; m.joltedAt = undefined;
      if (m.heal) m.heal.started += elapsed - transfer.elapsed;
      m.vehicleBoardAfter = elapsed + WORLD_VEHICLES.boardCooldown;
      members.set(m.actor.id, m);
    }
    vehicles = vehicles.filter(other => other.kind !== v.kind); vehicles.push(v);
    const life = lifeOf(v); life.departed = true; life.crew = transfer.crew.map(m => m.actor.id);
    life.assembleUntil = elapsed; life.wait = elapsed;
    syncOccupants(); return true;
  }
  const navigationStatus = () => [...members.values()].filter(m=>m.actor.bot && m.actor.alive && m.actor.squad).map(m=>({id:m.actor.id,objective:m.actor.objective,duty:m.actor.duty,sector:m.actor.patrolSector,pending:!!m.navigation?.pending,path:m.navigation?.path.length??0,x:m.actor.x,z:m.actor.z,goal:m.navigation?.target,via:m.assignment?.via,mission:m.mission}));
  const patrolStatus = () => sectorPatrols?.status(elapsed)??[];
  /** What each living bot has decided, for tests and diagnostics; never part of a snapshot. */
  const tacticStatus = () => [...members.values()].filter(m => m.actor.bot && m.actor.alive && !m.reserve && m.tactics).map(m => ({ id: m.actor.id, tactic: m.tactics!.tactic, since: m.tactics!.since, suppression: m.tactics!.suppression, fear: m.tactics!.fear, aggression: m.tactics!.aggression, shelter: m.tactics!.shelter ? { ...m.tactics!.shelter } : undefined, goal: m.tactics!.goal ? { ...m.tactics!.goal } : undefined, footing: m.footing?.move, kneeling: m.stance === 'crouch' && !m.cover, prone: m.stance === 'prone', climbing: !!m.mantle?.active, sweeping: (m.tactics!.search?.sweep ?? 0) > 0, cover: m.cover ? { low: m.cover.spot.low, peeking: m.cover.stance.peeking, crouching: m.stance === 'crouch' } : undefined }));
  const boatStatus=()=>[...boatSorties].map(([kind,s])=>({kind,pilot:s.pilot,phase:s.phase,returning:s.returning,berth:s.route?.berth.id,index:s.index,points:s.route?.points,crew:[...s.crew]}));
  /** A respawn descent spends the spawn shield before the player has control, so it holds until they do. */
  function holdPlayerShield(id: string, seconds: number) {
    const entry = members.get(id);
    if (entry && !entry.actor.bot && entry.actor.alive && Number.isFinite(seconds) && seconds >= 0) entry.shieldUntil = elapsed + seconds;
  }
  /** Debug: the player is simply there now. */
  function placePlayer(id: string, at: ArenaPoint) {
    const entry = members.get(id); if (!entry?.actor.alive || entry.actor.bot || seatOf(vehicles, id) || !finitePoint(at)) return;
    Object.assign(entry.actor, { x: at.x, y: at.y, z: at.z }); entry.lastAt = undefined; entry.velocity = undefined; entry.velocityY = 0;
  }
  /** Stands an empty hull, whole and rearmed, at a parking place. The range's motor pools call it. */
  function stationVehicle(kind: VehicleKind, spawn: Parameters<typeof createSharedVehicle>[1]) {
    const standing = vehicles.find(v => v.kind === kind); if (!environment?.range || standing?.occupants.some(Boolean)) return;
    vehicles = vehicles.filter(v => v !== standing); vehicleLife.delete(kind);
    vehicles.push({ ...createSharedVehicle(kind, spawn), y: (bounds.groundHeight?.(spawn.x, spawn.z) ?? 0) + .13 });
  }
  return { setConditions, endRangeDrill: () => rangeHost?.end(), setRangeDrill: (drill: RangeDrillId) => rangeHost?.choose(drill, Math.floor(random() * 0x100000000)), stationVehicle, placePlayer, triggerLevolution: (binding: string, cause?: string) => levolution?.trigger(binding, elapsed, cause) ?? null, activateStreak, configureStreaks, preparePlayer, setStartingWeapons, configureBots, pickupArmor, pickupWeapon, pullShutter, holdPlayerShield, setPlayerRespawnSeconds: (seconds: number) => { playerRespawnSeconds = seconds; }, navigationGraphStatus: () => navigator?.status() ?? null, boatStatus, merlionAction, vehicleTravel, detachVehicle, restoreVehicleTravel, triggerProxyOperation: startProxyOperation, proxyAction, patrolStatus, tacticStatus, navigationStatus, playerDeployments, playerRespawn, choosePlayerRespawn, setPlayerAutoRespawn, setPlayerDeployment, facilityAction, vehicleAction, addPlayer, removePlayer, setInput, reloadPlayer, shoot, stab, callout, takeHits, inFlight, step, snapshot, reset, setPlayerLoadout, setPlayerEquipmentRentals, queuePlayerWeapons, setPlayerVitals, setPlayerSupplies, setPlayerGrenades, throwGrenade, useSupply, setPlayerHealthMultiplier, eliminateActor, triggerEvent, setCombatEvents };
}

export type ArenaSimulation = ReturnType<typeof createArena>;
