import { cellarHallLightAt, cellarLightAt } from './cellar-light';
import { getBotLobbySettings } from './bot-lobby-setting';
import { getBotChatMode } from './bot-chat-setting';
import { observeBotHabits } from './bot-habits';
import { createDamageCount, type DamageItem } from './damage-bill';
import { saveMatchMemory, soreLobby } from './bot-memory';
import { createBotRecorder, reportBotMatch, saveBotMatch } from './bot-records';
import { recordGunFrame, saveGunRecords } from './gun-records';
import { applyRatingChange, createRatingRecorder, getPlayerRating, savePlayerRating, type RatingChange } from './player-rating';
import { isCrudeChat } from './bot-characters';
import { restoreUtility, spendUtility, utilityCapacity, utilityChannel, utilityCharges, utilityNextIn, utilityRecharge, validUtilityTimers, type UtilityTimers } from './utility-recharge';
import { advanceSecondWind, validSecondWind, type SecondWind } from './second-wind';
import { besideHorse, horseGait, HORSE_HEIGHT, HORSE_RADIUS, RIDER_EYE, type HorseLocation } from './horse-mount';
import { mobilityBenefits, stanceTimeReduction, WHITE_HORSE } from './mobility-aids';
import { buildWhiteHorse } from './mobility-models';
import type { wallPeekCommentary } from './streamer-wall-peek';
import { sectorTravelPoint, sectorApproach, placeTravelPoint } from './pilot-sector';
import { asShadowScene, compileSettled, newlyDressed, programsDrawn, readProgram, shadowCompileSet, warmBatches, withOnlyDrawn, withShadowCastersUnculled, withWarmRenderObjects } from './warm-render-objects';
import { createAmmoPlacementQueue, type AmmoPlacement, type AmmoPlacementSource } from './ammo-placement';
import { createPickupViewmodel } from './fps-pickup-viewmodel';
import { createAmmoPlacementViewmodel } from './fps-ammo-placement';
import { CARRIER_CAPACITY, CARRIER_NAME, carrierUsed, stepCarrierTransfer, transferCandidate, type ReserveCarrierKind } from './reserve-carrier';
import { createMaidFollower } from './maid-companion';
import { createMaidModel } from './carrier-models';
import { PRECISION_STRIKE, precisionStrikePlacement } from './precision-strike';
import { markSimWorkerFailed, simThreadForMatch } from './sim-thread-setting';
import { prepareWorkerSimulation } from './sim-remote';
import { addPropCover } from './prop-cover';
import { cellarFloor, groundUnder, type Obstacle } from './region-collision';
import { matchArmorLoot, matchArmorCard, type MatchArmorPickup } from './match-recovery';
import { BARRAGE, GUNSHIP, STREAKS, barragePoints, type StreakId } from './match-streaks';
import { guardianPlacement } from './guardian-placement';
import { createStreakVisuals, streakReconMarkers, streakFriendly, streakHunterMarkers } from './match-streak-visuals';
import { CENTRAL_DROP, contestsCentralDrop, isCentralDrop, matchDropLoot, type MatchWeaponPickup } from './match-weapon-drops';
import { playerGrenadeDirection } from './grenade-flight';
import { buildHardpointWorld } from './hardpoint-world';
import { hardpointArena } from './hardpoint';
import { buildFreeForAllWorld } from './free-for-all-world';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';
import { buildStockTakeWorld } from './stock-take-world';
import { isHeavy, stockRooms, STOCK_RULES } from './stock-take';
import { STOCK_SIGN_ABOVE, stockSigns, type StockSign } from './stock-signs';
import { createViewFeed, type ViewFeed } from './view-frame';
import { advanceCarry, createCarryHold, createCarryViewmodel } from './carry-viewmodel';
import { arenaMatchIn } from './match-sides';
import { ffaArea, matchStory, tdmArea, type ArenaMatch } from './arena-match';
import { rangeDamageDps, createRangeDamageMeter, type RangeArmorTier, type RangeDamageMeter } from './range-damage';
import { createRangeDamageLabel } from './range-damage-label';
import { createRangeDummyBar } from './range-dummy-bar';
import { cloneRangeDummy, createRangeDummyModel, RANGE_DUMMY_BASE_DEPTH, RANGE_DUMMY_HIPS } from './range-dummy';
import { effectsOutput } from '../lib/effects-volume';
import { namedObject } from './named-object';
import { needsAmmoRefill, refillAmmo } from './ammo-refill';
import { createAimedTurnLag, createScopeShadow, scopeEyeBox, scopeSwayTilt, hipTurnShare, weaponHeft } from './scope-shadow';
import { createScopeZoom, createScopeZoomWheel, scopeZoomLookScale, type ScopeZoom } from './scope-zoom';
import { getBuildingLifts, liftBodies, insideLift, liftDeparture, liftPassenger, liftSample } from './building-lifts';
import { transportRayDistance } from './combat-transports';
import { createMerlionPresentation } from './merlion-presentation';
import { createMerlionVisuals } from './merlion-visuals';
import { nearMerlion, merlionMouth, merlionDirection, MERLION, type MerlionAction, type MerlionState, type WaterActor } from './merlion-gameplay';
import { createSwimmingMovement, SWIMMING, swimmingCanFire, swimmingSidearm } from './swimming';
import { isDragonBoat, DRAGON_BOAT_SPAWNS, MARINA_SWIM_EXITS } from './marina-water';
import { VEHICLE_KINDS, vehicleName, vehicleSpeed, type VehicleSpawns } from './vehicle-rules';
import { createWeaponShoulderMotion } from './weapon-shoulder-motion';
import { createFirearmCameraShake } from './firearm-camera-shake';
import { bailoutRoll, BAILOUT_ROLL_SECONDS } from './bailout-roll';
import { applyVehicleImpactCamera } from './vehicle-impact';
import { comesWithCargoKit, recoverProxyWeapon, supplyProxyMagazines } from './proxy-equipment';
import { createProxyCampaign, PROXY_IDS, proxyName, type ProxyAction, type ProxyCampaign } from './proxy-operations';
import { createProxyOperationVisuals } from './proxy-operation-visuals';
import { applyRespawnLoadout, type RespawnLoadoutSelection } from './respawn-loadout';
import { createDropColumnCheck } from './paratrooper-route-validation';
import { rangeTargetRise, rangeTargetHeight, rangeTargetDrop, validRangeDrill, RANGE_DESPAWN_SECONDS, RANGE_DURATION, type RangeDrillId, type RangeDrillView } from './range-drills';
import { resupplyEquipment, rangeEquipmentStock } from './equipment-resupply';
import { respawnEquipment } from './respawn-equipment';
import { createRangeResupply, rangeResupplyPoint, rangeResupplyObstacle } from './range-resupply';
import { carriedVariants, findRangeArmoryPlot, focusRack, rangeArmoryObstacles, rangeArmoryPlan, rangeArmoryPutDown, rangeTableWeapons, takeRangeArmoryWeapon } from './range-armory';
import { createRangeArmory, type RangeArmoryEntry } from './range-armory-visuals';
import { combatFeedReward, type RaiderBounty } from './combat-rewards';
import { WEATHER } from './world-events';
import { createFrameBlur } from './frame-blur';
import { aerialNearPlane, createDeploymentOverview, deploymentMarkers, overviewFrame, overviewPanDelta, WORLD_CAMERA_NEAR } from './deployment-overview';
import { createDeploymentIntro, DEPLOYMENT_SECONDS } from './deployment-intro';
import { createBriefingClock, type BriefingInfo } from './deployment-briefing';
import { SPAWN_SHIELD_SECONDS, actorRayDistance, arenaNavigationAnchors } from './arena-rules';
import { visionMountPose } from './fps-vision-mount';
import type { PlayerRespawnView } from './player-respawn';
import { DEATH_CAM_LEAVES_BODY, DEATH_WINDOW_SECONDS, createDeathCam, createDeathRecapTracker, type DeathRecap, type DeathRecapView } from './death-recap';
import { districtDeploymentPoints, deploymentOrder, type DeploymentView } from './expedition-deployment';
import { createSceneCover } from './scene-cover';
import { createGameplayRayIndex } from './gameplay-ray-index';
import { skipHiddenMatrixUpdates } from './visible-matrices';
import { NAVAL as NAVAL_LANDING } from './naval-landings';
import { navalSiteSteps } from './naval-route-validation';
import { SENTOSA_LANDING_SITES } from './naval-landing-sites';
import { createObjectiveBeacons, objectiveHint, type ObjectiveHint } from './objective-beacons';
import { captureObjectives } from './expedition-objectives';
import { installStructureLayout } from './structure-layout';
import { facilityPrompt, facilityStatus, facilityActionFor, type FacilityState } from './facilities';
import { buildTutorialWorld } from './tutorial-world';
import { TUTORIAL_DISTRICT, tutorialCheckpoint, COURSE_STEPS } from './tutorial-course';
import { takeConfirmedImpacts } from './confirmed-impacts';
import { createKeyboardCrouch, fpsControlKey, fpsInspectLook, fpsInteractionTarget, fpsKeyAction } from './fps-keybindings';
import { openLoadedPort } from './weapon-action';
import { canInspect, INSPECT_CUT, inspectCues, inspectLength, lookFor, type InspectLook } from './weapon-inspect';
import { cycleWeaponFamily, isLauncherMode, launcherOf, physicalWeaponFamilies, primaryWeaponFamily } from './weapon-modes';
import { createWeaponDevices, fittedWeaponDevices, toggleWeaponDevice, toggleWeaponRail } from './weapon-device-state';
import { grenadePayloads, grenadeSet, grenadeSmokeBetween, type LiveGrenade, type GrenadeEvent } from './grenade-system';
import { createGrenadeViewmodel } from './grenade-models';
import { THROWABLE_BLASTS, THROWABLE_CONFETTI } from './festive-throwables';
import { KNIFE, knifeStroke } from './knife';
import { ladderStep, LADDER_STEPS } from './weapon-ladder';
import { advanceGesture, createGestureHold, createGestureViewmodel, startGesture } from './gesture-viewmodel';
import type { GestureId } from './gestures';
import { advanceKnife, createKnifeHold, createKnifeViewmodel, KNIFE_STROKE, startKnifeStroke } from './knife-viewmodel';
import { HANDS_MIX, plateCue } from './hands-audio';
import { WEAPON_MODE_CUE, weaponSettleCue, weaponSwitchCue } from './weapon-switch-audio';
import { HIT_CONFIRM_GAP, createEarRing, createSlideScrape, damageCues, grenadeBounces, hitConfirmGroups, lowHealthPulse, stepGroup, type Vitals } from './combat-feedback';
import { createActorFootsteps } from './actor-footsteps';
import { lightningStrike, strikeClock } from './lightning';
import { setWeaponRain } from './weapon-surface';
import { CRASH_SPEED_LOSS, createWorldLoops, crossedLightning, dragonBoatStroke, worldLoopTargets, type WorldSoundState } from './world-audio';
import { playMenuSound } from '../lib/menu-audio';
import { GRENADE_MIN_WINDUP, GRENADE_PIN_OUT, GRENADE_READY_SECONDS, GRENADE_RECOVERY_SECONDS, GRENADE_STOW_SECONDS, GRENADE_SWING_SECONDS } from './fps-grenade-motion';
import { createGrenadeVisuals } from './grenade-visuals';
import { grenadeDangerRadius, grenadeWhistleLine } from './grenade-catalog';
import { initialUtilityChoice, utilityGroup, utilityOption, utilityOptions, UTILITY_HOLD_MS, type UtilityGroup, type UtilityOption } from './utility-wheel';
import { arenaConditionModifiers, grenadeConditionViews, type ActiveGrenadeConditions, type GrenadeConditionView } from './grenade-effects';
import { bipodRecoilMultiplier } from './weapon-support';
import { worldAtmosphereSteps } from './world-atmosphere';
import { createWetSurfaces } from './wet-surfaces';
import { createNightLights, nightLevel } from './world-night-lights';
import { DISTRICT_INTERIORS } from './district-interiors';
import { getRegion } from './regions';
import { INFANTRY_SPEED, movementFrameSteps, createMovementMotion, resetMovementMotion, advanceGroundMotion, advanceBodyMotion, bufferJump, consumeJump, landMovement, INFANTRY_GRAVITY, INFANTRY_JUMP_SPEED } from './fps-movement';
import { createVerticalMovement, MAX_STEP_HEIGHT } from './vertical-movement';
import { createVerticalNavigator, elevatedLootAnchors } from './vertical-navigation';
import { getWalkSurfaces, getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { seatPoint, seatFacing, vehicleRayDistance, type VehicleControls } from './vehicle-seats';
import { placeVehicleFirstPersonCamera } from './vehicle-first-person';
import { boardingCues, boardingCuesBetween, createBoardingGlide, type BoardingCue } from './vehicle-boarding';
import { PRONE_EYE_HEIGHT, weaponBraced, unsupportedRecoilDamage, stanceRecoilMultiplier } from './fps-stance';
import { pickupSlot, restoreCarrySlots } from './armory-slots';
import { equipmentMovement } from './fps-encumbrance';
import { createFpsBody } from './fps-body';
import { beginWeaponSwitch, weaponSwitchFrame, carryViewPose, weaponCarryClass, type WeaponSwitch } from './fps-weapon-carry';
import { buildServiceWeapon } from './service-weapon-models';
import { impactSurfaceNormal } from './fps-impact-normal';
import { hitFinish } from './fps-finish';
import { propFinish } from './live-prop-finish';
import { hitSurface, SURFACE_LOOKS } from './fps-surfaces';
import * as THREE from 'three';
import { requestFpsPointerLock, requiresFpsPointerLock, turnFpsLook, clampFpsPitch } from './fps-pointer';
import { bodySolid, stepPastBodies } from './body-blocking';
import { atShutter, canPoint, LIVE_PROP, livePropBody, livePropPoint, meetLiveProp, shutterClosed, shutterSolids, waterPush, type LivePropState } from './live-props';
import { createCarAlarmAudio } from './car-alarm-audio';
import { dragLook, resolveMovement, stickKeys, type StickVector } from './touch-controls';
import { haptic, isGamepadActive, stopHaptics } from '../lib/gamepad-input';
import { fireStrength } from './haptics';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { meterPlay } from '../lib/telemetry';
import { HIP_FOV, isChambered, aimWorldFov, secondSight, advanceWeapon, beginReload, chamberRound, magazineRounds, findTrait, fireWeapon, interruptReload, reloadAnimationProgress, reloadDuration, roundReady, validWeaponIndex, FPS_SPAWN, FPS_WEAPONS, movementInput, type WeaponSpec, type WeaponState } from './fps-rules';
import { availableMagazineSlots, addReserveMagazines, magazineCapacity, reserveRoom, spareMagazines, type MagazineInventory } from './magazine-inventory';
import { addReserveRounds, createPooledLoadout, packCentralCrateMagazines, replacePooledWeapon, type AmmoPools } from './ammo-pools';
import { firstVisibleHit, isVisibleHit, visibleHits } from './fps-raycast';
import { roundPath, throughCover } from './round-through';
import { sectorAt, zoneSectors } from './zone-sectors';
import { adoptPublishedRounds, advanceRound, createRound, needsFlight, MAX_ROUNDS_IN_FLIGHT, type InFlightRound, type PublishedRound } from './fps-projectiles';
import { MAX_WEAPON_RANGE, weaponRange } from './weapon-range';
import { waterImpactStrength, waterRicochet } from './fps-splashes';
import { isWaterObject, rippleWater } from './water';
import { setWaterSwimmer } from './water-waves';
import { setFoliageBodies, type FoliageBody } from './foliage-disturbance';
import { CAR_BODY, FALCON_ROTOR, gunBlast, roundAir, setAirSources, shotPassed, type RoundAir, type RotorSource, type SlipstreamSource } from './airflow';
import { createFpsEffects, type ImpactKind } from './fps-effects';
import { streakPaint, type StreakRound } from './bullet-streaks';
import { assistCone, assistLook, assistTrack, nearestOnFigure, ASSIST_RANGE } from './aim-assist';
import { getAimAssist } from './aim-assist-setting';
import { getHitmarkerSound } from './hitmarker-sound-setting';
import { getReloadStyle } from './reload-style-setting';
import { getRawMouse } from './raw-mouse-setting';
import { advanceRecoil, compensateRecoil, createRecoil, recoilPose, recoilView, recordRecoilShot, resetRecoil, takeAimPush } from './fps-recoil';
import { ISSUED_STYLE, effectStyleForWeapon, resolveEffectStyle, type EffectStyle } from './fps-effect-styles';
import type { ImpactProfile } from './fps-impact-profile';
import { spendRentalTime, tickLoadoutRentals, expireLoadoutRentals, expireRentals, claimElimination, createProfile, encikAddress, resolveLoadout, rewardAmount, completionXp, type ResolvedLoadout, type ExerciseReward, type ArmoryProfile, type VendorPurchaseResult } from './armory-state';
import { registerElimination, ELIMINATION_XP, ELIMINATION_CREDITS, type KillChain } from './progression';
import { sceneFlightObstacles } from './flight-obstacles';
import { resolveVehicleCrossing, vehicleArrivalClear } from './vehicle-crossing';
import type { VehicleCrewTransfer } from './arena-rules';
import type { VehicleState } from './vehicle-rules';
import { createFpsVehicles, vehicleModelSteps } from './fps-vehicles';
import { CAR_CHASE, createChaseCamera } from './vehicle-chase';
import { createCarEngine, createTyreSound, tyreSlip } from './vehicle-engine';
import { createWheelDust, tyreGround, type TyreGround } from './vehicle-dust';
import { minimapContactRange, MINIMAP_CONTACT_RANGE, type MinimapMarker } from './minimap';
import { MINIMAP_SIGHT_SECONDS, minimapMarkers, minimapSightings, type MinimapCloud } from './fps-minimap-contacts';
import type { VehicleKind } from './vehicle-rules';
import { VEHICLE_COMBAT, type VehicleDamageStage } from './vehicle-combat';
import { dressCarriedWeapon } from './armory-visuals';
import { createFigureGuns } from './figure-guns';
import { createMuzzleParticles } from './muzzle-particles';
import { createArenaRuntime, FIGURE_POSE, standInFigures, standInFigureSteps, type FigurePose } from './arena-runtime';
import { DEFAULT_VARIANTS } from './weapon-family-ids';
import type { ArenaActor, ArenaBark, ArenaEnvironment, ArenaHeat, ArenaSnapshot, ArenaVitals } from './arena-rules';
import { CALLOUT_COOLDOWN, CALLOUT_PAGES, getPlayerCallout, wheelSlot } from './player-callouts';
import { BARK_RANGE } from './npc-barks';
import { bearingTo, createLookAt, LOOK_AT, type LookPoint } from './look-at';
import { commanderWorth, createCommanderScene, type CommanderCard } from './commander-scene';
import { heardFrom, isCall } from './kite-operators';
import { ORDER_TUNING } from './squad-orders';
import type { BattlefieldSize } from './battlefield';
import { createSoloSession, type LanSession } from './lan-peer';
import { buildDistrictWorld, districtWorldSteps } from './district-world';
import { prepareExpeditionDistrict } from './expedition-district';
import { loadNavigationBake } from './navigation-bake-loader';
import { takeAllSteps, type Steps } from './district-standby';
import { gpuCaughtUp, yieldToPaint, type PlayLoadScreen } from './play-load-stages';
import { getFpsDistrict } from './fps-districts';
import { createExpeditionMarkers } from './expedition-visuals';
import { createLootGround } from './expedition-ground';
import { borderRise, worldGatewayAction, findWorldGateway, resolveWorldTransition, resolveWorldBorderCrossing, getWorldZone, WORLD_GATEWAYS, type WorldZoneId, type WorldTransition, type ZoneSpawn, type ZonePosition } from './world-zones';
import { createFpsSurface, fpsPixelRatio, type FpsSurface } from './fps-surface';
import { beginProfiledFrame, endProfiledFrame, reportSimulationThread } from './perf-overlay';
import { createFrameLimiter, getGraphicsSettings, SHADOW_MAP_SIZE, subscribeGraphics } from './graphics-settings';
import type { ExpeditionLoot, FieldLoot } from './expedition-loot';
import { nearestNpc, npcInteractionPrompt, type ExpeditionNpc } from './expedition-npcs';
import { itemById } from './armory-catalog';
import { DEFAULT_FPS_DEBUG, normalizeFpsDebug, readFpsDebug, saveFpsDebug, type FpsDebugSettings } from './fps-debug';
import { pouchWeaponOffset } from './fps-pouch-reload';
import { readyEnergy, readyViewKick, reloadEnergy } from './fps-reload-energy';
import { loadHandModel } from './hand-model';
import { createWeaponHandling } from './fps-viewmodel';
import { magazineAmmoState } from './magazine-ammo';
import { aimedSightViewFov, createScopeRenderer, getWeaponSight, magnifiedSightWeight, scopeScreenScale, setSightNightVision } from './weapon-optics';
import { DEFLECT_LINE } from './armor-inserts';
import { muzzleSocket, railEmitters } from './weapon-accessory-models';
import { poseMP5Pair } from './mp5-model';
import { accessorySpreadScale, hasLaser, hasLight, type MuzzleDevice, type RailDevice } from './weapon-accessories';
import { createRailEffects, laserShotLine, railDeviceAim, railZero } from './weapon-rail-effects';
import { accelerateInstancedRaycasts } from './instanced-raycast';
import { separateInstancedMaterials } from './instanced-materials';
import { createOpticReflectionRenderer } from './weapon-reflections';
import { weaponReloadMotion, handleSide, INSPECT_DURATION, inspectMotion, LOCKS_OPEN, onlyLetGo, READY_SECONDS, readyBeats, readyMotion, reloadSoundContact, reloadStage, smoothStep, OWN_RELOAD_SOUNDS } from './fps-weapon-motion';
import { armReloadGate, reloadInterrupt } from './fps-reload';
import { runningWeaponMotion } from './fps-weapon-run';
import { advanceSprintBreak, createSprintBreak, sprintDropsToggledAim, sprintStandsUp } from './fps-sprint';
import { groundGrade } from './ground-grade';
import { advanceBelly, createDive, diveView, diving, endDive, landDive, meetRise, resolveBellyContact, startDive, tickDive } from './fps-dive';
import { SLIDE_ENTRY_SHARE, SLIDE_EYE_HEIGHT, slideSpread, advanceSlide, coolSlide, createSlide, endSlide, resolveSlideContact, startSlide } from './fps-slide';
import { createMantleHands, mantleMotion } from './fps-mantle-hands';
import { advanceSwim, createSwim, createSwimHands, swimMotion } from './fps-swim-hands';
import { MANTLE_AIR_MIN, MANTLE_AIR_REACH, MANTLE_GROUND_MIN, MANTLE_REACH, advanceMantle, createMantle, planMantle, startMantle, type MantlePlan } from './fps-mantle';
import { createFpsComms, type CommsEntry } from './fps-comms';
import { createEncikRadio, type EncikAddress, type EncikCallout, type EncikEvent } from './fps-callouts';
import { createEncikAudio } from './encik-audio';
import { encikRecordingUrl } from './encik-recordings';
import { createMatchAnnouncer, createMatchCallQueue, matchCallPriority, matchMode, matchResultEvent, matchStartEvent, type MatchCallEvent } from './match-callouts';
import { DEFAULT_AIM_MODE, openingMemory, type AimMode, type HoldHint } from './streamer-prediction';
import { createPlayerPilot, DEFAULT_PILOT_SKILL, normalizePilotAction, PILOT_HEALING_KINDS, PILOT_INTERVAL, type PilotSkill, type PilotObservation, type PilotContact, type PilotGoal, type PlayerPilot } from './fps-pilot';
import { visiblePilotContacts, type PilotSubject } from './fps-pilot-perception';
import { createStrategyPlanner, llmPilotStrategy } from './pilot-strategy';
import { findWorldRoute } from './world-zones';
import { advanceBloom, createWeaponBloom, recordBloomShot, sampleShotSpread, weaponSpread } from './fps-accuracy';
import { combatCues, combatPhase, combatTimeline, cratePose, flyerPose, getCombatEvent, transportPose, WHISTLE_LEAD, type CombatEventDescriptor } from './combat-events';
import { createCombatEventVisuals } from './combat-event-visuals';
import { createStageView } from './levolution-stage';
import { WADE, levolutionMarkers, stageDarkness, stageWade } from './levolution';
import { bannerOf, threatens } from './combat-event-catalog';
import { factionIdOf, getArenaFaction, hostile, isProxyFaction, PLAYER_FACTION, SQUAD_FACTIONS, type SquadFaction } from './arena-factions';
import { measureSceneSteps } from './scene-ray-index';
import { FIGURE_MODELS, preloadFigureModels } from './character-models';
import { characterBounds, characterPoints, createIffTracker, projectIffFrame, EMPTY_IFF_FRAME, type IffFrame, type IffSubject } from './fps-iff';
import { rangeFigureSteps, type RangeFigures } from './range-figures';
import { rangeFieldSteps, reclaimRangeHull } from './range-field';
import { RANGE_FIRE, rangeDrillView, rangeDummyTier, type RangeSetup, type RangeView } from './range-host';
import { createRangeMotorPools } from './range-motor-pools';
import { clearVehicleSpawn } from './world-vehicles';
import { HEAT_CALLS } from './faction-heat';
import { createCombatAudio, distanceGain } from './combat-event-audio';
import { createAmbientSky } from './ambient-sky-visuals';
import { COASTAL_SEA, type AmbientKind } from './ambient-sky';
import { gunfireReports } from './gunfire-reports';
import { createGunshotAudio, gunshotTone, mountedTone } from './gunshot-audio';
import { createFestiveShots } from './festive-shot-audio';
import { createSceneGunshotAcoustics, OPEN_GUNSHOT_ACOUSTICS } from './gunshot-acoustics';
import { combatOutput, disposeCombatOutput } from './combat-output';
import { createEmptyFireAudio, canDryFire } from './empty-fire-audio';
import { createImpactAudio, type ImpactSurface } from './impact-audio';
import { createCasingAudio } from './casing-audio';
import { createBulletFlybyAudio } from './bullet-flyby-audio';
import { createReloadAudio } from './reload-audio';
import { createSfxBank, type SfxGroup } from './sfx-bank';
import { getEnvironmentSettings } from './environment-settings';
import { createHitDirectionOverlay, createHitDirections, hitBearing, hitStrength } from './fps-hit-direction';
import { addPoses, createFlinch, flinchStrength } from './fps-flinch';
import { advanceSupplyUse, startSupplyUse, supplyProfile, supplyProgress, SUPPLY_MOVE_SCALE, type SupplyProfile, type SupplyStyle, type SupplyUse } from './fps-healing';
import { createSupplyViewmodel } from './fps-supply-viewmodel';
import { heldSupplies, pickUtility, utilityBelt, utilityKind, utilitySlot, UTILITY_SLOTS, type UtilityKind, type UtilitySlotView } from './utility-belt';
import { aimSpeedScale, cycleRate, foodEffectViews, footSpeedScale, loadRelief, recoilScale, reloadRate, type ActiveFoodEffects, type FoodEffectView } from './food-effects';
import { ammoBlocked, ammoTarget, utilityPickup, focusLoot, lootCard, withinReach, type CarriedGun, type LootCard } from './loot-focus';
import { armorPickup, type ArmorPickupAction } from './armor-pickup';
import { createSunShadows } from './fps-sun-shadows';
import { createViewmodelSunShade } from './viewmodel-sun-shade';
import { createViewmodelWallPress } from './viewmodel-wall-press';
import { gunHold, wallHold } from './weapon-hold';
import { createWorldOcclusion } from './world-occlusion';
import { createViewmodelOcclusion } from './viewmodel-occlusion';
import { createVisionSystem } from './fps-vision';
import { waterSplashExposure, createLensEffects } from './fps-lens';
import { activePalette, advanceVision, iffActive, iffOnly, nvgAimingActive, createVisionState, cycleVisionPalette, stepVisionButton, toggleVision, VISION_MOUNT_SECONDS, visionOverload, visionViews, type ThermalPalette, type VisionKind, type VisionSpec } from './vision-devices';

/** How many passive bots walk a training district. */
export const PASSIVE_BOT_COUNT = 6;
export interface FpsArenaOptions { match?: ArenaMatch; session: LanSession; botCount: number; composition?: string; profile: ArmoryProfile; environment?: ArenaEnvironment; initialVitals?: Partial<ArenaVitals>;
  /** A match link's own settings (match-link.ts), in place of the player's saved ones for this match. Solo only for difficulty. */
  difficulty?: import('./bot-difficulty').BotDifficulty; lobby?: Partial<import('./bot-lobby-setting').BotLobbySettings>; botChat?: import('./bot-chat-setting').BotChatMode }
export interface FpsCheckpoint { secondWind?: SecondWind; horse?: HorseLocation; health: number; armor: number; weapon: number; ammunition: WeaponState[]; pilot?: boolean; pilotStrategy?: 'local' | 'llm'; encikVoice?: boolean; comms?: readonly CommsEntry[];
  vehicleTravel?: { state: VehicleState; seat: number; view?: 'first-person' | 'third-person'; crew?: VehicleCrewTransfer };
  /** Departures remain absent on revisits, including after an on-foot journey. */
  vehicleDepartures?: Partial<Record<WorldZoneId, { kinds: VehicleKind[]; crew: string[] }>>;
  /** Only physical crossings resume automatically on the retained surface. */
  continuation?: { inputMode: FpsInputMode; keys: string[]; muted: boolean; stick?: StickVector | null };
  /** Remaining training stock, including free resupplies, without refilling on travel. */
  rangeSupplies?: Record<string, number>;
  /** Legacy calibre pools, read only when migrating an older checkpoint. */
  ammoPools?: AmmoPools;
  magazineInventory?: MagazineInventory;
  maidTravelSeconds?: number;
  /** The head-mounted device was switched on, so it stays on across the gateway. */
  vision?: boolean;
  /** Supplies picked up on this expedition and still on the belt; they never touch the saved profile. */
  /** Seconds until each used utility is full again, by catalogue id. */
  utilityCooldowns?: UtilityTimers;
  fieldSupplies?: Record<string, number> }
/** Training crosses borders and takes the bumboat without adopting expedition combat rules. */
export interface FpsRangeTravelOptions {
  spawn?: ZoneSpawn;
  checkpoint?: FpsCheckpoint;
  onTravel: (transition: WorldTransition, checkpoint: FpsCheckpoint) => void;
  /** As in the open world: whether a vehicle would arrive clear in the district waiting there, or undefined when none is. */
  arrivalClear?: (to: WorldZoneId, state: VehicleState) => boolean | undefined;
}
export interface FpsExpeditionOptions {
  proxyCampaign?: ProxyCampaign;
  /** Optional scale probes; normal district entry uses the 32-soldier default. */
  battlefieldSize?: BattlefieldSize;
  autoRespawn?: boolean;
  /** Chosen before expedition entry; survives district travel and field pickups. */
  startingProfile?: ArmoryProfile;
  infrastructure?: Map<WorldZoneId, Pick<ArenaSnapshot, 'facilities' | 'vehicles' | 'reinforcementClocks' | 'merlion'>>;
  zone: WorldZoneId; spawn?: ZoneSpawn; checkpoint?: FpsCheckpoint; profile: ArmoryProfile; loot: ExpeditionLoot;
  onTravel: (transition: WorldTransition, checkpoint: FpsCheckpoint) => void; onEquipment: (profile: ArmoryProfile) => void;
  onVendorPurchase: (catalogId: string, price: number) => VendorPurchaseResult;
  /** Whether a vehicle has room to arrive in a district that already waits beyond its border, or undefined when none does. */
  arrivalClear?: (to: WorldZoneId, state: VehicleState) => boolean | undefined;
}
/**
 * How long a trigger press is remembered, in seconds. The trigger is read once
 * a frame, so without this a tap released before the next frame — common on a
 * phone running the scene at 20–30 fps — or one landing in the last round's
 * cooldown was dropped, and holding was the only pull that reliably fired.
 */
const TRIGGER_BUFFER = .18;
/** What the round is being played with. A controller, like a thumb, plays without capturing the mouse. */
export type FpsInputMode = 'mouse' | 'touch' | 'gamepad';
const MAP_CAPTURE_GRACE_MS = 1500;
/** How near a friendly has to fall, in metres, for the radio to say what they left. */
const FRIENDLY_KIT_CALL_RANGE = 90;
const randomRoundId = () => globalThis.crypto?.randomUUID?.() ?? `round-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** A line said near the player, on the HUD's chatter strip for a few seconds. */
export interface ChatterLine { id: number; source: string; text: string; tone: 'self' | 'friend' | 'enemy' | 'player' | 'order' | 'chat-all' | 'chat-team'; until: number }
/** Seconds a chatter line stays on the HUD, and how many show at once. */
const CHATTER_SECONDS = 6, CHATTER_LINES = 4;
const ahMaLine = (health: number) => `Ah Ma: "Not yet! You haven't finished eating." Back up on ${Math.round(health)} HP.`;
export interface FpsHud {
  secondWind?: SecondWind;
  reserveCarrier?: { kind: ReserveCarrierKind; name: string; used: number; capacity: number; magazines: number; compatible: number; distance: number; arriving: boolean; canTransfer: boolean; progress: number; status: string };
  streakPlacement: StreakId | null;
  streakNotice: string;
  /** Live movement telemetry for the guided recruit course. */
  tutorial?: { feet: number; grounded: boolean; stance: 'stand' | 'crouch' | 'prone'; sprinting: boolean };
  /** The touch crouch latch as the engine holds it: a slide that comes up into a run lets it go. */
  crouchLatched?: boolean;
  encikCallout: EncikCallout | null; encikVoice: boolean; comms: readonly CommsEntry[];
  /** The callout wheel while it is open: the page shown and the slot the pointer is on. */
  calloutWheel: { page: number; slot: number | null } | null;
  scoreboardHeld: boolean;
  /** For the wheel's Orders page: allies in order range, and whether HQ will send a transport ('none' where it never will). */
  orderStatus: { allies: number; reinforce: 'ready' | 'none' | number } | null;
  /** Barks and callouts heard lately, newest last. */
  chatter: readonly ChatterLine[];
  pilotStrategy: 'local' | 'llm' | 'streamer'; pilotPlan: string;
  pilotEnabled: boolean; pilotStatus: string; pilotGoal: PilotGoal | null; pilotContacts: number; pilotAimSnaps: number;
  debug: FpsDebugSettings; debugAvailable: boolean; maxHealth: number; maxArmor: number;
  aimProgress: number; reloadEmpty: boolean; inspecting: boolean; /** Which look, while there is one. */ inspectLook?: InspectLook;
  /** Share of the held weapon's interrupted reload already done; the next reload resumes from it. */
  reloadSaved: number;
  /** A round sits in the held weapon's chamber, counted in `magazine`. */
  chambered: boolean;
  /** The held weapon's magazine is out: an interrupted reload left the well empty. */
  magazineOut: boolean;
  /** A trigger pull on the held weapon would fire, cooldown and reload aside. */
  roundReady: boolean;
  /** Monotonic empty-trigger event count, independent of successful shots. */
  emptyFires: number;
  /** The supply in the player's hands, while one is being used (G, or medical supplies taken with E). */
  supplyUse: { name: string; verb: string; progress: number; style: SupplyStyle; fromBelt: boolean } | null;
  /** The utility belt, every slot in order; `beltSelected` is the one G uses again. */
  belt: UtilitySlotView[]; beltSelected: UtilityKind;
  /** Meals still working (food-effects); the food slot's pick, null for Auto; the food picker while it is open. */
  /** The knife is held out, or null where there is none to be had: driving, swimming, or a range without a match host. */
  knife: boolean | null;
  grenadeHeld: { id: string; name: string; ready: number; cooked: number; fuse: number; pinned: boolean; under: boolean } | null;
  grenadeChoice: string | null; grenadePicker: { options: UtilityOption[]; slot: number | null } | null;
  conditions: GrenadeConditionView[]; grenadeWarnings: { serial: number; angle: number; remaining: number }[];
  foodEffects: FoodEffectView[]; recoveryChoice: string | null; recoveryItem: UtilityOption | null; combatItem: UtilityOption | null; recoveryPicker: { options: UtilityOption[]; slot: number | null } | null;
  crosshairSpread: number; /** The thumb's aim assist has a target, so the crosshair can say so. */ aimAssistLocked: boolean; hitKind: 'hit' | 'kill'; quickItem: string; quickType: 'FOOD' | 'UTILITY' | ''; quickCount: number;
  phase: 'loading' | 'ready' | 'deploying' | 'playing' | 'paused' | 'complete' | 'defeated' | 'error';
  carriedWeapons: number[]; carriedKg: number; movementScale: number;
  spareMagazines?: number; magazineCapacity?: number; reloadCapacity?: number;
  weapon: number; magazine: number; reserve: number; reloading: number;
  rangeDrill: RangeDrillView | null; rangeSupplyPrompt: string;
  headshot?: boolean;
  prone: boolean; braced: boolean; hits: number; shots: number; landed: number; health: number; armor: number; incoming: boolean; hurt: boolean; lastDamage: number; /** What the match just finished did to the player's rating, until the next one starts. */ ratingChange: RatingChange | null; earned: number; earnedXp: number; callout: string; chain: number; elapsed: number; aiming: boolean; hit: boolean;
  vehicleView: 'first-person' | 'third-person'; vehiclePersonalWeapon: boolean; vehicleSeat: number | null; vehicleCanFire: boolean; vehicleSeats: { label: string; name: string; occupied: boolean; self: boolean }[];
  vehicleAimX: number; vehicleAimY: number; vehicleAimVisible: boolean;
  vehicleHealth: number; vehicleMaxHealth: number; vehicleAmmo: number; vehicleAmmoMax: number; vehicleWeapon: string; vehicleDamage: VehicleDamageStage;
  vehicleHeading: number; vehicleClimb: number; vehiclePitch: number;
  swimming?: boolean; swimCanFire?: boolean;
  vehicle: VehicleKind | 'on-foot'; vehicleSpeed: number; altitude: number; interact: string; vehicleNotice: string; carDistance: number; helicopterDistance: number;
  locked: boolean; message: string; muted: boolean; x: number; z: number; yaw: number;
  /** Look pitch. Recoil moves this as well as the mouse, so nothing outside the
   * engine can dead-reckon where the shooter is pointing. */
  pitch: number; mapMarkers: MinimapMarker[]; mapContactRange: number;
  /** Which control scheme the round is running under; 'touch' skips pointer capture. */
  inputMode: FpsInputMode;
  /** What this screen saw broken in the match just finished, for the bill. */
  damage?: readonly DamageItem[];
  arena: ArenaSnapshot | null; arenaSelf: ArenaActor | null; arenaConnected: boolean; arenaStarted: boolean;
  merlion?: { state: MerlionState; operating: boolean; consoleNear: boolean; cacheNear: boolean; blocked: string; guide: boolean; waterStrength: number };
  respawn: PlayerRespawnView | null;
  /** The scene of death, shown before the respawn map or the respawn. */
  deathRecap: DeathRecapView | null;
  overviewZoom: number;
  deployment: DeploymentView | null;
  deploymentIntro: { stage: 'descent' | 'ready'; fade: number; /** Coming back from the respawn map, not arriving. */ respawn: boolean } | null;
  /** The mission feed, which outlives the descent while its letters leave. */
  deploymentBriefing: BriefingInfo | null;
  proxyMenu: boolean; proxyReach: boolean;
  expeditionZone: WorldZoneId | null; facility: FacilityState | null; facilityPrompt: string; lootPrompt: string;
  /** The item being looked at within reach, as its card shows it. */
  lootCard: LootCard | null; npcPrompt: string; travelPrompt: string; lootNotice: string; fieldLoot: FieldLoot[]; npcs: ExpeditionNpc[];
  credits: number; tokens: number;
  /** Named sub-area the player is standing in; '' on ground that belongs to none. */
  sector: string;
  /** Each side's heat where the player stands, 0–1, when the district has heat. */
  sectorHeat: Record<SquadFaction, number> | null;
  /** The combat event that most concerns the player right now, if any. */
  combatBanner: { text: string; tone: 'hazard' | 'notice' } | null;
  /** The alert on screen is about somewhere, and holding the look key turns the view to it (look-at). */
  canLookAt: boolean;
  /** Black Kite's commander has just landed for the first time: his name card. */
  commanderCard: CommanderCard | null;
  /** Whether this round runs combat events the debug panel can call in. */
  combatEventsAvailable: boolean;
  /** Levolution events this map can stage, for the debug panel (solo only). */
  levolutionEvents: { id: string; name: string }[];
  /** Combat events on the map: rings for marked areas and crates, dots for aircraft in the air. */
  mapDangers: { id: string; x: number; z: number; radius: number; kind: 'ring' | 'crate' | 'raider' }[];
  /** Jammed: the map shows static and nothing on it. */
  mapJammed: boolean;
  /** Standing in smoke or gas, and how thick it is where you are, for a screen overlay. */
  cloudCover: { kind: 'smoke' | 'gas'; amount: number } | null;
  /** The view draws smoke as a volume, so the overlay for standing in it can be light. */
  cloudDrawn?: boolean;
  /** The district map is open full-size (M) instead of the corner minimap. */
  mapExpanded: boolean;
  objectiveHints: boolean; objectiveMarkers: ObjectiveHint[];
  /** Stock take: where the stores are, and what is on its way somewhere. */
  stockSigns: (ObjectiveHint & Pick<StockSign, 'note' | 'tone'>)[];
  /** Where the view is on every frame, for whatever on screen has to stay with it. */
  view: ViewFeed | null;
  /** The worn night-vision or thermal device, if any, and what it is doing. */
  vision: { name: string; kind: VisionKind; generation: number; iff: boolean; iffOnly: boolean; on: boolean; palette: ThermalPalette | ''; palettes: number; warm: number; calibrating: boolean; overload: boolean; tripped: boolean } | null;
  /** Selected variable-scope power; fixed optics have no adjustment controls. */
  scopeZoom: ScopeZoom | null;
  /** The weapon in hand's laser (B) and light (L), and its offset dot (X cants onto it). */
  rail: { kind: RailDevice; on: boolean; laserOn?: boolean; lightOn?: boolean } | null; /** The gun's other sight, if it has two, and whether the eye is on it. */ secondSight: ReturnType<typeof secondSight>; canted: boolean;
}
export const initialFpsHud: FpsHud = { commanderCard: null, canLookAt: false, view: null, stockSigns: [], ratingChange: null, levolutionEvents: [], streakPlacement: null, streakNotice: '', scopeZoom: null, proxyMenu: false, proxyReach: false, rangeDrill: null, rangeSupplyPrompt: '', knife: null, grenadeHeld: null, grenadeChoice: null, grenadePicker: null, conditions: [], grenadeWarnings: [], inspecting: false, calloutWheel: null, scoreboardHeld: false, orderStatus: null, chatter: [], vision: null, rail: null, secondSight: null, canted: false, supplyUse: null, belt: [], beltSelected: 'bandage', foodEffects: [], recoveryChoice: null, recoveryItem: null, combatItem: null, recoveryPicker: null, mapExpanded: false, objectiveHints: false, objectiveMarkers: [], combatBanner: null, combatEventsAvailable: false, mapDangers: [], mapJammed: false, cloudCover: null, vehicleHeading: 0, vehicleClimb: 0, vehiclePitch: 0, vehicleView: 'third-person', vehiclePersonalWeapon: false, vehicleSeat: null, vehicleCanFire: false, vehicleSeats: [], vehicleAimX: 50, vehicleAimY: 50, vehicleAimVisible: true, vehicleHealth: 0, vehicleMaxHealth: 0, vehicleAmmo: 0, vehicleAmmoMax: 0, vehicleWeapon: '', vehicleDamage: 'intact', prone: false, braced: false, carriedWeapons: [0, 2], carriedKg: 0, movementScale: 1, quickItem: '', quickType: '', quickCount: 0, encikCallout: null, encikVoice: true, comms: [], pilotStrategy: 'local', pilotPlan: 'Local utility planner', pilotEnabled: false, pilotStatus: 'Player controls', pilotGoal: null, pilotContacts: 0, pilotAimSnaps: 0, crosshairSpread: 6, aimAssistLocked: false, hitKind: 'hit', aimProgress: 0, reloadEmpty: false, reloadSaved: 0, chambered: true, magazineOut: false, roundReady: true, emptyFires: 0, debug: { ...DEFAULT_FPS_DEBUG }, debugAvailable: true, maxHealth: 100, maxArmor: 0, phase: 'loading', weapon: 0, magazine: 30, reserve: 120, reloading: 0, hits: 0, shots: 0, landed: 0, health: 100, armor: 0, incoming: false, hurt: false, lastDamage: 0, earned: 0, earnedXp: 0, callout: '', chain: 0, elapsed: 0, aiming: false, hit: false, vehicle: 'on-foot', vehicleSpeed: 0, altitude: 0, interact: '', vehicleNotice: '', carDistance: 0, helicopterDistance: 0, locked: false, inputMode: 'mouse', message: '', muted: false, x: FPS_SPAWN.x, z: FPS_SPAWN.z, yaw: FPS_SPAWN.yaw, pitch: FPS_SPAWN.pitch, mapMarkers: [], mapContactRange: MINIMAP_CONTACT_RANGE, arena: null, arenaSelf: null, arenaConnected: true, arenaStarted: false, respawn: null, deathRecap: null, overviewZoom: 1, deployment: null, deploymentIntro: null, deploymentBriefing: null, expeditionZone: null, facility: null, facilityPrompt: '', lootPrompt: '', lootCard: null, npcPrompt: '', travelPrompt: '', lootNotice: '', fieldLoot: [], npcs: [], credits: 0, tokens: 0, sector: '', sectorHeat: null };

function disposeAssets(roots: THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  roots.forEach(root => root.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.userData.sharedAsset) return;
    geometries.add(o.geometry);
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      materials.add(m);
      Object.values(m).forEach(value => { if (value instanceof THREE.Texture) textures.add(value); });
    });
  }));
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
  textures.forEach(t => { t.dispose(); if (typeof ImageBitmap !== 'undefined' && t.source.data instanceof ImageBitmap) t.source.data.close(); });
}

/** The kit that is worn and seen, without money, experience, supplies or the hours left on a rental. */
const kitOf = ({ rentals: _rentals, credits: _credits, tokens: _tokens, xp: _xp, consumables: _consumables, quickItem: _quick, utilityChoices: _utilities, stowedSupplies: _stowed, encikTone: _tone, ...kit }: ArmoryProfile) => JSON.stringify(kit);
/** The same of equipment already resolved, as training holds it. */
const NOT_WORN = new Set(['supplies', 'stowedSupplies', 'quickItem', 'quickCount', 'utilityChoices', 'equipmentRentals', 'rentalRemainingMs']);
const wornOf = (equipment: ResolvedLoadout) => JSON.stringify(equipment, (key, value) => NOT_WORN.has(key) ? undefined : value);
/**
 * Shader programs that have been drawn with, by any engine, on each kind of target: the world's picture, the canvas, the
 * scope's picture and the sun's depth map. Their pipelines are made there; for another kind the driver makes them again.
 */
const drawnPrograms = { world: new WeakSet<object>(), canvas: new WeakSet<object>(), scope: new WeakSet<object>(), shadow: new WeakSet<object>() };
/** Draws, and remembers with what. Returns whether any of it was new to that kind of target. */
function drawFirst(renderer: THREE.WebGLRenderer, kind: 'world' | 'canvas' | 'scope', draw: () => void) {
  const { seen, shadows } = programsDrawn(renderer, draw); let fresh = false;
  for (const [programs, drawn] of [[seen, drawnPrograms[kind]], [shadows, drawnPrograms.shadow]] as const)
    for (const program of programs) if (!drawn.has(program)) { drawn.add(program); fresh = true; }
  return fresh;
}
/** Programs three has already asked the driver about (`readProgram`). */
const readPrograms = new WeakSet<object>();
/** What a waiting engine is given when the player reaches it: where they stand and all they carry, in the open world as
 * profiles and in training as the equipment itself. */
export type FpsArrival = { spawn: ZoneSpawn; checkpoint: FpsCheckpoint } & ({ profile: ArmoryProfile; startingProfile: ArmoryProfile } | { loadout: ResolvedLoadout })
/** Longest, in milliseconds, that the loading screen waits for soldiers' models after the district's own are in. */
const SOLDIERS_WAIT = 6000;
/** For an engine built ahead of its player (district-standby.ts). It draws, hears and says nothing until `arrive`. */
export interface FpsStandby { run<T>(steps: Steps<T>): Promise<T>; onReady?: () => void }
export interface FpsEngineOptions { armoryProfile?: () => ArmoryProfile; surface?: FpsSurface; rangeTravel?: FpsRangeTravelOptions; rangeDrill?: RangeDrillId; tutorial?: boolean; deploymentIntro?: boolean; region?: WorldZoneId; playerPilot?: PlayerPilot; onLoadout?: (equipment: ResolvedLoadout) => void; onRentalTime?: (elapsedMs: number) => void; loadout?: ResolvedLoadout; combat?: boolean; /** Training with passive bots: the district's own free-for-all, in which no bot fires and nothing is paid. */ passiveBots?: boolean; arena?: FpsArenaOptions; expedition?: FpsExpeditionOptions; onComplete?: (reward: ExerciseReward) => void; onElimination?: (id: string, bounty?: RaiderBounty) => void; onConsume?: (id: string) => void; onFullscreen?: () => void; loadScreen?: PlayLoadScreen;
  /** Read per callout, so a level-up mid-exercise is heard immediately. */
  encik?: () => EncikAddress;
  /** A match's simulation worker stopped mid-match. The match cannot go on; the caller starts it again (the worker is not tried twice). */
  onSimulationLost?: () => void;
  /** Whether what happens now counts towards the player's gun records. Asked every frame; cheats can be turned on part-way. */
  keepsRecords?: () => boolean;
  /** Shown on the start card once loaded: why this game is starting again. */
  notice?: string;
  /** At the start of each frame that will be drawn, before anything of it is: when the next district is built. */
  beforeFrame?: () => void;
  /** The next district is built while this one is played (`beforeFrame`): what the two share is made ready behind the loading screen. */
  buildsAhead?: boolean;
}
export function createFpsEngine(host: HTMLDivElement, onHud: (hud: FpsHud) => void, options: FpsEngineOptions = {}) { return takeAllSteps(fpsEngineSteps(host, onHud, options)); }
/** The engine's set-up, able to stop between one piece and the next, or for good before it is finished. */
export function* fpsEngineSteps(host: HTMLDivElement, onHud: (hud: FpsHud) => void, options: FpsEngineOptions = {}, standby?: FpsStandby) {
  const running: (() => void)[] = []; let built = false;
  try { const engine = yield* setUpFpsEngine(host, onHud, options, standby, running); built = true; return engine; }
  finally { if (!built) running.forEach(stop => stop()); }
}
/** `running`: how to stop what goes on by itself, for a set-up that is given up half way. */
function* setUpFpsEngine(host: HTMLDivElement, onHud: (hud: FpsHud) => void, options: FpsEngineOptions, standby: FpsStandby | undefined, running: (() => void)[]) {
  /** Whether this engine has the screen, the controls and the sound. */
  let engaged = !standby;
  const expedition = options.expedition;
  /**
   * The per-frame JSON state on the canvas (movement, magazines, shake, rain...)
   * exists for the browser smokes, which run on the dev server. A production
   * build skips it; so does dev with `globalThis.blockplayProfileLikeProduction`, for profiling.
   */
  const debugDatasets = import.meta.env.DEV && !(globalThis as { blockplayProfileLikeProduction?: boolean }).blockplayProfileLikeProduction;
  // Its arena options are made below, once the district is built.
  const sparring = !!options.passiveBots && !expedition && !options.arena && !options.tutorial;
  const rangeTravel = !expedition && !options.arena && !options.tutorial && !sparring ? options.rangeTravel : undefined;
  let checkpoint = expedition?.checkpoint ?? rangeTravel?.checkpoint;
  const tdm = !expedition && options.arena?.match?.mode === 'team-deathmatch' ? options.arena.match : undefined;
  const hardpoint = !expedition && options.arena?.match?.mode==='hardpoint' ? hardpointArena(options.arena.match.area) : undefined;
  const stockTake = !expedition && options.arena?.match?.mode === 'stock-take' ? options.arena.match : undefined;
  const teamMatch=!!tdm || !!hardpoint || !!stockTake;
  /** The arena of a match between two sides. */
  const teamArea = tdmArea(hardpoint?.area.id ?? tdm?.area ?? stockTake?.area ?? '');
  const ladder = !expedition && options.arena?.match?.mode === 'weapon-ladder';
  const ffa = !expedition && (options.arena?.match?.mode==='free-for-all' || ladder) && options.arena?.match?.area ? ffaArea(options.arena.match.area) : undefined;
  const boundedMatch=teamMatch || !!ffa;
  const freeForAll = !expedition && (!!options.arena || sparring) && !teamMatch;
  const region = expedition?.zone ?? (teamArea?.region ?? ffa?.region ?? options.region) ?? 'marina-bay';
  const district = options.tutorial ? TUTORIAL_DISTRICT : getFpsDistrict(region), spawn = rangeTravel?.spawn ?? district.spawn, laneTargets = district.targets;
  /** The lane at the firing point, then, on a practice range, the field targets out in the district. */
  let targetPositions: readonly ZonePosition[] = laneTargets;
  const practiceRange = !expedition && !options.arena && !options.tutorial && !sparring;
  /** Alone on the match host with dummies to shoot at: a practice range, or the recruit course. */
  const onRange = practiceRange || !!options.tutorial;
  const startMeter = () => meterPlay(options.tutorial ? 'tutorial' : expedition ? 'world' : practiceRange || sparring ? 'training' : tdm ? 'tdm' : hardpoint ? 'hardpoint' : stockTake ? 'stock-take' : ladder ? 'ladder' : options.arena ? 'ffa' : 'training', region, !!options.arena && options.arena.session.role !== 'solo');
  let usage = engaged ? startMeter() : undefined;
  let drillMode: RangeDrillId = practiceRange && validRangeDrill(options.rangeDrill) ? options.rangeDrill : 'classic';
  /** What the match host was told to stand up (range-host.ts), once the place is built. It says how the dummies are. */
  let rangeSetup: RangeSetup | null = null;
  let rangeShots = 0;
  /** The appearance of each dummy last counted as put down. */
  const rangeFell = new Map<number, number>();
  let rangeCompletionAge = 0;
  const currentLifeAccess = (profile: ArmoryProfile) => ({ ...profile, owned: [...profile.owned, ...Object.keys(profile.rentals)] });
  const copyProfile = (profile: ArmoryProfile): ArmoryProfile => JSON.parse(JSON.stringify(profile));
  let fieldProfile = copyProfile(expedition?.profile ?? options.arena?.profile ?? options.armoryProfile?.() ?? createProfile());
  let startingProfile = copyProfile(expedition?.startingProfile ?? fieldProfile);
  // District travel keeps weapon choices, but never reissues the entry-time rental balance.
  startingProfile.rentals = { ...fieldProfile.rentals };
  let respawnProfile = expireRentals(startingProfile), rentalTimeSpent = 0;
  let equipment = expedition ? resolveLoadout(fieldProfile, { deferRentalExpiry: true }) : options.loadout || resolveLoadout(createProfile()), specs = equipment.weapons;
  const undress: (() => void)[] = [];
  const fpsSurface = options.surface ?? createFpsSurface(host), { renderer } = fpsSurface;
  // Sun shadows follow the camera (fps-sun-shadows) and stay off on software renderers.
  if (engaged) { renderer.shadowMap.enabled = false; renderer.autoClear = false; }
  const canvas = renderer.domElement; canvas.tabIndex = 0;
  const label = `${expedition ? getWorldZone(expedition.zone).name + ' expedition' : district.label + (hardpoint?' Hardpoint':tdm ? ' Team Deathmatch' : stockTake ? ' Stock take' : ladder ? ' Weapon ladder' : freeForAll ? ' Free for All' : ' range')}. WASD to move, mouse to look, click to fire.`;
  if (engaged) canvas.setAttribute('aria-label', label);
  // Settings › Advanced › Background simulation: the worker starts building its own copy of the map here, before
  // the engine builds the drawn one, so the two builds run side by side and loading waits for neither twice.
  const simWorld: import('./sim-worker').SimWorldSpec | undefined = expedition ? { kind: 'expedition', zone: expedition.zone, spawn: expedition.spawn } : !options.arena ? undefined
    : hardpoint ? { kind: 'hardpoint', area: hardpoint.area.id } : tdm ? { kind: 'team-deathmatch', area: tdm.area } : stockTake ? { kind: 'stock-take', area: stockTake.area } : ffa ? { kind: ladder ? 'weapon-ladder' : 'free-for-all', area: ffa.id }
    // The whole-district free-for-all (the LAN and public default), when nothing but the district itself shapes its rules.
    : freeForAll && !options.tutorial && !options.arena.environment ? { kind: 'district', zone: region } : undefined;
  // An expedition is given its solo session below.
  performance.mark('blockplay-load:start');
  const simStarting = simWorld && options.arena?.session.role !== 'guest' && simThreadForMatch() === 'worker' ? prepareWorkerSimulation(simWorld, !!standby) : undefined;
  running.push(() => simStarting?.dispose());
  const zoneWorld = options.tutorial ? buildTutorialWorld() : hardpoint ? buildHardpointWorld(hardpoint.area.id) : tdm ? buildTeamDeathmatchWorld(tdm.area) : stockTake ? buildStockTakeWorld(stockTake.area)
    : ffa ? buildFreeForAllWorld(ffa.id, ladder) : yield* districtWorldSteps(region, expedition?.spawn, { barricades: freeForAll && !sparring, ...(standby ? { farShore: 'wait' } : {}) });
  // Each match draws for itself whether its bots include a named star or a dud (bot-talent).
  if (boundedMatch && options.arena) options = {...options,arena:{...options.arena,environment:{...zoneWorld.environment,story:matchStory(options.arena.match!),lobby:{roll:Math.random(),...getBotLobbySettings(),...soreLobby(options.arena.session.id),...options.arena.lobby}}}};
  if (sparring || onRange) {
    // The district as the open world patrols it, without its events, transports or factions. The range has nobody in it but the player.
    // Named by what is left out, so that whatever a district gains later is here too.
    const { endless: _endless, battlefield: _battlefield, combatEvents: _events, reinforcements: _transports, navalSites: _naval, paratroopers: _drops, heat: _heat, ...grounds } = zoneWorld.environment!;
    options = { ...options, arena: { session: createSoloSession('Trainee'), profile: copyProfile(options.armoryProfile?.() ?? createProfile()), botCount: sparring ? PASSIVE_BOT_COUNT : 0, composition: 'mixed',
      environment: { ...grounds, passive: true, ...(onRange ? { playerSpawn: spawn, departedVehicles: checkpoint?.vehicleDepartures?.[region]?.kinds } : {}) } } };
  }
  performance.mark('blockplay-load:world');
  yield 'engine 1';
  const world = zoneWorld, stores = 'stores' in zoneWorld ? (zoneWorld as ReturnType<typeof buildStockTakeWorld>).stores : undefined; world.stamps.forEach(o => o.visible = false);
  // A third of the scene is hidden at any time (pooled effects, figures' spare parts); the renderer's
  // every-frame matrix pass skips it. Explicit forced updates still reach everything.
  skipHiddenMatrixUpdates(world.scene);
  // Before night lights and shadows patch the materials: see instanced-materials.
  separateInstancedMaterials(world.scene);
  const atmosphere = yield* worldAtmosphereSteps(world.scene, getRegion(region).stamps, world.obstacles, !!options.arena && options.arena.session.role !== 'solo', renderer, options.tutorial, world.bounds.groundHeight);
  yield 'engine 2';
  // Streetlamps, their pools and lit windows, for dusk and night.
  const nightLights = createNightLights(world.scene, { roads: getRegion(region).mapRoads, roadWidth: getRegion(region).roadWidth, bounds: world.bounds, obstacles: world.obstacles, interiors: DISTRICT_INTERIORS[region] });
  const sunShadows = createSunShadows(renderer, world.scene);
  yield 'engine 3';
  let playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
  let footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
  const expeditionSession = expedition ? createSoloSession('Explorer') : null;
  if (expedition && zoneWorld && expeditionSession) options = { ...options, arena: { session: expeditionSession, profile: fieldProfile, botCount: zoneWorld.zone.botCount, composition: zoneWorld.zone.composition, environment: zoneWorld.environment, initialVitals: expedition.checkpoint } };
  // Shared with the simulation worker, which prepares its own copy of the district the same way.
  const expeditionDistrict = expedition ? prepareExpeditionDistrict(world, expedition.zone) : undefined;
  yield 'engine 4';
  const npcs = expeditionDistrict?.npcs ?? [];
  const infrastructure = expeditionDistrict?.infrastructure;
  const fleetSpawns: VehicleSpawns = infrastructure?.fleetSpawns ?? { ...district.vehicles, ...(region === 'marina-bay' && !options.tutorial ? DRAGON_BOAT_SPAWNS : {}) };
  const facilitySites = infrastructure?.facilitySites ?? [];
  const structureLayout = infrastructure?.structures ?? { id: 'empty', structures: [] };
  const installedStructures = expeditionDistrict?.installedStructures ?? installStructureLayout(world, structureLayout);
  const navigationBake = expedition ? loadNavigationBake(region) : Promise.resolve(undefined);
  if (expedition && options.arena?.environment) {
    if(expedition.battlefieldSize)options.arena.environment.battlefield={size:expedition.battlefieldSize};
    options.arena.environment.proxies = expedition.proxyCampaign ?? createProxyCampaign();
    const saved = expedition.infrastructure?.get(expedition.zone);
    options.arena.environment.departedCrew = checkpoint?.vehicleDepartures?.[region]?.crew;
    options.arena.environment.departedVehicles = checkpoint?.vehicleDepartures?.[region]?.kinds;
    options.arena.environment.savedReinforcementClocks = saved?.reinforcementClocks;
    options.arena.environment.savedMerlion = saved?.merlion;
    options.arena.environment.facilities = { sites: facilitySites, saved: saved?.facilities, savedVehicles: saved?.vehicles };
    options.arena.environment.navigationAnchors=[...(options.arena.environment.navigationAnchors??[]),...installedStructures.navigationAnchors];
    footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
  }
  const rangeStock = rangeEquipmentStock(equipment.supplies, equipment.stowedSupplies);
  const supplyPoint = practiceRange ? rangeResupplyPoint(district.spawn, world.bounds, [...world.obstacles,
    ...district.props.map(([, x, z, w, d]) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 })),
    ...laneTargets.map(p => ({ minX: p.x - .5, maxX: p.x + .5, minZ: p.z - .5, maxZ: p.z + .5 }))], Object.values(fleetSpawns)) : null;
  const rangeStation = supplyPoint ? createRangeResupply(world.scene, supplyPoint) : null;
  if (rangeStation) {
    const floor = footMovement.supportHeight(supplyPoint!.x, supplyPoint!.z, MAX_STEP_HEIGHT, .4, 1.8) ?? 0;
    rangeStation.root.position.y = floor;
    world.obstacles.push(rangeResupplyObstacle(supplyPoint!, floor));
    footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
  }
  // The gallery wall and the bought-weapons table stand near the spawn, in training only.
  const armoryProfile = practiceRange ? options.armoryProfile : undefined;
  const armoryTable = armoryProfile ? rangeTableWeapons(armoryProfile()) : [], armoryPlan = rangeArmoryPlan(armoryTable.length);
  const armoryPlot = armoryProfile ? findRangeArmoryPlot(armoryPlan, { spawn: district.spawn, bounds: world.bounds,
    blocks: [...world.obstacles, ...district.props.map(([, x, z, w, d]) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }))],
    vehicles: Object.values(fleetSpawns), targets: laneTargets,
    floor: (x, z) => footMovement.supportHeight(x, z, (world.bounds.groundHeight?.(x, z) ?? 0) + MAX_STEP_HEIGHT, .4, 1.8),
    canStand: (x, y, z) => footMovement.canOccupy(x, y, z, .5, 1.8) }) : null;
  const armoryFloor = armoryPlot ? footMovement.supportHeight(armoryPlot.x, armoryPlot.z, (world.bounds.groundHeight?.(armoryPlot.x, armoryPlot.z) ?? 0) + MAX_STEP_HEIGHT, .4, 1.8) ?? 0 : 0;
  const rangeArmory = armoryPlot ? createRangeArmory(world.scene, armoryPlot, armoryPlan, armoryFloor, armoryTable) : null;
  if (armoryPlot) {
    world.obstacles.push(...rangeArmoryObstacles(armoryPlot, armoryPlan, armoryFloor));
    footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
  }
  let focusedRack: RangeArmoryEntry | null = null, rackCardKey = '', rackCard: LootCard | null = null;
  const rackLook = new THREE.Vector3();
  yield 'engine 5';
  const proxyVisuals = createProxyOperationVisuals(world.scene);
  const facilityVisuals = expeditionDistrict?.structureVisuals ?? null;
  const viewFeed = createViewFeed();
  const objectiveBeacons = expedition ? createObjectiveBeacons(world.scene, facilitySites) : null;
  const facilityCover = createSceneCover(world.scene);
  if (options.arena?.environment && (options.arena.environment.paratroopers || options.arena.environment.proxies)) options.arena.environment.dropColumnClear = createDropColumnCheck(facilityCover);
  yield 'engine 6';
  const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const vehicleModels = yield* vehicleModelSteps(equipment.vehicleSkins);
  const vehicles = createFpsVehicles(world.scene, world.obstacles, equipment.vehicleSkins, { models: vehicleModels, enabled: !boundedMatch, spawns: fleetSpawns, bounds: world.bounds, deriveFlightObstacles: region !== 'marina-bay', reducedMotion: () => !!motionPreference?.matches, exitFloor: (x, z) => footMovement.supportHeight(x, z, (world.bounds.groundHeight?.(x,z)??0)+MAX_STEP_HEIGHT, .38, 1.8) });
  yield 'engine 7';
  // Targets and parking for the two hulls out in the rest of the district: see range-field.
  const rangeField = practiceRange ? yield* (() => {
    const ground = (x: number, z: number) => world.bounds.groundHeight?.(x, z) ?? 0, flight = vehicles.flightObstacles(), solid = [...world.obstacles, ...vehicles.drivingObstacles];
    return rangeFieldSteps({ sectors: zoneSectors(region), spawn: district.spawn, lane: laneTargets, motorPool: [district.vehicles.car, district.vehicles.helicopter],
      keepOut: [{ ...spawn, radius: 12 }, ...WORLD_GATEWAYS.filter(g => g.from === region).map(g => ({ ...g.position, radius: g.radius + 6 })),
        ...(supplyPoint ? [{ ...supplyPoint, radius: 4 }] : []), ...(armoryPlot ? [{ x: armoryPlot.x, z: armoryPlot.z, radius: 12 }] : [])],
      canStand: (x, z) => footMovement.canOccupy(x, ground(x, z), z, .6, 2) && Math.abs((footMovement.supportHeight(x, z, ground(x, z) + .1, .5, 2) ?? 100) - ground(x, z)) < .05,
      canPark: (kind, spot) => clearVehicleSpawn(kind, spot, solid, flight, world.bounds) && Math.abs(ground(spot.x + 2, spot.z + 2) - ground(spot.x - 2, spot.z - 2)) < .5 });
  })() : null;
  if (rangeField) {
    targetPositions = [...laneTargets, ...rangeField.targets];
  }
  const rangeMotorPools = rangeField ? createRangeMotorPools(world.scene, rangeField.pools, (x, z) => world.bounds.groundHeight?.(x, z) ?? 0) : null;
  /** Hulls that left this district with the player stay gone. */
  let departedHulls: readonly VehicleKind[] = checkpoint?.vehicleDepartures?.[region]?.kinds ?? [];
  let motorPoolClock = 0;
  /** Brings a hull left far behind to the parking place nearest the player, and reissues one that was lost. */
  function tendMotorPools(dt: number) {
    if (!rangeField?.pools.length || (motorPoolClock += dt) < 1) return;
    motorPoolClock = 0;
    const moved: string[] = [];
    for (const kind of ['car', 'helicopter'] as const) {
      const hull = vehicles.states[kind];
      if (vehicles.active === kind || departedHulls.includes(kind) || !hull.despawned && (hull.health <= 0 || vehicleSpeed(hull) > .5 || hull.y > (world.bounds.groundHeight?.(hull.x, hull.z) ?? 0) + 1)) continue;
      const places = [{ name: 'the firing point', spot: district.vehicles[kind] }, ...rangeField.pools.flatMap(pool => pool[kind] ? [{ name: pool.name, spot: pool[kind]! }] : [])].map(p => ({ ...p, x: p.spot.x, z: p.spot.z }));
      const place = reclaimRangeHull(position, hull.despawned ? null : hull, places);
      // Not onto the other hull, wherever that has been left.
      const other = vehicles.states[kind === 'car' ? 'helicopter' : 'car'];
      if (!place || !other.despawned && Math.hypot(other.x - place.x, other.z - place.z) < 10) continue;
      arenaRuntime?.stationVehicle(kind, place.spot);
      moved.push(`${vehicleName(kind)} is parked at ${place.name}`);
    }
    if (moved.length) vehicles.setNotice(`${moved.join(' · ')}.`);
  }
  // A deployment stands on the ground where it is: a district's ground is not level everywhere (a street a kerb down).
  const onGround = (x: number, z: number, extra?: readonly Obstacle[]) => {
    const y = world.bounds.groundHeight?.(x, z) ?? 0;
    return footMovement.canOccupy(x, y, z, .5, 1.8, extra) && Math.abs((footMovement.supportHeight(x, z, y + .1, .4, 1.8) ?? 100) - y) < .05;
  };
  const deploymentPoints = expedition && !expedition.checkpoint && !expedition.spawn ? districtDeploymentPoints(expedition.zone, (x, z) =>
    onGround(x, z) &&
    npcs.every(n => Math.hypot(n.x - x, n.z - z) > 3) && Object.values(fleetSpawns).every(v => Math.hypot(v.x - x, v.z - z) > 8) &&
    facilitySites.every(f => Math.hypot(f.x - x, f.z - z) > (f.initialOwner === 'mercenaries' ? 35 : 8)),
    (x, z) => onGround(x, z, vehicles.footObstacles())) : [];
  if (options.arena?.environment?.navalSites?.length) options.arena.environment.navalSites = yield* navalSiteSteps(world.scene, options.arena.environment.navalSites, world.bounds, footMovement);
  yield 'engine 8';
  const deploymentIntro = createDeploymentIntro();
  let deploymentRoof: number | null = null, readySound = 0;
  const briefing = createBriefingClock();
  let respawnDescent = false;
  const introEligible = expedition ? !expedition.checkpoint && !expedition.spawn : !!options.deploymentIntro && !options.tutorial && !rangeTravel?.checkpoint;
  const overview = createDeploymentOverview(world.scene, deploymentPoints);
  const overviewHighest = world.obstacles.filter(o => !boundedMatch || o.maxX >= world.bounds.minX && o.minX <= world.bounds.maxX && o.maxZ >= world.bounds.minZ && o.minZ <= world.bounds.maxZ).reduce((height, o) => Math.max(height, o.maxY ?? 12), boundedMatch ? 12 : 80);
  let overviewZoom = 1, overviewPan = { x: 0, z: 0 }, overviewDrag: { id: number; x: number; y: number } | null = null;
  const initialOverviewActive = () => introEligible && ['loading', 'ready'].includes(hud.phase) && !deploymentIntro.begun;
  const respawnOverviewActive = () => !!expedition && hud.phase === 'playing' && hud.arenaSelf?.alive === false && !!hud.respawn && !deathScene;
  const overviewActive = () => initialOverviewActive() || respawnOverviewActive();
  const respawnPoints = () => (hud.respawn?.zones ?? []).map(p => ({ ...p, yaw: 0, pitch: 0 }));
  const overviewPoints = () => respawnOverviewActive() ? respawnPoints() : hud.deployment?.points ?? deploymentPoints;
  const overviewLook = { x: 0, y: 0 }, overviewCursor = { x: 0, y: 0 };
  let overviewHovered: string | null = null;
  const overviewSurface = host.parentElement ?? host;
  const deathTracker = createDeathRecapTracker();
  let deathScene: { cam: ReturnType<typeof createDeathCam>; recap: DeathRecap; age: number; feet: number; body: { x: number; z: number }; look: THREE.Vector3 | null; killerAt: { x: number; y: number; z: number } | null } | null = null;
  const leaveOverview = () => { overviewCursor.x = overviewCursor.y = 0; overviewHovered = null; };
  const pickOverview = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return overview.pick(camera, new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2));
  };
  const overviewView = () => overviewFrame(world.bounds, canvas.clientWidth, canvas.clientHeight, overviewHighest, overviewZoom, overviewPan, overviewLook);
  let deploymentChoice = 'random', deploymentResolved = false, resolvedDeployment: string | null = null;
  if (options.arena?.environment && deploymentPoints.length) options.arena.environment.deployments = deploymentPoints;
  vehicles.omit(checkpoint?.vehicleDepartures?.[region]?.kinds ?? []);
  let arenaRuntime: ReturnType<typeof createArenaRuntime> | null = null;
  const carChase = createChaseCamera();
  const chaseRay = new THREE.Raycaster(), chaseTarget = new THREE.Vector3(), chaseOffset = new THREE.Vector3();
  let vehicleView: 'first-person' | 'third-person' = checkpoint?.vehicleTravel?.view ?? 'third-person';
  let restoreVehicleLook = !!checkpoint?.vehicleTravel?.crew;
  const firstPersonVehicle = () => vehicleView === 'first-person' || ads || touchAim;
  const camera = new THREE.PerspectiveCamera(65, 1, WORLD_CAMERA_NEAR, 800); camera.rotation.order = 'YXZ';
  const occlusion = createWorldOcclusion(renderer, world.scene, camera);
  yield 'engine 9';
  const viewScene = new THREE.Scene(), viewCamera = new THREE.PerspectiveCamera(65, 1, 0.01, 3);
  // Every carried gun, the grenade and supply hands live here; nearly all of it is hidden. Reads of
  // weapon parts go through getWorldPosition/updateWorldMatrix, which refresh their own chain.
  skipHiddenMatrixUpdates(viewScene, { forcedToo: true });
  // Night vision and thermal (N, J for the palette): it draws over every pass below.
  const wetView = createWetSurfaces(viewScene, true);
  const viewOcclusion = createViewmodelOcclusion(renderer, viewScene, viewCamera);
  // The gun and hands stand in the god rays' way, though the world's depth never holds them.
  const sunBlocker = { scene: viewScene, camera: viewCamera };
  const vision = createVisionSystem(renderer, { world: world.scene, view: viewScene });
  const visionState = createVisionState(!!checkpoint?.vision && !!equipment.vision);
  const iffTracker = createIffTracker();
  // Sun flare, haze dust and rain on the lens, over the world and weapon and under any vision device.
  const lens = createLensEffects(renderer);
  const frameBlur = createFrameBlur(renderer);
  // The weapon has its own scene, so it is lit to match the world's hour by hand: same key direction, colour and balance.
  const viewSky = new THREE.HemisphereLight('#e4efff', '#576350', 2.1); viewScene.add(viewSky);
  const weaponLight = new THREE.DirectionalLight('#fff4dd', 2.5); weaponLight.position.set(1, 2, 1); viewScene.add(weaponLight);
  // Overhead streetlamp light at night, as strong as the pool the player stands in.
  const lampLight = new THREE.DirectionalLight('#ffd9a6', 0); viewScene.add(lampLight);
  const UP = new THREE.Vector3(.15, 1, .25).normalize();
  const VIEW_SKY = new THREE.Color('#e4efff'), VIEW_GROUND = new THREE.Color('#576350'), VIEW_KEY = new THREE.Color('#fff4dd');
  const viewTint = new THREE.Color(), viewQuaternion = new THREE.Quaternion();
  const scopeRenderer = createScopeRenderer(renderer);
  // Ultra only (Settings › Video), so it can afford a sharper picture: a larger
  // capture, smaller scenery and a longer reach than the renderer's defaults.
  const opticReflections = createOpticReflectionRenderer(renderer, { far: 250, minSize: 1, minTarget: 512 });
  const rig = new THREE.Group(); viewScene.add(rig);
  yield 'engine 10';
  const playerBody = createFpsBody(world.scene);
  yield 'engine 11';
  // Hands and the supply in them; `apply` lands its effect at the commit point and says whether it could.
  const supplyHands = createSupplyViewmodel(viewScene); yield 'supply hands';
  const mantleHands = createMantleHands(viewScene);
  const pickupHands = createPickupViewmodel(viewScene);
  const ammoPlacementHands = createAmmoPlacementViewmodel(viewScene); yield 'other hands';
  const merlionVisuals = createMerlionVisuals(world.scene);
  const swimHands = createSwimHands(viewScene), swim = createSwim();
  let merlionRenderState: MerlionState | undefined;
  const merlionPresentation = createMerlionPresentation((origin,direction,range)=>{
    let end=facilityCover.distance(origin,direction,range);
    for(const vehicle of Object.values(vehicles.states))if(!vehicle.despawned)end=Math.min(end,vehicleRayDistance(vehicle,origin,direction));
    for(const transport of hud.arena?.transports??[])if(transport.visible)end=Math.min(end,transportRayDistance(transport,origin,direction));
    return end;
  });
  const grenadeHands = createGrenadeViewmodel(viewScene, grenadeSet('grenade-frag', equipment.grenadeSkin)), knifeHands = createKnifeViewmodel(viewScene), gestureHand = createGestureViewmodel(viewScene), carryHands = stores && createCarryViewmodel(viewScene, stores.models);
  let supplyUse: (SupplyUse & { name: string; id: string; fromBelt: boolean; apply: () => boolean }) | null = null;
  let supplyGate = armReloadGate(false, false);
  const loader = new GLTFLoader(), templates: THREE.Group[] = [], weapons: THREE.Group[] = [];
  /** The guns other people carry, made from models nothing has dressed, and what flies out of them when they fire. */
  const bareGuns: (THREE.Group | null)[] = [], figureGuns = createFigureGuns(family => {
    if (family > 1 && !bareGuns[family]) { const model = buildServiceWeapon(FPS_WEAPONS[family].id); if (model) { templates.push(model); bareGuns[family] = model; } }
    return bareGuns[family];
  });
  const othersShots = createMuzzleParticles(world.scene, { world: true, most: 260 });
  const handling: ReturnType<typeof createWeaponHandling>[] = [], emptyReload = specs.map(() => false);
  let aimProgress = 0, previousReloadRemaining = 1;
  let lastBoltShot = -1, lastBoltCase = -1, boltSoundStage = 0;
  let inspectElapsed: number | null = null;
  /** Which look it is, the one asked for next, and how far it had got and had moved the gun when it was cut short, which it eases out of. */
  let inspecting: InspectLook = 'over', inspectNext: InspectLook | null = null, inspectTail = 0, inspectAt = 0, inspectSounds = 0;
  const inspectAdded = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0 };
  let weaponSwitch: WeaponSwitch | null = null;
  const switchStart = new THREE.Object3D();
  const switchReady = new THREE.Object3D();
  // Inputs held when a reload began, which do not interrupt it (see fps-reload).
  // Only a held sprint key counts as sprint intent there: a stick pushed to the rim never stops a reload.
  let reloadGate = armReloadGate(false, false), sprintIntent = false;
  // The trigger breaking a run (see fps-sprint); the stick's run state, for its hysteresis.
  const sprintBreak = createSprintBreak();
  let wasSprinting = false, stickRunning = false;
  const bloom = specs.map(() => createWeaponBloom());
  let spreadAngle = .005;
  const shotRight = new THREE.Vector3(), shotUp = new THREE.Vector3();
  const targets: { tier: RangeArmorTier; armor: number; meter: RangeDamageMeter; label?: ReturnType<typeof createRangeDamageLabel>; root: THREE.Group; hinge: THREE.Group; /** The mannequin, where the target is one: its arms and legs are limbs. */ dummy?: THREE.Object3D; hitZone: THREE.Mesh; headZone: THREE.Mesh; alive: boolean; activation: number; /** Height of the ground it stands on. */ floor: number; collider: { minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY: number }; health: number; maxHealth: number; bar: ReturnType<typeof createRangeDummyBar> }[] = [];
  const decorations = new THREE.Group(); world.scene.add(decorations);
  const propBoxes: Obstacle[] = [];
  /** Your section and some onlookers at a practice range: friendlies and neutrals for an IFF reader. */
  let rangeFigures: RangeFigures | null = null;

  // How each equipped weapon's shots look, resolved from the armoury: a premium
  // variant flares, traces and ejects in its own accent without the engine
  // knowing anything beyond "weapon 0" and "weapon 1". See fps-effect-styles.
  const weaponStyles = specs.map(effectStyleForWeapon);
  yield 'engine 12';
  // Muzzle flare, brass, sparks, dust, scorches and tracers, pooled and batched.
  // Its whole world-space tree carries `fpsEffect`, so gameplay rays skip it.
  const effects = createFpsEffects(world.scene, viewScene, { style: weaponStyles[0], reduced: () => getEnvironmentSettings().reducedEffects || !!motionPreference?.matches });
  effects.setStyles(weaponStyles, 0);
  // A laser's beam and dot, and a torch only when the loadout carries one (see weapon-rail-effects).
  const railEffects = createRailEffects(world.scene, specs.some(spec => hasLight(spec.accessories)), specs.some(spec => hasLaser(spec.accessories)));
  const laserRay = new THREE.Raycaster(), railFrom = new THREE.Vector3(), railTo = new THREE.Vector3(), railLight = new THREE.Vector3(), railForward = new THREE.Vector3(), railLightForward = new THREE.Vector3(), shotLaser = new THREE.Vector3();
  /** Whether the laser on the weapon in hand was lit and drawn last frame: only then do hip shots follow it. */
  let laserLive = false;
  /** What takes the carried pose out of the laser and torch; a shot's also takes out the lean away from a wall, which firing ends. */
  const carryZero = new THREE.Quaternion(), shotZero = new THREE.Quaternion();
  /** B/L: independent laser/light switches, shared across weapons. X: onto the gun's second sight, and how far over to it the weapon is. */
  const weaponDevices = createWeaponDevices();
  const scopeZoom = createScopeZoom(), scopeWheel = createScopeZoomWheel(), weaponWheel = createScopeZoomWheel();
  let cantWanted = false, cant = 0;
  // Levolution: the map's stage parts follow the events the authority has started.
  const stageEvents = options.arena?.environment?.levolution?.events ?? [];
  /** Set once this match's simulation is hosted on another thread: nothing here then moves the map's colliders but the stage view. */
  let hostedSimulation = false;
  const stageView = stageEvents.length ? createStageView(world, stageEvents, () => options.arena?.session.role === 'guest' || hostedSimulation) : null;
  /** The colliders changed: rebuild the player's movement, and step out of anything that landed on them. */
  function restagePlayer() {
    footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
    if (vehicles.active || footMovement.canOccupy(position.x, vertical, position.z, .38, 1.2)) return;
    for (let r = 1; r <= 16; r++) for (let k = 0; k < 12; k++) {
      const x = position.x + Math.cos(k * Math.PI / 6) * r, z = position.z + Math.sin(k * Math.PI / 6) * r, y = groundUnder(world.bounds, x, z, vertical);
      if (footMovement.canOccupy(x, y, z, .38, 1.8) && Math.abs((footMovement.supportHeight(x, z, y + .1, .38, 1.8) ?? 100) - y) < .1) { position = { x, z }; vertical = y; velocityY = 0; return; }
    }
  }
  yield 'engine 13';
  // Combat events are drawn from the descriptors the authority publishes.
  const eventRay = new THREE.Raycaster();
  const combatVisuals = createCombatEventVisuals(world.scene, (origin, direction, far) => {
    eventRay.set(origin, direction); eventRay.near = 0; eventRay.far = far;
    return firstVisibleHit(eventRay, gameplayCandidates())?.point ?? null;
  }, { reduced: () => getEnvironmentSettings().reducedEffects || !!motionPreference?.matches, ground: (x, z, y) => particleFloor(x, z, y) });
  const grenadeVisuals = createGrenadeVisuals(world.scene, (at, damage, set) => { combatVisuals.blast(at, damage > 90 ? 1 : .5, set && THROWABLE_BLASTS[set]); combatAudio.boom(at.distanceTo(camera.position), damage > 90 ? 1 : .5); ambientSky.startle(at, 1); }, p => { eventRay.set(p.clone().setY(160), new THREE.Vector3(0, -1, 0)); eventRay.near = 0; eventRay.far = 180; return (firstVisibleHit(eventRay, gameplayCandidates())?.point.clone() ?? p).add(new THREE.Vector3(0, .15, 0)); },
    // Smoke throws its shapes hard enough to clear the cloud before it closes over them.
    (at, set, id) => { if (at.distanceTo(camera.position) < 90) othersShots.confetti({ at, shapes: THROWABLE_CONFETTI[set], ...(id === 'grenade-frag' ? { count: 24, size: .46 } : id === 'grenade-smoke' ? { count: 18, size: .46, speed: 2.4 } : { count: 14, size: .34 }), reduced: getEnvironmentSettings().reducedEffects || !!motionPreference?.matches }); });
  const combatAudio = createCombatAudio(() => audio, () => hud.muted);
  const streakVisuals = createStreakVisuals(world.scene, at => { combatVisuals.blast(at, 1); combatAudio.boom(at.distanceTo(camera.position), 1); });
  const sfx = createSfxBank();
  const festiveShots = createFestiveShots();
  const gunshots = createGunshotAudio(() => audio, () => hud.muted || hud.phase !== 'playing', sfx, combatOutput);
  const gunshotSpaces = createSceneGunshotAcoustics(world.scene);
  const emptyFireAudio = createEmptyFireAudio(() => audio, () => hud.muted || hud.phase !== 'playing', sfx);
  const impactAudio = createImpactAudio(() => audio, () => hud.muted || hud.phase !== 'playing', sfx, combatOutput);
  const casingAudio = createCasingAudio(() => audio, () => hud.muted || hud.phase !== 'playing', combatOutput);
  const bulletFlybys = createBulletFlybyAudio(() => audio, () => hud.muted || hud.phase !== 'playing', sfx, combatOutput);
  const reloadAudio = createReloadAudio(() => audio, () => hud.muted || !['playing', 'deploying'].includes(hud.phase), sfx);
  // Scenery in the sky beyond the district: never a threat, never sent between peers (ambient-sky).
  // Roost sampling runs before the first render, so static world transforms must be ready.
  world.scene.updateMatrixWorld(true);
  yield 'engine 14';
  const birdRay = new THREE.Raycaster(), birdFrom = new THREE.Vector3(), birdDirection = new THREE.Vector3();
  const birdSurfaces = () => gameplayCandidates().filter(o => o !== vehicles.root && !o.userData.arenaActorId);
  const ambientSky = createAmbientSky(world.scene, { seed: Math.floor(Math.random() * 2 ** 32), risk: options.arena?.environment?.combatEvents?.risk ?? 'low', sea: COASTAL_SEA[region],
    reduced: () => getEnvironmentSettings().reducedEffects || !!motionPreference?.matches, audio: () => audio, muted: () => hud.muted,
    birdSurface(x, z) {
      birdRay.set(birdFrom.set(x, 512, z), birdDirection.set(0, -1, 0)); birdRay.near = 0; birdRay.far = 544;
      const hit = firstVisibleHit(birdRay, birdSurfaces(), true);
      if (!hit || isWaterObject(hit.object) || !hit.face) return null;
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      return normal.y > .85 ? hit.point.y : null;
    },
    birdClear(from, perch) {
      birdFrom.set(from.x, from.y, from.z); birdDirection.set(perch.x, perch.y, perch.z).sub(birdFrom);
      const distance = birdDirection.length();
      birdRay.set(birdFrom, birdDirection.normalize()); birdRay.near = .1; birdRay.far = Math.max(.1, distance - .3);
      return !firstVisibleHit(birdRay, birdSurfaces(), true);
    } });
  let ambientJet = Infinity, cueClock = 0;
  /** Events within this many metres are alarms (banner, tones); further away they are news in the comms log. */
  const COMBAT_NEAR = 130;
  const seenGrenadeCues = new Set<number>();
  const seenEvents = new Set<string>(), openedSupplies = new Set<string>();
  let eventClock = -1, shake = 0, lockBeep = 0, blackout = 0;
  const debugAvailable = !options.arena || options.arena.session.role === 'solo';
  let debug = debugAvailable ? readFpsDebug() : { ...DEFAULT_FPS_DEBUG };
  const keys = new Set<string>(); const hud: FpsHud = { ...initialFpsHud, view: viewFeed, weapon: equipment.carriedFamilies[0], carriedWeapons: physicalWeaponFamilies(equipment.carriedFamilies), debug, debugAvailable, quickItem: equipment.quickItem?.name || '', quickType: equipment.quickItem ? equipment.quickItem.supplyType === 'food' ? 'FOOD' : 'UTILITY' : '', quickCount: equipment.quickCount, health: 100 * debug.healthMultiplier, maxHealth: 100 * debug.healthMultiplier, armor: equipment.armor, expeditionZone: expedition?.zone ?? null,
    credits: fieldProfile.credits, tokens: fieldProfile.tokens };
  yield 'engine 15';
  hud.npcs = npcs.map(npc => ({ ...npc }));
  if (expedition && zoneWorld) hud.fieldLoot = expedition.loot.enterZone({ id: expedition.zone, spawn: zoneWorld.zone.spawn, bounds: zoneWorld.bounds, obstacles: vehicles.footObstacles(), canStand: (x, z, radius) => footMovement.canOccupy(x, world.bounds.groundHeight?.(x,z) ?? 0, z, radius, 1.8), elevatedAnchors: elevatedLootAnchors(getWalkSurfaces(world.scene), footMovement), anchors: zoneWorld.zone.encounterSpawns, sectors: zoneSectors(expedition.zone) });
  const matchDrops = !expedition && !onRange && !!options.arena;
  let markers = expedition ? createExpeditionMarkers(world.scene, expedition.zone, hud.fieldLoot, npcs) : null;
  yield 'engine 16';
  let pickupSeen = 0, armorPickupSeen = 0;
  const renderedDrops = new Set<string>();
  const lootGround = expedition ? createLootGround(world.scene) : undefined;
  let checkpointPending = expedition?.checkpoint ?? rangeTravel?.checkpoint;
  let resumeCrossing = !!checkpoint?.continuation;
  // Behind the loading screen a draw would only force each shader to link on the main thread,
  // freezing the page and the bar for seconds, when warmShaders can compile them in the background.
  let drawWorld = !options.loadScreen?.covering();
  let resumePilot = !!checkpoint?.pilot;
  const crossingKeys = new Set(checkpoint?.continuation?.keys ?? []);
  let crossingStick = checkpoint?.continuation?.stick ?? null;
  // Which bots were last seen alive, so a death is noticed once.
  const botsAlive = new Map<string, boolean>();
  let travelPending = false, lootNoticeTime = 0;
  const greetedNpcs = new Set<string>(), dialogueProgress = new Map<string, number>();
  /** The escalation step each side last reached across the district, so the radio speaks only when it changes. */
  const heatTiers: Record<SquadFaction, number> = { mercenaries: 0, 'armed-forces': 0 };
  let heatDistrict = '';
  const encik = createEncikRadio(Math.random, () => options.encik?.() ?? encikAddress(fieldProfile)), comms = createFpsComms(checkpoint?.comms);
  // TDM, FFA and Hardpoint: Encik also calls the score race, the objective and killstreaks.
  const botRecorder = createBotRecorder(options.arena?.session.id ?? '');
  const ratingRecorder = createRatingRecorder(options.arena?.session.id ?? '');
  const matchAnnouncer = createMatchAnnouncer(), matchCalls = createMatchCallQueue((event, now) => matchCall(event, now));
  hud.encikVoice = checkpoint?.encikVoice ?? true;
  let killChain: KillChain = { count: 0, lastAt: -Infinity }, calloutTime = 0;
  let roundId = randomRoundId(), hurtTime = 0;
  // Arcs around the crosshair towards whatever hit you; `hurtSerial` is the last arena hit seen.
  const hitDirections = createHitDirections(), hitOverlay = createHitDirectionOverlay(host);
  let hurtSerial = -1, joltSerial = -1;
  const viewer = () => ({ x: position.x, z: position.z, yaw });
  // Brass has to land on the deck the player is standing on, not on y = 0: a
  // plaza, a bridge or a rooftop all sit above it. One downward cast every
  // three-quarters of a second is far cheaper than one per case and follows the
  // player up and down stairs closely enough for something that lies there for
  // four seconds.
  const floorRay = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 8);
  let brassFloor = 0, floorCheck = 0;
  // What the brass lands on, read once per metre of floor between floor checks: a burst drops many cases in one place.
  const brassSurfaces = new Map<string, ReturnType<typeof surfaceUnder>>();
  function brassSurface(at: { x: number; y: number; z: number }) {
    const key = `${Math.round(at.x)},${Math.round(at.z)}`;
    let surface = brassSurfaces.get(key);
    if (!surface) { surface = surfaceUnder(at.x, at.y, at.z); brassSurfaces.set(key, surface); }
    return surface;
  }
  /** What a spark or a fragment at height `y` comes down on: terrain, decks, roofs and prop tops, and nothing over open water. */
  const particleFloor = (x: number, z: number, y: number) => footMovement.supportHeight(x, z, y, .01, .02);
  const healthMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  let disposed = false, loadout = createPooledLoadout(specs, equipment.carriedFamilies, rangeTravel?.checkpoint), position = { x: spawn.x, z: spawn.z };
  /** The condition a trainee crosses a border in, and the weapon in their hands. */
  function carryCondition(carried: FpsCheckpoint) {
    hud.health = Math.max(0, Math.min(hud.maxHealth, carried.health));
    hud.armor = Math.max(0, Math.min(equipment.armor, carried.armor));
    if (equipment.insert.secondWind && validSecondWind(carried.secondWind)) {
      hud.secondWind = { ...carried.secondWind };
      advanceSecondWind(hud, hud.maxHealth, 0);
    }
    if (equipment.carriedFamilies.includes(carried.weapon)) hud.weapon = carried.weapon;
  }
  if (rangeTravel?.checkpoint) carryCondition(rangeTravel.checkpoint);
  let yaw: number = spawn.yaw, pitch: number = spawn.pitch, vertical = spawn.y ?? 0, velocityY = 0;
  const ammoPlacements = createAmmoPlacementQueue();
  let ammoPlacement: AmmoPlacement | undefined, ammoPlacementSource: AmmoPlacementSource = 'pickup';
  let reserveTransferHeld = false, reserveTransferProgress = 0, reserveTransferWeapon = -1;
  let maid: ReturnType<typeof createMaidFollower> | undefined, maidModel: ReturnType<typeof createMaidModel> | undefined;
  let carrierInventory: MagazineInventory | undefined, maidArrivalSeconds = checkpoint?.maidTravelSeconds ?? 0;
  const carrierStaticObstacles = new Set(world.obstacles);
  let carrierObstacles: import('./region-collision').Obstacle[] = [];
  const carrierStock = () => loadout[hud.weapon]?.magazineInventory?.carrier;
  const playerFeet = () => ({ x: position.x, y: vertical, z: position.z });
  const cancelCarrierTransfer = () => { reserveTransferHeld = false; reserveTransferProgress = 0; reserveTransferWeapon = -1; };
  function carrierAccessible() {
    const stock = carrierStock();
    return !!stock && (stock.kind === 'pack' || !!maid?.reachable(playerFeet(), carrierObstacles));
  }
  function carrierEligible() {
    return hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false && !vehicles.active && !swimming() && grounded() &&
      !supplyUse && !grenadeHeld && !grenadeAfter && !hud.mapExpanded && !hud.proxyMenu && !merlionOperating() &&
      !loadout[hud.weapon].reloadRemaining && !weaponSwitch && !pilotEnabled && !wheel && !recoveryPicker && !grenadePicker && !trigger && pullBuffer <= 0 && !keys.has('shift') && !stickRunning &&
      !arenaConditionModifiers(conditions).frozen && carrierAccessible();
  }
  function carrierCanTransfer() { return carrierEligible() && transferCandidate(loadout[hud.weapon]) >= 0; }
  function carrierHud(): FpsHud['reserveCarrier'] {
    const stock = carrierStock(); if (!stock) return;
    const compatible = stock.magazines.filter(mag => mag.group === loadout[hud.weapon].magazineGroup).length;
    const nearby = carrierAccessible(), room = transferCandidate(loadout[hud.weapon]) >= 0;
    return { kind: stock.kind, name: CARRIER_NAME[stock.kind], used: carrierUsed(stock), capacity: CARRIER_CAPACITY[stock.kind],
      magazines: stock.magazines.length, compatible, distance: maid?.distance ?? 0, arriving: maid?.arriving ?? false,
      canTransfer: carrierCanTransfer(), progress: reserveTransferProgress,
      status: !nearby ? maid?.arriving ? 'Catching up from previous district' : 'Walking to you' : !compatible ? 'No compatible stock' : !room ? 'Rig full' : 'Hold E · 1 container / sec' };
  }
  function stepCarrier(dt: number) {
    const inventory = loadout[hud.weapon]?.magazineInventory;
    if (carrierInventory !== inventory) {
      maidModel?.dispose(); maidModel = undefined; maid = undefined; cancelCarrierTransfer(); carrierInventory = inventory;
      if (inventory?.carrier?.kind === 'maid') {
        const behind = { x: position.x + Math.sin(yaw) * 2, y: vertical, z: position.z + Math.cos(yaw) * 2 };
        const entry = footMovement.canOccupy(behind.x, behind.y, behind.z, .4, 1.8, vehicles.footObstacles()) && Math.abs((footMovement.supportHeight(behind.x, behind.z, behind.y + .1) ?? -100) - vertical) < .2 ? behind : playerFeet();
        maid = createMaidFollower({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene),
          traversalObstacles: getTraversalObstacles(world.scene) }, entry, maidArrivalSeconds,
          options.arena?.environment?.navigationAnchors ?? zoneWorld.environment.navigationAnchors, options.arena?.environment?.bakedNavigation);
        maidModel = createMaidModel(); world.scene.add(maidModel.root);
      }
      maidArrivalSeconds = 0;
    }
    if (maid && maidModel) {
      carrierObstacles = vehicles.footObstacles().filter(o => !carrierStaticObstacles.has(o));
      maid.update(dt, playerFeet(), carrierObstacles);
      maidModel.root.visible = !maid.arriving;
      maidModel.root.position.set(maid.position.x, maid.position.y, maid.position.z);
      maidModel.root.rotation.y = maid.facing;
      maidModel.update(Math.min(.1, dt), { velocity: { x: 0, z: -maid.walking }, sprint: 0, gesture: reserveTransferHeld ? 'offer' : 'clasp' });
    }
    if (reserveTransferHeld && (!carrierEligible() || reserveTransferWeapon !== hud.weapon)) cancelCarrierTransfer();
    ammoPlacements.observe(inventory, ammoPlacementSource); ammoPlacementSource = 'pickup';
    const candidateIndex = transferCandidate(loadout[hud.weapon]);
    const candidate = carrierStock()?.magazines[candidateIndex];
    const destination = candidate ? availableMagazineSlots(loadout[hud.weapon], candidate)[0] : undefined;
    const result = stepCarrierTransfer(reserveTransferProgress, dt, reserveTransferHeld, carrierEligible(), loadout[hud.weapon]);
    reserveTransferProgress = result.progress;
    if (result.completed) ammoPlacements.observe(inventory, carrierStock()?.kind, destination);
    const interrupt = hud.phase !== 'playing' || hud.health <= 0 || hud.arenaSelf?.alive === false || !!vehicles.active || swimming() ||
      !!loadout[hud.weapon].reloadRemaining || !!weaponSwitch || trigger || pullBuffer > 0 || ads || touchAim || keys.has('shift') || stickRunning ||
      !!grenadeHeld || !!grenadeAfter || hud.mapExpanded || hud.proxyMenu || !!wheel || !!recoveryPicker || !!grenadePicker || pilotEnabled;
    if (pickupHands.id && (interrupt || reserveTransferHeld || supplyUse || mantle.active || slide.active || diving(dive) ||
        inspectElapsed !== null || motionPreference?.matches || burstLeft > 0 || galloping())) pickupHands.cancel();
    if (interrupt || reserveTransferHeld) ammoPlacements.clear();
    else if (!supplyUse && !pickupHands.id) ammoPlacements.step(dt, true);
    ammoPlacement = reserveTransferProgress > 0 && candidate && destination !== undefined
      ? { slot: destination, magazine: candidate, source: carrierStock()!.kind, progress: reserveTransferProgress }
      : !interrupt && !supplyUse && !pickupHands.id ? ammoPlacements.current : undefined;
    if (result.completed) handsSound('world-aim', .1, 1);
    if (debugDatasets) canvas.dataset.reserveCarrier = JSON.stringify({ ...carrierHud(), position: maid?.position, walking: maid?.walking,
      stock: carrierStock()?.magazines, held: reserveTransferHeld });
  }
  let triggerSpent = false, dryFireSpent = false, burstLeft = 0;
  let lastLookYaw = yaw, lastLookPitch = pitch, lookLagX = 0, lookLagY = 0;
  // What throws a scoped gun off the eye besides turning: strafes, jumps, landings and shots (see scope-shadow).
  const scopeSway = createScopeShadow();
  let scopeJolt = 0, scopeRelief = 0, lastEyeY: number | undefined;
  const aimedTurnLag = createAimedTurnLag(), turnLagPivot = new THREE.Vector3(), turnLagTurn = new THREE.Quaternion(), turnLagAngles = new THREE.Euler();
  let trigger = false, pullBuffer = 0, ads = false, touchAim = false, actualAim = false, hitTime = 0;
  // Aim beats sprint. On the ground it breaks the run as the trigger does; in the air the jump keeps its speed.
  let airAim = false, sightsReady = true, sprintKeyWas = false, sprintStands = false;
  const bodyMotion = createMovementMotion();
  let bailoutAge: number | undefined;
  // Two-stage recoil: see fps-recoil. The view still couples through the same
  // scale the old scalar did, so a burst costs the aim it always did.
  const kick = createRecoil();
  const firearmShake = createFirearmCameraShake();
  // Being shot throws the view and a little of the aim: see fps-flinch.
  const flinch = createFlinch();
  function showHitDirection(from: { x: number; z: number }, strength: number, kind: 'shot' | 'blast' = 'shot') {
    const view = viewer();
    const arc = hitDirections.add(view, from, strength, kind);
    if (arc && kind === 'shot' && pilotEnabled && strategyMode === 'streamer' && hud.phase === 'playing' && hud.health > 0) {
      pilot.noticeShot?.(view.yaw - hitBearing(view, arc), performance.now() / 1000);
    }
  }
  function flinchFrom(lost: number, from?: { x: number; z: number }, blast = false) {
    if (vehicles.active || hud.health <= 0 || hud.phase !== 'playing') return;
    flinch.hit(flinchStrength(lost, hud.maxHealth, blast), from ? hitBearing(viewer(), from) : undefined);
  }
  const shoulderMotion = createWeaponShoulderMotion();
  function resetWeaponRecoil() { resetRecoil(kick); firearmShake.reset(); shoulderMotion.reset(); }
  // The shooter's own ground speed, so walking fire throws brass along with them.
  const carry = new THREE.Vector3();
  // Rounds still in the air. Instant weapons never enter this list, so a hitscan
  // loadout costs exactly the single raycast it always did.
  const rounds: (InFlightRound & { hitTargets?: Set<number> })[] = []; let roundSerial = 0;
  // Field access is kept separately from issued and rented equipment.
  let looted = heldSupplies(expedition?.checkpoint?.fieldSupplies ?? {});
  const withLooted = (held: Readonly<Record<string, number>>) => {
    const belt = { ...held };
    for (const id of Object.keys(looted)) belt[id] = 1;
    // Nothing to throw on the ladder, where a kill has to be made with the gun in hand.
    if (ladder) for (const id of Object.keys(belt)) if (itemById(id)?.grenade) delete belt[id];
    return belt;
  };
  let supplies = rangeTravel?.checkpoint?.rangeSupplies ? { ...equipment.supplies, ...heldSupplies(rangeTravel.checkpoint.rangeSupplies) } : withLooted(equipment.supplies);
  // Each utility recharges on its own: the time every charge of it is back.
  let readyAt: UtilityTimers = validUtilityTimers(checkpoint?.utilityCooldowns, 0);
  // A field recharge takes effect before the next worker snapshot reaches the HUD.
  let clearedHostTimers: UtilityTimers = {};
  const pendingUtility = new Set<string>();
  function fullAt(id: string) {
    const hostTime = hud.arenaSelf?.utilityReadyAt?.[id] ?? 0;
    const acceptedHostTime = hostTime > (clearedHostTimers[id] ?? 0) ? hostTime : 0;
    return Math.max(readyAt[id] ?? 0, acceptedHostTime);
  }
  const charges = (id: string) => utilityCharges(id, fullAt(id), hud.elapsed);
  /** The charge state the belt and the wheels draw beside an item. */
  function charged<T extends UtilityOption | null>(option: T): T {
    if (!option) return option;
    const next = utilityNextIn(option.id, fullAt(option.id), hud.elapsed);
    option.charges = charges(option.id); option.capacity = utilityCapacity(option.id);
    option.remaining = Math.ceil(next); option.rechargeProgress = next ? Math.max(0, 1 - next / utilityRecharge(option.id)) : 1;
    return option;
  }
  let beltSelected: UtilityKind = utilityKind(equipment.quickItem)
    ?? UTILITY_SLOTS.find(slot => pickUtility(slot.kind, supplies))?.kind ?? 'bandage';
  // The wheels remember their selections independently.
  let recoveryChoice = initialUtilityChoice('recovery', supplies, equipment.utilityChoices?.recovery ?? equipment.quickItem?.id);
  // Offline, the meals run here. In any arena (every expedition is a solo one)
  // the host runs them, and `foodEffects` is a copy of what it last published:
  // the gun, damage and healing are the host's, and the copy drives only what
  // the host never sees, the stride, the load and the sights.
  let grenadeChoice = initialUtilityChoice('combat', supplies, equipment.utilityChoices?.combat ?? equipment.quickItem?.id);
  let grenadeHeld: { id: string; ready: number; cooked: number; pinned: boolean; swingAt: number | null; under: boolean | null; /** Goes as soon as it is up, with nothing held. */ quick: boolean } | null = null;
  // The hands after a grenade has gone or been put away, while the weapon comes back up. View only, apart from holding fire until it is up.
  let grenadeAfter: { id: string; elapsed: number; thrown: boolean; under: number } | null = null;
  const knife = createKnifeHold();
  /** The gesture under way here, and whether it is still wanted. `sat` is where the player sat down. */
  /** A heavy item from the other side's stores, in both arms; and how long the host has been asked to have it put down. */
  const carried = createCarryHold(); let lettingGo = 0;
  const gesture = createGestureHold(); let gestureGoing = false, sat: { x: number; z: number } | null = null;
  /** Whether it stays out, when the key that may keep it out went down, and in seconds until: the blade landing, the next jab, the gun. */
  let knifeOut = false, knifeKeyAt: number | null = null, knifeLands: number | null = null, knifeWait = 0, knifeGun = 0;
  let grenadeInHands: string | null = null, grenadeUnder = 0, tuckedHandling: ReturnType<typeof createWeaponHandling> | null = null, handsView = { pitch: 0, roll: 0 };
  let conditions: ActiveGrenadeConditions = {};
  let grenadeKeyAt: number | null = null, grenadePicker: { x: number; y: number; slot: number | null; options: UtilityOption[] } | null = null;
  let grenadeFireHeld = false;
  let grenadeLastAt = -Infinity;
  let foodEffects: ActiveFoodEffects = {}, ahMaSavesSeen = 0;
  const gunRates = () => ({ reload: reloadRate(foodEffects) * arenaConditionModifiers(conditions).reload, cycle: cycleRate(foodEffects) });
  /** F taps use recovery; a hold opens the recovery wheel instead. */
  let recoveryKeyAt: number | null = null, recoveryPicker: { x: number; y: number; slot: number | null; options: UtilityOption[] } | null = null;
  /** The belt as the HUD shows it, and the selected slot as the older quick-item fields. */
  function syncBelt() {
    if (!recoveryChoice || !supplies[recoveryChoice]) recoveryChoice = initialUtilityChoice('recovery', supplies, 'kit-bandage');
    if (!grenadeChoice || !supplies[grenadeChoice]) grenadeChoice = initialUtilityChoice('combat', supplies, 'grenade-smoke');
    hud.belt = utilityBelt(supplies, { health: hud.health, maxHealth: hud.maxHealth }, recoveryChoice, grenadeChoice); hud.beltSelected = beltSelected;
    hud.grenadeChoice = grenadeChoice; hud.grenadePicker = grenadePicker ? { options: grenadePicker.options.map(charged), slot: grenadePicker.slot } : null;
    if (recoveryPicker && hud.recoveryPicker) recoveryPicker.options.forEach(charged);
    hud.conditions = grenadeConditionViews(conditions); hud.grenadeHeld = grenadeHeld ? { ...grenadeHeld, name: itemById(grenadeHeld.id)!.name, fuse: itemById(grenadeHeld.id)!.grenade!.fuse, under: ads || touchAim } : null;
    hud.recoveryItem = charged(utilityOption(recoveryChoice, supplies)); hud.combatItem = charged(utilityOption(grenadeChoice, supplies));
    hud.recoveryChoice = recoveryChoice; hud.foodEffects = foodEffectViews(foodEffects);
    const slot = hud.belt.find(entry => entry.kind === beltSelected)!;
    hud.quickItem = slot.next?.name ?? ''; hud.quickCount = slot.count;
    hud.quickType = !slot.next ? '' : slot.kind === 'food' ? 'FOOD' : 'UTILITY';
  }
  syncBelt();
  /** Other people's rounds are drawn only when they start this close. */
  const REMOTE_TRACER_RANGE = MAX_WEAPON_RANGE;
  const roundRay = new THREE.Raycaster(), roundOrigin = new THREE.Vector3(), roundDirection = new THREE.Vector3();
  let streamerWallhacks = false;
  const coveredDistances = new Map<string, number>();
  let strategyMode: FpsHud['pilotStrategy'] = expedition?.checkpoint?.pilotStrategy ?? 'local';
  let strategicPlanner = strategyMode === 'llm' ? createStrategyPlanner(llmPilotStrategy()) : null;
  let pilot = options.playerPilot ?? createPlayerPilot(strategicPlanner ?? undefined);
  hud.pilotStrategy = strategyMode;
  let pilotEnabled = false, nextPilotAt = 0, pilotDestination: WorldZoneId | undefined;
  let pilotObserver: ((action:import('./fps-pilot').PilotAction, observation:PilotObservation)=>void) | undefined;
  let lastPilotObservation: PilotObservation | null = null;
  let pilotGunfireUntil = 0;
  let capturePending = false, capturePromisePending = false;
  let inputMode: FpsInputMode = checkpoint?.continuation?.inputMode ?? 'mouse';
  let lastPointerType: string = inputMode;
  let lastTime = performance.now(), frame = 0, lastReport = 0, wasLocked = false;
  let drag: { id: number; x: number; y: number } | null = null;
  // The on-screen movement stick. It sits beside the keyboard rather than
  // replacing it, so a tablet with a keyboard attached can use whichever is to
  // hand; looking is a drag on the scene, which `pointermove` below handles.
  let moveStick: StickVector | null = null;
  // Reused so translating a stick into vehicle keys allocates nothing per frame.
  const mountedKeys = new Set<string>();
  let motor: OscillatorNode | null = null, motorGain: GainNode | null = null;
  const soundPoint = new THREE.Vector3(), stepRay = new THREE.Raycaster(), occlusionRay = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
  let lastHitConfirm = -Infinity, lastHurtSound = -Infinity, nextHeartbeat = 0, nextBreath = 0, wasSwimming = false, loudUntil = 0;
  const actorSteps = createActorFootsteps(), grenadeMotion = new Map<number, { y: number; speed: number; rested: boolean }>(), heardClouds = new Set<number>();
  let enemyStepsHeard = 0;
  // What the world loops and one-off world sounds compare against between frames.
  let lastVehicle: VehicleKind | null = null, lastSeat: number | null = null, lastVehicleSpeed = 0, lastCrash = -Infinity, nextStrokeBeat = 0, wasAiming = false, lastStance = 'stand', wasOnGround = true;
  /** The last knock heard of the car being ridden in; -1 when in none. */
  let lastKnock = -1;
  // The view a frame ago and the vehicle it belonged to (undefined while no steady view exists), for the boarding glide.
  const boardingGlide = createBoardingGlide(), lastView = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
  let glideVehicle: VehicleKind | null | undefined, boarding: { cues: BoardingCue[]; elapsed: number } | null = null;
  let pendingBrass = 0, lastBrass = -Infinity, wasParachuting = false, wasInMovingLift = false, wasStarted = false, stormClock = -1, thunderAt = 0, thunderFrom = 0;
  let transportNear: WorldSoundState['transport'] = null;
  const siteOwners = new Map<string, string | null | undefined>();
  let audio: AudioContext | null = null, soundBuffer: AudioBuffer | null = null;
  /** Made while loading and held suspended; `initAudio` takes it over on the gesture that enters play. */
  let preparedAudio: AudioContext | null = null;
  const ray = new THREE.Raycaster(); ray.far = 250;
  const center = new THREE.Vector2(), hudSize = new THREE.Vector2(), muzzlePoint = new THREE.Vector3();
  let prone = false;
  /** Metres of flood water round the player's legs (Levolution); it decides what the body can do, as well as how fast. */
  let wadeDepth = 0;
  // The combat slide (see fps-slide): `slideWeight` eases the view and the gun in and out of it.
  const slide = createSlide();
  let slideWeight = 0;
  // Climbing (see fps-mantle): the hands are busy, so the gun drops out of the way and cannot fire.
  const mantle = createMantle();
  let mantleWeight = 0, mantleStow = 0, lastGroundY = 0;
  /** A sprint thrown flat (see fps-dive): airborne and prone with no steering, then on the belly until it stops. */
  const dive = createDive();
  /** Eases the view into the flight and out of it. */
  let diveFlight = 0;
  let mapReturnStance: { prone: boolean; crouch: boolean } | null = null;
  /** How long play carries on without the mouse while it is being taken back after the map. */
  let mapCaptureUntil = 0;
  /** The console is down over a round in play: controls let go and the mouse free, with no pause. */
  let consoleHeld = false;
  const keyboardCrouch = createKeyboardCrouch();
  const crouchRequested = () => keyboardCrouch.active || keys.has('c');
  const restoreMapStance = (stance: { prone: boolean; crouch: boolean }) => {
    prone = stance.prone;
    if (stance.crouch && !keyboardCrouch.active) keyboardCrouch.toggle();
  };
  const turningRotors: RotorSource[] = [], movingBodies: SlipstreamSource[] = [];
  const grassBodies: FoliageBody[] = [], grassBodyPool: FoliageBody[] = [];
  const grassBody = (slot: number, x: number, y: number, z: number, radius: number) => Object.assign(grassBodyPool[slot] ??= { x: 0, y: 0, z: 0, radius: 0 }, { x, y, z, radius });
  /** Where a body's feet are with its eyes at a height, never under the ground it is on: the street, or a cellar's floor. */
  const feetAt = (at: { x: number; y: number; z: number }, eye: number) => Math.max(groundUnder(world.bounds, at.x, at.z, at.y - eye), at.y - eye);
  /** Down in a cellar, as an underground station is: out of the weather, and away from everything on the street. */
  const underground = () => vertical < -1.5 && cellarFloor(world.bounds, position.x, position.z, vertical) !== null;
  /** Down on the ground, which a hillside road out of a district may lift a few metres. Not under it. */
  const onTheGround = () => vertical - Math.max(0, world.bounds.groundHeight?.(position.x, position.z) ?? 0) <= .35 && !underground();
  const atStreetLevel = () => vertical <= .35 && !underground();
  const swimming = () => !vehicles.active && atStreetLevel() && playerMovement.isWater(position.x,position.z);
  let liftGeometryAt=-Infinity,liftGeometry:ReturnType<typeof liftBodies>=[];
  const liftCollision = () => {if(liftGeometryAt!==hud.elapsed){liftGeometryAt=hud.elapsed;liftGeometry=liftBodies(getBuildingLifts(world.scene),hud.elapsed);}return liftGeometry;};
  const grounded = () => !swimming() && velocityY <= 0 && Math.abs(vertical - (footMovement.supportHeight(position.x, position.z, vertical + .02, .38, .6,liftCollision()) ?? -100)) < .025;
  /** Where the feet would stand, felt by the slide and the dive. */
  const footSupport = (x: number, z: number, maxY: number) => footMovement.supportHeight(x, z, maxY, .38, .6, liftCollision());
  /** Rise over run of the ground underfoot along a direction of travel. */
  const gradeAlong = (dirX: number, dirZ: number) => { const length = Math.hypot(dirX, dirZ); return length > 1e-6 ? groundGrade(footSupport, position.x, vertical, position.z, dirX / length, dirZ / length) : 0; };
  let horse: HorseLocation | undefined = checkpoint?.horse && { ...checkpoint.horse };
  let horseModel: ReturnType<typeof buildWhiteHorse> | undefined;
  let gait: ReturnType<typeof horseGait>['name'] = 'Walk';
  let horseArrival = !!horse?.mounted;
  const mountedHorse = () => equipment.mobilityAid === WHITE_HORSE && horse?.mounted === true && horse.zone === region;
  const galloping = () => mountedHorse() && gait === 'Gallop';
  function safeSpot(x: number, y: number, z: number, radius: number, height: number) {
    if (x < world.bounds.minX + radius || x > world.bounds.maxX - radius || z < world.bounds.minZ + radius || z > world.bounds.maxZ - radius || playerMovement.isWater(x, z)) return;
    const obstacles = [...vehicles.footObstacles().slice(world.obstacles.length), ...liftCollision()];
    const floor = footMovement.supportHeight(x, z, y + .4, radius, height, obstacles);
    if (floor != null && footMovement.canOccupy(x, floor, z, radius, height, obstacles)) return floor;
  }
  function accessibleBeside(x: number, y: number, z: number, destX: number, destZ: number) {
    const steps = Math.ceil(Math.hypot(destX - x, destZ - z) / .32);
    for (let step = 1; step <= steps; step++) {
      const floor = safeSpot(x + (destX - x) * step / steps, y, z + (destZ - z) * step / steps, .38, 1.8);
      if (floor === undefined || Math.abs(floor - y) > .45) return false;
    }
    return true;
  }
  function clearHorse() {
    horse = undefined; horseArrival = false; gait = 'Walk';
    if (horseModel) {
      horseModel.root.removeFromParent(); disposeAssets([horseModel.root]); horseModel = undefined;
    }
    if (debugDatasets) delete canvas.dataset.horse;
  }
  function parkHorse() {
    if (horse) horse.mounted = false;
    gait = 'Walk';
  }
  function horsePrompt() {
    if (mountedHorse()) return 'E · Dismount White Horse';
    if (!vehicles.active && horse?.zone === region && equipment.mobilityAid === WHITE_HORSE &&
        Math.hypot(position.x - horse.x, position.z - horse.z) <= 2.65 && Math.abs(vertical - horse.y) < .65) return 'E · Ride White Horse';
    return '';
  }
  function updateHorse(dt: number) {
    if (equipment.mobilityAid !== WHITE_HORSE) {
      if (horse || horseModel) clearHorse();
      return;
    }
    if ((hud.health <= 0 || hud.arenaSelf?.alive === false || vehicles.active) && mountedHorse()) parkHorse();
    if (hud.arenaSelf?.alive && (!horse || horseArrival) && hud.phase === 'playing' && !vehicles.active && grounded()) {
      const ride = horseArrival && safeSpot(position.x, vertical, position.z, HORSE_RADIUS, HORSE_HEIGHT) !== undefined;
      const point = ride ? { ...position, y: vertical } : besideHorse(position.x, vertical, position.z, yaw, (x, y, z) => {
        const floor = safeSpot(x, y, z, HORSE_RADIUS, HORSE_HEIGHT);
        return floor !== undefined && accessibleBeside(position.x, vertical, position.z, x, z) ? floor : undefined;
      });
      if (point) { horse = { ...point, zone: region, yaw, mounted: ride }; horseArrival = false; }
    }
    if (!horse || horse.zone !== region || horseArrival) return;
    if (!horseModel) { horseModel = buildWhiteHorse(); world.scene.add(horseModel.root); }
    if (mountedHorse()) Object.assign(horse, { x: position.x, z: position.z, y: vertical, yaw });
    horseModel.root.position.set(horse.x, horse.y, horse.z); horseModel.root.rotation.y = horse.yaw;
    horseModel.update(mountedHorse() ? carry.length() : 0, dt);
    if (debugDatasets) canvas.dataset.horse = JSON.stringify({ ...horse, gait });
  }
  function interactHorse() {
    if (!horsePrompt() || !horse || hud.phase !== 'playing' || hud.arenaSelf?.alive === false) return false;
    if (mountedHorse()) {
      const from = horse;
      const at = besideHorse(from.x, from.y, from.z, from.yaw, (x, y, z) =>
        accessibleBeside(from.x, from.y, from.z, x, z) ? safeSpot(x, y, z, .38, 1.8) : undefined);
      if (!at) { hud.message = 'Find room beside the saddle to dismount.'; publish(); return true; }
      parkHorse(); position = { x: at.x, z: at.z }; vertical = at.y;
    } else {
      if (!grounded() || grenadeHeld || slide.active || mantle.active || !footMovement.canOccupy(horse.x, horse.y, horse.z, HORSE_RADIUS, HORSE_HEIGHT, liftCollision())) return false;
      if (!accessibleBeside(position.x, vertical, position.z, horse.x, horse.z)) { hud.message = 'Approach the saddle from a clear side.'; publish(); return true; }
      position = { x: horse.x, z: horse.z }; vertical = horse.y; horse.mounted = true; yaw = horse.yaw;
    }
    clearInput(); prone = false; keyboardCrouch.clear(); velocityY = 0; carry.set(0,0,0);
    resetMovementMotion(bodyMotion, eyeHeight()); canvas.focus({ preventScroll: true }); publish(); return true;
  }
  let hardSurface = true, groundCheckAt = -Infinity;
  function onHardGround() {
    if (hud.elapsed < groundCheckAt || hud.elapsed - groundCheckAt >= .12) {
      hardSurface = ['concrete', 'metal', 'wood', 'glass'].includes(surfaceUnder(position.x, vertical, position.z));
      groundCheckAt = hud.elapsed;
    }
    return hardSurface;
  }
  const eyeHeight = () => {
    if (mountedHorse()) return RIDER_EYE;
    if(swimming()) return SWIMMING.eyeHeight;
    // Nobody lies down in water over the knee, or crouches in water to the waist.
    const requested = wadeDepth >= WADE.noCrouch ? 1.75 : prone ? (wadeDepth >= WADE.noSprint ? 1.15 : PRONE_EYE_HEIGHT) : slide.active ? SLIDE_EYE_HEIGHT : crouchRequested() ? 1.15 : 1.75;
    for (const height of [requested, 1.15, PRONE_EYE_HEIGHT]) {
      if (height <= requested && footMovement.canOccupy(position.x, vertical, position.z, .38, height + .05,liftCollision())) return height;
    }
    return PRONE_EYE_HEIGHT;
  };
  const stance = () => swimming() ? 'stand' as const : eyeHeight() < .8 ? 'prone' as const : eyeHeight() < 1.4 ? 'crouch' as const : 'stand' as const;
  const braced = () => !vehicles.active && weaponBraced(specs[hud.weapon], prone, grounded());
  const movement = () => equipmentMovement(equipment, hud.weapon, loadout, supplies, loadRelief(foodEffects));
  function liftNotice() {
    if(vehicles.active||hud.phase!=='playing')return '';
    const lift=getBuildingLifts(world.scene).find(l=>Math.hypot(position.x-l.x,position.z-l.z)<8 && (Math.min(Math.abs(vertical-l.bottom),Math.abs(vertical-l.top))<2 || hud.arenaSelf?.lift===l.id));
    if(!lift)return '';
    const sample=liftSample(lift,hud.elapsed);
    return hud.arenaSelf?.lift===lift.id&&sample.moving?`SkyPark express · ${sample.up?'Ascending':'Descending'} · ${Math.ceil(sample.remaining)}s`:sample.open&&Math.abs(vertical-sample.y)<.5?`Lift open · step inside · departs in ${Math.ceil(sample.remaining)}s`:'SkyPark express · wait behind the doors';
  }
  const publish = () => {
    if (!engaged) return;
    if (disposed) return;
    usage?.sample(hud.phase === 'playing', FPS_WEAPONS[hud.weapon]?.id ?? '');
    const merlion = hud.arena?.merlion, player = hud.arenaSelf;
    hud.merlion = merlion && player?.alive ? {
      state: { ...merlion }, operating: merlion.operator === player.id,
      consoleNear: nearMerlion(player, 'console'), cacheNear: nearMerlion(player, 'cache'),
      blocked: merlionBlocked(player),
      guide: player.y < 4 && Math.hypot(player.x, player.z - MERLION.z) <= 8,
      waterStrength: conditions['water-eyes']?.strength ?? 0,
    } : undefined;
    if (hud.phase !== 'playing' || !hud.arenaConnected || hud.mapExpanded || hud.calloutWheel || recoveryPicker || grenadePicker) hud.scoreboardHeld = false;
    hud.maxArmor = equipment.armor;
    const state = loadout[hud.weapon];
    const burden = movement();
    const mapContactRange = minimapContactRange(atmosphere.light.lighting.shift, atmosphere.conditions.weather);
    syncBelt();
    const introFrame = deploymentIntro.frame(eyeHeight() + vertical, pitch, deploymentRoof);
    hud.deploymentIntro = hud.phase === 'deploying' ? { stage: introFrame.stage, fade: introFrame.fade, respawn: respawnDescent } : null;
    hud.deploymentBriefing = briefing.info;
    hud.overviewZoom = overviewZoom;
    hud.respawn = arenaRuntime?.getRespawn() ?? null;
    hud.deathRecap = deathScene ? { ...deathScene.recap, windowLeft: expedition ? Math.max(0, DEATH_WINDOW_SECONDS - deathScene.age) : null } : null;
    if (hud.respawn) hud.respawn = { ...hud.respawn, markers: respawnOverviewActive() ? deploymentMarkers(respawnPoints(), camera) : [], zoom: overviewZoom };
    hud.objectiveMarkers = expedition && hud.objectiveHints && hud.phase === 'playing' && hud.arenaSelf?.alive !== false ? captureObjectives(hud.arena?.facilities?.sites ?? [], position).map(site => objectiveHint(site, camera, position)) : [];
    hud.stockSigns = stockTake && hud.arena?.stockTake && hud.arenaSelf?.alive && hud.phase === 'playing' ? stockSigns(hud.arena.stockTake, stockRooms(stockTake.area)!, hud.arenaSelf, id => hud.arena?.actors.find(a => a.id === id)?.name)
      .map(sign => ({ ...objectiveHint(sign, camera, position, STOCK_SIGN_ABOVE), note: sign.note, tone: sign.tone })) : [];
    const initialPoints = initialOverviewActive() ? arenaRuntime?.getDeployments() ?? deploymentPoints.map(p => ({ ...p, available: false })) : hud.deployment?.points ?? [];
    hud.deployment = deploymentPoints.length ? { points: initialPoints, choice: deploymentChoice, resolved: resolvedDeployment, canChoose: hud.phase === 'ready' && !deploymentResolved && !hud.arenaStarted, markers: initialOverviewActive() ? deploymentMarkers(initialPoints, camera) : [], zoom: overviewZoom } : null;
    const nearby = !vehicles.active && hud.arenaSelf?.alive ? hud.arena?.facilities?.sites.filter(s => Math.abs(s.y - vertical) < 2 && Math.hypot(s.x - position.x, s.z - position.z) <= 18).sort((a, b) => Math.hypot(a.x - position.x, a.z - position.z) - Math.hypot(b.x - position.x, b.z - position.z))[0] : null;
    hud.facility = nearby ?? null;
    let canWork = false;
    if (nearby && !nearby.action && facilityActionFor(nearby, PLAYER_FACTION)) {
      const dx = nearby.x - position.x, dz = nearby.z - position.z, dy = nearby.y + 1 - (vertical + eyeHeight()), length = Math.hypot(dx, dy, dz);
      canWork = Math.hypot(dx, dz) <= 4 && facilityCover.distance({ ...position, y: vertical + eyeHeight() }, { x: dx / length, y: dy / length, z: dz / length }, length) >= length - .1;
    }
    hud.facilityPrompt = canWork && nearby ? `E · ${facilityPrompt(nearby)}` : '';
    hud.rangeDrill = practiceRange && hud.arena?.range ? rangeDrillView(hud.arena.range, laneTargets.length, hud.elapsed) : null;
    // Refresh changing DPS at the HUD cadence, not once per render frame.
    if (onRange) targets.forEach(target => {
      if (target.root.visible) target.label?.update(target.meter, hud.elapsed, target.health === 0);
    });
    updateRackFocus();
    hud.rangeSupplyPrompt = !focusedRack && canResupply() ? 'E · Resupply ammo, grenades & utilities' : '';
    if (rangeTravel) {
      const gateway = !vehicles.active && hud.health > 0 && onTheGround() ? findWorldGateway(region, position) : null;
      hud.travelPrompt = gatewayPrompt(gateway);
    }
    if (practiceRange) {
      canvas.dataset.rangeDrill = drillMode; canvas.dataset.rangeActive = String(hud.rangeDrill?.active ?? 0);
      canvas.dataset.rangeSpawned = String(hud.rangeDrill?.spawned ?? 0);
      if (debugDatasets) canvas.dataset.rangeTargets = JSON.stringify(targets.map((t, i) => ({
        id: `target-${i}-${t.activation}`, x: t.root.position.x, y: t.hitZone.getWorldPosition(new THREE.Vector3()).y, z: t.root.position.z,
        headY: t.headZone.getWorldPosition(new THREE.Vector3()).y,
        alive: t.alive, visible: t.root.visible, tilt: t.hinge.rotation.x, health: t.health, armor: t.armor, tier: t.tier.label,
        damage: { ...t.meter, dps: rangeDamageDps(t.meter, hud.elapsed, t.health === 0) },
      })));
      if (debugDatasets) canvas.dataset.rangeStation = JSON.stringify(rangeStation ? { x: rangeStation.point.x, z: rangeStation.point.z, available: !!hud.rangeSupplyPrompt } : null);
    }
    const proxy = hud.arena?.proxies?.operation;
    hud.proxyReach = !!proxy && proxy.phase === 'contested' && proxy.cargo === 'sealed' && !proxy.decision && !vehicles.active && hud.arenaSelf?.alive === true && Math.hypot(proxy.at.x-position.x,proxy.at.z-position.z)<=4 && Math.abs(proxy.at.y-vertical)<2;
    if (hud.proxyMenu && (!hud.proxyReach || hud.phase !== 'playing')) { closeProxyMenu(false); return; }
    onHud({ ...hud, reserveCarrier: carrierHud(), swimming:swimming(),swimCanFire:!swimming()||swimmingCanFire(hud.weapon,carry.length()), ...(options.tutorial ? { tutorial: { feet: vertical, grounded: grounded(), stance: stance(), sprinting: wasSprinting } } : {}), crouchLatched: keys.has('c'), vision: visionHud(), ...railHud(), supplyUse: supplyUse ? { name: supplyUse.name, verb: supplyUse.profile.verb, progress: supplyProgress(supplyUse), style: supplyUse.profile.style, fromBelt: supplyUse.fromBelt } : reserveTransferProgress > 0 ? { name: CARRIER_NAME[carrierStock()!.kind], verb: 'TRANSFERRING AMMUNITION', progress: reserveTransferProgress, style: 'ammo', fromBelt: false } : ammoPlacement ? { name: `Rig pouch ${Math.floor(ammoPlacement.slot / 18) * 9 + ammoPlacement.slot % 9 + 1}`, verb: 'STOWING AMMUNITION', progress: ammoPlacement.progress, style: 'ammo', fromBelt: false } : null, prone, braced: braced(), carriedWeapons: physicalWeaponFamilies(equipment.carriedFamilies), carriedKg: burden.totalKg, movementScale: burden.movement, comms: comms.snapshot(), pilotEnabled, aimProgress, reloadEmpty: emptyReload[hud.weapon], reloadSaved: state.reloadSaved ?? 0, chambered: chamberRound(state, specs[hud.weapon]) > 0, magazineOut: state.magazineOut === true, roundReady: roundReady(state, specs[hud.weapon]), vehicleView: firstPersonVehicle() ? 'first-person' : 'third-person', vehiclePersonalWeapon: vehicles.canUseFirearm, ...vehicles.hud(position, Object.fromEntries((hud.arena?.actors ?? []).map(a => [a.id, a.name]))), ...(liftNotice()?{vehicleNotice:liftNotice()}:{}), ...(!vehicles.active && (vertical > .35 || expedition && (focusedLoot || hud.npcPrompt)) ? { interact: '' } : {}), ...(horsePrompt() ? { interact: horsePrompt() } : shutterPrompt() ? { interact: shutterPrompt() } : {}), ...(mountedHorse() ? { vehicleNotice: `White Horse · ${carry.length() < .2 ? 'Halted' : gait}` } : {}), magazine: state.magazine, reserve: state.reserve, spareMagazines: spareMagazines(state), magazineCapacity: magazineCapacity(state, specs[hud.weapon]), reloadCapacity: specs[hud.weapon].capacity, reloading: state.reloadRemaining / reloadDuration(specs[hud.weapon], state.reloadEmpty === true, state), aiming: actualAim, hit: hitTime > 0, locked: document.pointerLockElement === canvas, inputMode, x: position.x, z: position.z, yaw, pitch,
      mapContactRange, mapMarkers: [
        ...(hud.arena?.weaponDrops ?? []).filter(d => isCentralDrop(d.id)).map((d): MinimapMarker => ({
          id: d.id, x: d.x, z: d.z, kind: 'checkpoint', active: true, label: `${itemById(d.catalogId)!.tier} weapon crate`,
        })),
        ...(horse && horse.zone === region && !mountedHorse() && equipment.mobilityAid === WHITE_HORSE ? [{ id: 'white-horse', x: horse.x, z: horse.z, kind: 'checkpoint' as const, label: 'White Horse' }] : []),
        ...(maid && !maid.arriving ? [{ id: 'personal-maid', ...maid.position, kind: 'loot' as const, lootType: 'resupply' as const, label: 'Maid · reserve ammunition' }] : []),
        ...(hud.arena?.hardpoint ? (hardpoint?.sites ?? []).map((site,i):MinimapMarker=>({id:`control-${site.id}`,x:site.x,z:site.z,kind:'control',number:i+1,
          active:hud.arena!.hardpoint!.active===site.id,inactive:hud.arena!.hardpoint!.active!==site.id,
          label:`${i+1}. ${site.name} · ${hud.arena!.hardpoint!.active===site.id?(hud.arena!.hardpoint!.contested?'Contested':'Active'):hud.arena!.hardpoint!.next===site.id?'Next':'Inactive'}`})):[]),
        ...(stockTake && hud.arena?.stockTake ? [...(['alpha', 'bravo'] as const).map((team): MinimapMarker => ({ id: `stock-${team}`, ...stockRooms(stockTake.area)![team], kind: 'control', active: true, side: team === hud.arenaSelf?.team ? 'ally' : 'enemy', label: team === hud.arenaSelf?.team ? 'Our stores' : 'Their stores' })),
          ...hud.arena.stockTake.items.filter(i => i.at === 'down' || i.at === 'carried' && i.side === hud.arenaSelf?.team).map((i): MinimapMarker => ({ id: i.id, x: i.x, z: i.z, kind: 'checkpoint', active: true, side: i.side === hud.arenaSelf?.team ? 'enemy' : 'ally', label: i.side === hud.arenaSelf?.team ? 'Ours, on its way out' : 'Theirs, for the taking' }))] : []),
        ...(rangeTravel ? WORLD_GATEWAYS.filter(g => g.from === region).map(g => ({ id: g.id, ...g.position, kind: 'checkpoint' as const, label: g.name })) : []),
        ...(targets.length ? targetPositions : []).flatMap((point, index): MinimapMarker[] => targets[index]?.alive ? [{ ...point, id: `target-${index}-${targets[index].activation}`, kind: 'target', label: `Target ${index + 1}` }] : []),
        ...(rangeArmory ? [{ id: 'range-armory', x: rangeArmory.plot.x, z: rangeArmory.plot.z, kind: 'loot' as const, lootType: 'weapon' as const, label: 'Gallery wall · try issued, captured and bought weapons' }] : []),
        ...(rangeField?.pools ?? []).map((pool): MinimapMarker => ({ id: `motor-pool-${pool.id}`, x: pool.x, z: pool.z, kind: 'landmark', label: `${pool.name} · vehicle parking` })),
        ...(rangeStation ? [{ id: 'range-resupply', x: rangeStation.point.x, z: rangeStation.point.z, kind: 'loot' as const, lootType: 'resupply' as const, label: 'Range resupply · ammo, grenades & utilities' }] : []),
        ...(merlion?[{id:'merlion-islet',kind:'landmark' as const,label:'Merlion controls · south side',...MERLION.console},...MARINA_SWIM_EXITS.map((p,i)=>({id:`swim-exit-${i}`,kind:'checkpoint' as const,label:'Swim ladder',x:p.x,z:p.z}))]:[]),
        ...VEHICLE_KINDS.filter(kind => kind !== vehicles.active && !vehicles.states[kind].despawned && vehicles.states[kind].health > 0).map((kind): MinimapMarker => ({ id: kind, kind: isDragonBoat(kind) ? 'boat' : kind, label: vehicleName(kind), x: vehicles.states[kind].x, z: vehicles.states[kind].z })),
        ...(hud.arena?.events ?? []).filter(e => e.kind === 'paratroopers' && (hud.arena?.elapsed ?? 0) - e.start <= 28).map((e): MinimapMarker => ({
          id: `parachute-${e.id}`, x: e.target.x, z: e.target.z, kind: 'parachute', side: e.faction === PLAYER_FACTION ? 'ally' : 'enemy',
          label: `${e.faction === PLAYER_FACTION ? 'Friendly' : 'Hostile'} paratroopers · ${(hud.arena?.elapsed ?? 0) < e.start + 12 ? `Drop in ${Math.ceil(e.start + 12 - (hud.arena?.elapsed ?? 0))}s` : 'Landing zone'}`,
        })),
        ...(hud.arena?.transports ?? []).filter(t => t.mode === 'sea' && t.visible && t.state !== 'departed').map((t): MinimapMarker => {
          const event = hud.arena?.events?.find(e => e.id === t.event), friendly = event?.faction === PLAYER_FACTION;
          const coast = SENTOSA_LANDING_SITES.find(s => s.id === event?.landing)?.name ?? 'Coast';
          return { id: `boat-${t.event}`, x: t.x, z: t.z, kind: 'boat', side: friendly ? 'ally' : 'enemy', label: `${friendly ? 'Friendly' : 'Hostile'} landing craft · ${coast} · ${t.state === 'inbound' ? `ETA ${Math.max(0, Math.ceil((event?.start ?? 0) + NAVAL_LANDING.approach + NAVAL_LANDING.rampSeconds - (hud.arena?.elapsed ?? 0)))}s · ` : ''}${t.passengers} aboard` };
        }),
        ...(hud.arena?.facilities?.sites ?? []).map((s): MinimapMarker => ({ id: s.id, x: s.x, z: s.z, kind: 'facility', facilityType: s.kind, label: `${s.name} · ${facilityStatus(s)}`, side: s.owner === PLAYER_FACTION ? 'ally' : s.owner ? 'enemy' : 'neutral', inactive: s.health === 0, active: !!s.action })),
        ...(proxy && proxy.cargo==='sealed' && ['incoming','contested'].includes(proxy.phase) ? [{ id:proxy.id, x:proxy.at.x,z:proxy.at.z,kind:'checkpoint' as const,label:'Tracked prototype cargo',side:'neutral' as const }] : []),
        ...(proxy?.phase==='incoming' ? PROXY_IDS.map((faction): MinimapMarker=>({id:`${proxy.id}-${faction}-landing`,x:proxy.entries[faction].x,z:proxy.entries[faction].z,kind:'parachute',side:'neutral',label:`${proxyName(faction)} landing zone · touchdown in ${Math.ceil(proxy.remaining)}s`})) : []),
        ...contactMarkers(mapContactRange),
        ...streakReconMarkers(hud.arena?.streaks, hud.arena?.actors ?? [], hud.arenaSelf),
        ...streakHunterMarkers(hud.arena?.streaks, hud.arena?.raiders ?? [], hud.arena?.actors ?? [], hud.arenaSelf, hud.arena?.elapsed ?? 0),
      ],
    });
  };
  /** Share the scene's visibility checks, including allies, at HUD update cadence. */
  let minimapSeen: ReadonlySet<string> = new Set(), minimapSeenAt = -Infinity, minimapSeenRange = 0;
  const contactMarkers = (range: number): MinimapMarker[] => {
    if (!hud.arenaSelf) return [];
    // Sight lines are checked a few times a second; who is drawn, and where, every publish.
    const now = performance.now() / 1000;
    if (now - minimapSeenAt < MINIMAP_SIGHT_SECONDS && now >= minimapSeenAt && range === minimapSeenRange) return minimapMarkers(hud.arenaSelf, hud.arena?.actors ?? [], minimapSeen);
    minimapSeenAt = now; minimapSeenRange = range;
    const clouds: MinimapCloud[] = [];
    const time = Math.max(hud.arena?.elapsed ?? 0, eventClock);
    for (const event of hud.arena?.events ?? []) {
      const age = time - event.start;
      for (const payload of combatTimeline(event)) if (payload.type === 'cloud' && age >= payload.from && age <= payload.until) {
        clouds.push({ x: payload.center.x, z: payload.center.z, radius: payload.radius, ground: footMovement.supportHeight(payload.center.x, payload.center.z, 160, .1, .1) ?? 0 });
      }
    }
    for (const e of activeGrenadeEvents()) for (const p of grenadePayloads(e)) if (p.type === 'cloud' && time - e.start <= p.until && itemById(e.id)?.grenade?.effects.some(effect => effect.kind === 'cloud' && effect.blocksSight !== false)) clouds.push({ x: e.point.x, z: e.point.z, radius: p.radius, ground: e.point.y });
    minimapSeen = minimapSightings(camera, world.scene, hud.arenaSelf, hud.arena?.actors ?? [], combatSubjects(true), clouds, range);
    return minimapMarkers(hud.arenaSelf, hud.arena?.actors ?? [], minimapSeen);
  };
  const clearInput = () => { lookAt.clear(); pickupHands.cancel(); cancelCarrierTransfer(); ammoPlacements.clear(); ammoPlacement = undefined; bailoutAge = undefined; firearmShake.reset(); flinch.reset(); shoulderMotion.reset(); stopInspect(); keyboardCrouch.clear(); sprintStands = false; prone = false; keys.clear(); trigger = false; burstLeft = 0; pullBuffer = 0; triggerSpent = false; dryFireSpent = false; Object.assign(sprintBreak, createSprintBreak()); wasSprinting = stickRunning = false; Object.assign(slide, createSlide()); Object.assign(mantle, createMantle()); Object.assign(dive, createDive()); ads = false; touchAim = false; drag = null; moveStick = null; recoveryKeyAt = null; grenadeKeyAt = null; knifeKeyAt = knifeLands = null; knifeOut = false; knife.stroke = null; grenadeFireHeld = false; grenadePicker = null; recoveryPicker = null; hud.recoveryPicker = null; hud.grenadePicker = null; if (grenadeHeld?.pinned && !disposed) releaseGrenade(); else grenadeHeld = null; resetMovementMotion(bodyMotion, eyeHeight()); handling.forEach(model => model.resetBipod()); };
  function configureDebug(value: FpsDebugSettings) {
    if (!debugAvailable || disposed) return;
    const fraction = hud.health / hud.maxHealth;
    debug = normalizeFpsDebug(value); saveFpsDebug(debug);
    hud.debug = debug; hud.maxHealth = 100 * debug.healthMultiplier; hud.health = hud.maxHealth * fraction;
    arenaRuntime?.setHealthMultiplier(debug.healthMultiplier, debug.regeneration); arenaRuntime?.setCombatEvents(debug.combatEvents); publish();
  }
  function refillHealth() {
    if (!debugAvailable || disposed || hud.health <= 0) return;
    delete hud.secondWind; hud.health = hud.maxHealth; arenaRuntime?.setVitals({ health: hud.health }); publish();
  }
  /** Debug: set health outright, up to the maximum. Nothing, or less, takes the player out by their own hand. */
  function debugSetHealth(value: number) {
    if (!debugAvailable || disposed || hud.health <= 0 || !Number.isFinite(value)) return false;
    if (value <= 0) {
      if (hud.phase !== 'playing' && hud.phase !== 'paused') return false; // The console pauses a solo game while it is open.
      return !!hud.arenaSelf && !!arenaRuntime?.eliminateActor(hud.arenaSelf.id, -value);
    }
    hud.health = Math.min(hud.maxHealth, Math.max(1, value)); arenaRuntime?.setVitals({ health: hud.health }); publish(); return true;
  }
  /** Debug: stand the player on the highest footing at a point, if someone on foot fits there. */
  function debugTeleport(x: number, z: number) {
    if (!debugAvailable || disposed || hud.health <= 0 || vehicles.active || horse?.mounted || !Number.isFinite(x) || !Number.isFinite(z)) return false;
    const y = footMovement.supportHeight(x, z, 400, .38, 1.8);
    if (y === null || y === undefined || !footMovement.canOccupy(x, y, z, .38, 1.8)) return false;
    position = { x, z }; vertical = y; velocityY = 0; resetMovementMotion(bodyMotion, eyeHeight()); hud.x = x; hud.z = z;
    // Or a match would walk them back.
    arenaRuntime?.placePlayer({ x, y: y + eyeHeight(), z }); publish(); return true;
  }
  /** Debug, solo only: remove a living bot from the fight. */
  function debugEliminate(id: string) { return !!debugAvailable && !disposed && !!arenaRuntime?.eliminateActor(id); }
  const castStops = new Set<() => void>();
  function stopCastAudio() { castStops.forEach(stop => stop()); }
  function pause() {
    saveGunRecords();
    stopCastAudio();
    cancelStreak();
    if (hud.phase === 'playing') playMenuSound('click');
    options.onRentalTime?.(0);
    if (resumeCrossing) {
      resumeCrossing = false; resumePilot = false; crossingKeys.clear(); crossingStick = null;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    }
    gunshots.clear(); emptyFireAudio.clear();
    impactAudio.clear(); bulletFlybys.clear(); casingAudio.clear();
    reloadAudio.clear();
    pilotEnabled = false; pilot.reset(); strategicPlanner?.reset(); hud.pilotStatus = 'Player controls'; hud.pilotGoal = null; hud.pilotContacts = 0;
    capturePending = false;
    mapCaptureUntil = 0; consoleHeld = false;
    if (!['playing', 'deploying'].includes(hud.phase)) return;
    hud.phase = 'paused'; hud.mapExpanded = false; clearInput(); stopHaptics(); stopVoice(); encik.clear(); matchCalls.clear(); hud.encikCallout = null; wheel = null; hud.calloutWheel = null; recoveryPicker = null; hud.recoveryPicker = null;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    publish();
  }
  /**
   * Opens the audio device and starts fetching and decoding the sound bank while the district loads, so the click
   * that enters play does neither. Only once the page has had a gesture: a browser holds a context made before one.
   * Nothing plays through it until `initAudio`: every sound checks `audio`, which stays unset.
   */
  function prepareAudio() {
    if (disposed || hud.muted || audio || preparedAudio || !navigator.userActivation?.hasBeenActive) return;
    try {
      preparedAudio = new AudioContext();
      void preparedAudio.suspend().catch(() => {});
      sfx.load(preparedAudio);
    } catch { preparedAudio = null; }
  }
  function initAudio() {
    if (hud.muted) return;
    try {
      if (!audio) {
        audio = preparedAudio ?? new AudioContext(); preparedAudio = null;
        motor = audio.createOscillator(); motor.type = 'triangle'; motorGain = audio.createGain(); motorGain.gain.value = 0; motor.connect(motorGain).connect(effectsOutput(audio)); motor.start();
        soundBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.07), audio.sampleRate);
        const samples = soundBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * 0.16));
      }
      sfx.load(audio); fetchFestiveShots();
      void audio.resume().catch(() => {});
    } catch { hud.muted = true; }
  }
  /** Our own festive skins' sounds, ahead of the first shot. Other people's are fetched as they are first seen. */
  function fetchFestiveShots() { if (audio) for (const family of equipment.carriedFamilies) void festiveShots.load(audio, specs[family]?.equipment.skin); }
  /** Our own shot, at the ear: the gun in hand, or the vehicle's when seated. */
  function shotSound(gun: { /** Bolted to the vehicle being ridden in. */ mounted?: boolean; id?: string; caliberMm: number; damage: number; accessories?: WeaponSpec['accessories']; equipment?: { skin?: string } }, at?: { x: number; y: number; z: number }) {
    const source = at ?? (vehicles.mounted && vehicles.canUseFirearm ? seatPoint(vehicles.mounted, vehicles.seat!) : camera.position);
    const space = !hud.muted && audio?.state === 'running' ? gunshotSpaces.at('own', source, true) : OPEN_GUNSHOT_ACOUSTICS;
    canvas.dataset.gunshotAcoustics = space.kind;
    const tone = gunshotTone(gun.caliberMm, gun.damage, 0, true, gun.accessories?.muzzle, space, gun.id);
    if (audio && !hud.muted) tone.festive = festiveShots.next(audio, gun.equipment?.skin, 'own');
    gunshots.fire(gun.mounted ? mountedTone(tone) : tone);
  }
  /** Where a sound sits between the ears, from -1 (left) to 1 (right). */
  function panTo(at: { x: number; y: number; z: number }) {
    const toward = new THREE.Vector3(at.x, at.y, at.z).sub(camera.position), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const length = toward.length(); return length < .5 ? 0 : toward.dot(right) / length * .8;
  }
  /** Someone else's shot from `at`, heard after its travel time and `after` seconds more. */
  function otherShot(at: { x: number; y: number; z: number }, calibre: number, power: number, after = 0, muzzle?: MuzzleDevice, emitter?: string, weaponId?: string, skin?: string, mounted = false) {
    const distance = camera.position.distanceTo(new THREE.Vector3(at.x, at.y, at.z));
    if (distance <= 80) pilotGunfireUntil = Math.max(pilotGunfireUntil, performance.now() / 1000 + Math.max(0, after) + .25);
    if (distance <= 45) loudUntil = Math.max(loudUntil, performance.now() / 1000 + Math.max(0, after) + .45);
    const key = emitter ?? `world:${Math.round(at.x)}:${Math.round(at.y)}:${Math.round(at.z)}`;
    const plain = gunshotTone(calibre, power, distance, false, muzzle, undefined, weaponId), tone = mounted ? mountedTone(plain) : plain;
    tone.acoustics = !hud.muted && audio?.state === 'running' && tone.level >= .002 ? gunshotSpaces.at(key, at) : OPEN_GUNSHOT_ACOUSTICS;
    if (skin && audio && !hud.muted && tone.nearMix > .3) tone.festive = festiveShots.next(audio, skin, key);
    canvas.dataset.remoteGunshotAcoustics = tone.acoustics.kind;
    gunshots.fire(tone, panTo(at), after, key);
  }
  function impactSound(at: THREE.Vector3, surface: ImpactSurface, energy = 1, profile?: ImpactProfile) {
    impactAudio.hit(surface, camera.position.distanceTo(at), panTo(at), energy, profile);
  }
  /** A rustle, a tear or a clack as a supply's effect lands. */
  function supplySound(style: SupplyStyle) {
    if (!audio || !soundBuffer || hud.muted || audio.state !== 'running') return;
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = soundBuffer; source.playbackRate.value = style === 'eat' ? .45 : style === 'bandage' ? 1.8 : style === 'plates' ? .7 : 1.1;
    filter.type = style === 'eat' ? 'lowpass' : 'bandpass'; filter.frequency.value = style === 'eat' ? 700 : style === 'bandage' ? 3200 : 1400; filter.Q.value = .8;
    gain.gain.value = style === 'plates' ? .14 : .08;
    source.connect(filter).connect(gain).connect(effectsOutput(audio)); source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  /** One recorded take straight to the speakers, a hair off pitch and level so repeats don't sound looped. Null when none has loaded. */
  function playTake(group: SfxGroup, level: number, options: { rate?: number; cutoff?: number; pan?: number } = {}) {
    const take = audio && sfx.pick(group); if (!audio || !take) return false;
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain(), panner = audio.createStereoPanner();
    source.buffer = take; source.playbackRate.value = (options.rate ?? 1) * (.95 + Math.random() * .1);
    filter.type = 'lowpass'; filter.frequency.value = options.cutoff ?? 16000; gain.gain.value = level * (.88 + Math.random() * .24); panner.pan.value = options.pan ?? 0;
    source.connect(filter).connect(gain).connect(panner).connect(effectsOutput(audio)); source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); };
    return true;
  }
  /** A recorded handling sound from the hands' own side of the view. False when none has loaded, so the caller can fall back. */
  function handsSound(group: SfxGroup, pan: number, level = 1) {
    if (!audio || hud.muted || audio.state !== 'running') return false;
    return playTake(group, level * HANDS_MIX, { pan });
  }
  /** Something happening at a place in the world: panned, darker and quieter with distance, silent past `range`. */
  function worldSound(group: SfxGroup, at: { x: number; y: number; z: number }, level: number, range: number) {
    if (!audio || hud.muted || audio.state !== 'running' || conditions.deafened) return false;
    const distance = camera.position.distanceTo(soundPoint.set(at.x, at.y, at.z)); if (distance >= range) return false;
    const near = 1 - distance / range;
    return playTake(group, level * near * near, { pan: panTo(at), cutoff: 2600 + 13000 * near });
  }
  /** The surface under someone's feet, read the way a round landing there would read it. Concrete if nothing is found. */
  function surfaceUnder(x: number, feet: number, z: number) {
    stepRay.set(soundPoint.set(x, feet + .6, z), DOWN); stepRay.near = 0; stepRay.far = 1.6;
    const hit = firstVisibleHit(stepRay, birdSurfaces(), true);
    return hit ? hitSurface(hit, hit.face?.normal.y ?? 1) : 'concrete';
  }
  /** A marker you can trust with your eyes shut: a tick for a hit, a ting for the head, a thunk for a kill. */
  function confirmHit(kind: 'hit' | 'kill', head = false) {
    hud.headshot = head;
    if (!audio || hud.muted || !getHitmarkerSound() || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (kind === 'hit' && !head && now - lastHitConfirm < HIT_CONFIRM_GAP) return;
    lastHitConfirm = now;
    for (const group of hitConfirmGroups(kind, head)) playTake(group, group === 'combat-hit' ? .55 : .62);
  }
  /** Taking a hit, from the side it came from when that is known. */
  function hurtSound(before: Vitals, after: Vitals, from?: { x: number; z: number }) {
    if (!audio || hud.muted || audio.state !== 'running' || audio.currentTime - lastHurtSound < .12) return;
    const cues = damageCues(before, after, hud.maxHealth); if (!cues.length) return;
    lastHurtSound = audio.currentTime;
    const pan = from ? panTo({ x: from.x, y: camera.position.y, z: from.z }) * .5 : 0;
    for (const cue of cues) playTake(cue.group, cue.level * .8, { pan });
  }
  /** The kit going where it goes. Blocked pickups get a small knock so the key press was heard. */
  function pickupSound(group: SfxGroup) { handsSound(group, .12, 1.2); }
  function handlingSound(stage: string) {
    reloadAudio.play(specs[hud.weapon], stage);
  }
  /** A switch click, on a tube the rising whine of its power supply, and an IFF reader's two-tone chirp once it is up. */
  function visionSound(step: 'on' | 'off' | 'palette', spec: VisionSpec) {
    const kind = spec.kind;
    if (!audio || !soundBuffer || hud.muted || audio.state !== 'running') return;
    const context = audio, source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = soundBuffer; source.playbackRate.value = step === 'palette' ? 2.4 : 1.9;
    filter.type = 'highpass'; filter.frequency.value = 2400; gain.gain.value = step === 'off' ? .05 : .07;
    source.connect(filter).connect(gain).connect(effectsOutput(context)); source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    if (step === 'on' && spec.iff) {
      // Reached at full warm-up, after the tube if there is one.
      const ready = context.currentTime + VISION_MOUNT_SECONDS + spec.warmup;
      [[1760, 0], [2350, .085]].forEach(([pitch, delay]) => {
        const chirp = context.createOscillator(), level = context.createGain(), at = ready + delay;
        chirp.type = 'sine'; chirp.frequency.value = pitch;
        level.gain.setValueAtTime(.0001, at); level.gain.exponentialRampToValueAtTime(.018, at + .008); level.gain.exponentialRampToValueAtTime(.0001, at + .07);
        chirp.connect(level).connect(effectsOutput(context)); chirp.start(at); chirp.stop(at + .08);
        chirp.onended = () => { chirp.disconnect(); level.disconnect(); };
      });
    }
    if (step !== 'on' || kind !== 'nvg') return;
    const whine = context.createOscillator(), level = context.createGain(), at = context.currentTime;
    whine.type = 'sine'; whine.frequency.setValueAtTime(5200, at); whine.frequency.exponentialRampToValueAtTime(11500, at + .9);
    level.gain.setValueAtTime(.0001, at); level.gain.exponentialRampToValueAtTime(.012, at + .25); level.gain.exponentialRampToValueAtTime(.0001, at + 1.4);
    whine.connect(level).connect(effectsOutput(context)); whine.start(at); whine.stop(at + 1.45);
    whine.onended = () => { whine.disconnect(); level.disconnect(); };
  }
  let stepSide = 1;
  function movementSound(strength: number, landing = false) {
    if (!audio || !soundBuffer || hud.muted || audio.state !== 'running') return;
    // Recorded boots on concrete, alternating feet. Quiet steps lose their heel strike; a landing is a lower, heavier step.
    stepSide = -stepSide;
    if (playTake(stepGroup(surfaceUnder(position.x, vertical, position.z), !landing && strength > .5), strength * (landing ? .4 : .24), { rate: landing ? .8 : 1, cutoff: landing ? 1800 : 1500 + strength * 9000, pan: landing ? 0 : stepSide * .1 })) return;
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = soundBuffer; source.playbackRate.value = landing ? .32 : .5;
    filter.type = 'lowpass'; filter.frequency.value = landing ? 240 : 420;
    gain.gain.value = strength * (landing ? .28 : .17);
    source.connect(filter).connect(gain).connect(effectsOutput(audio)); source.start();
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  const encikAudio = createEncikAudio(() => audio);
  const earRing = createEarRing(() => audio, () => hud.muted);
  const carEngine = createCarEngine(), tyreSound = createTyreSound(() => audio), wheelDust = createWheelDust();
  let carSurface: TyreGround = 'hard', carSurfaceAge = Infinity;
  /** The car's engine and tyres, heard by whoever is in it or near it, and what its wheels throw up. Returns what the loops need. */
  function carNoise(dt: number): Pick<WorldSoundState, 'engine' | 'others'> {
    const traffic = vehicles.traffic(), car = traffic.find(t => t.kind === 'car'), hears = hud.phase === 'playing' && !hud.muted && !conditions.deafened;
    const others = traffic.filter(t => t.crewed && !t.mine).map(({ kind, v }) => ({ kind, near: distanceGain(Math.hypot(v.x - camera.position.x, v.y + 1 - camera.position.y, v.z - camera.position.z)), pan: panTo({ x: v.x, y: v.y + 1, z: v.z }) }));
    if (!car) { carEngine.reset(); wheelDust.reset(); tyreSound.update(0, 'hard', false); return { others }; }
    const own = car.mine && vehicles.seat === 0 && hud.phase === 'playing' ? sharedVehicleControls() : null, v = car.v, away = Math.hypot(v.x - camera.position.x, v.z - camera.position.z);
    // Pressing against the way it rolls is the foot brake, not the throttle.
    const foot = own ? own.brake || own.forward * v.speed < -.5 ? 0 : Math.abs(own.forward) : car.crewed ? undefined : 0;
    if (car.crewed || car.mine) carEngine.advance(v, dt, foot); else carEngine.reset();
    const pace = Math.hypot(v.speed, v.lateralSpeed ?? 0), slip = tyreSlip(v, !!own?.brake), wet = atmosphere.air.rain; carSurfaceAge += dt;
    if (pace > 1 && away < 90 && carSurfaceAge > .2) { stepRay.set(soundPoint.set(v.x, v.y + .47, v.z), DOWN); stepRay.near = 0; stepRay.far = 1.6; carSurface = tyreGround(firstVisibleHit(stepRay, birdSurfaces(), true)); carSurfaceAge = 0; }
    const voice = !hears ? 0 : car.mine ? 1 : distanceGain(away);
    tyreSound.update(pace > 1 ? slip : 0, carSurface, wet > .15, voice, car.mine ? 0 : panTo({ x: v.x, y: v.y, z: v.z }));
    const share = hud.phase !== 'playing' ? 0 : Math.max(0, Math.min(1, (90 - away) / 60)) * (getEnvironmentSettings().reducedEffects || motionPreference?.matches ? .4 : 1);
    const light = 1 - .82 * nightLevel(atmosphere.light.lighting.elevation), puffs = wheelDust.step(v, { surface: carSurface, wet, slip }, dt, share);
    for (const puff of puffs) combatVisuals.wheelPuff(puff, light);
    if (debugDatasets) canvas.dataset.carNoise = JSON.stringify({ gear: carEngine.gear, revs: +carEngine.revs.toFixed(2), slip: +slip.toFixed(2), surface: carSurface, puffs: puffs.length, tyres: tyreSound.playing });
    return { engine: carEngine.sound, others };
  }
  const slideScrape = createSlideScrape(() => audio, () => hud.muted);
  let slideSurface: ReturnType<typeof surfaceUnder> | null = null;
  const worldLoops = createWorldLoops(() => audio, sfx), carAlarms = createCarAlarmAudio(() => audio);
  function stopVoice() { encikAudio.stop(); }
  /** Says a match announcement now if the channel allows; false means try again shortly. */
  function matchCall(event: MatchCallEvent, now = performance.now() / 1000) {
    // A deafened or paused player loses the call rather than hearing it late.
    if (disposed || conditions.deafened || !['playing', 'complete', 'defeated'].includes(hud.phase)) return true;
    const line = encik.match(event, matchCallPriority(event), now); if (!line) return false;
    hud.encikCallout = line;
    comms.add('radio', 'Encik', line.text);
    const recording = !hud.muted && hud.encikVoice ? encikRecordingUrl(line) : null;
    if (recording) void encikAudio.play(recording);
    return true;
  }
  function radioCall(event: EncikEvent) {
    if (disposed || conditions.deafened || !['playing', 'complete', 'defeated'].includes(hud.phase)) return;
    const mode = event === 'start' && options.arena ? matchMode(hud.arena) : null;
    if (mode) { matchCall(matchStartEvent(mode)); return; }
    const line = encik.emit(event, performance.now() / 1000); if (!line) return;
    hud.encikCallout = line;
    comms.add('radio', pilotEnabled ? 'Encik · AI' : 'Encik', line.text);
    if (hud.muted || !hud.encikVoice) return;
    const recording = encikRecordingUrl(line);
    // Bundled recordings need no TTS service during gameplay. Captions survive audio failures.
    if (recording) void encikAudio.play(recording);
  }
  function announce(_label: string, count: number) {
    radioCall(count >= 4 ? 'multi' : count === 3 ? 'triple' : count === 2 ? 'double' : 'kill');
    if (hud.muted || audio?.state !== 'running') return;
    const context = audio;
    [0, .09, .18].forEach((offset, i) => {
      const tone = context.createOscillator(), gain = context.createGain(); tone.type = 'triangle';
      tone.frequency.value = 330 + count * 35 + i * 110;
      gain.gain.setValueAtTime(.075, context.currentTime + offset); gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + offset + .20);
      tone.connect(gain).connect(effectsOutput(context)); tone.start(context.currentTime + offset); tone.stop(context.currentTime + offset + .22);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    });
  }
  function chooseDeployment(choice: string) {
    if (disposed || hud.phase !== 'ready' || deploymentResolved || hud.arenaStarted || !deploymentPoints.length) return false;
    if (choice === 'random') { deploymentChoice = choice; resolvedDeployment = null; hud.message = ''; publish(); return true; }
    const point = arenaRuntime?.getDeployments().find(p => p.id === choice && p.available !== false);
    if (!point || !arenaRuntime?.selectDeployment(point.id)) { hud.message = 'Choose an available allied zone or your designated district entry.'; publish(); return false; }
    deploymentChoice = choice; resolvedDeployment = point.id;
    position = { x: point.x, z: point.z }; yaw = point.yaw; pitch = point.pitch; vertical = velocityY = 0;
    hud.message = ''; updateCameras(0, false, false); publish(); return true;
  }
  function zoomDeployment(factor: number) {
    if (!overviewActive() || !Number.isFinite(factor) || factor <= 0) return;
    overviewZoom = THREE.MathUtils.clamp(overviewZoom * factor, 1, 4); updateCameras(0, false, false); publish();
  }
  function resetDeploymentView() {
    if (!overviewActive()) return;
    overviewZoom = 1; overviewPan = { x: 0, z: 0 }; overviewLook.x = overviewLook.y = overviewCursor.x = overviewCursor.y = 0; updateCameras(0, false, false); publish();
  }
  function deployInitially() {
    if (deploymentResolved || !deploymentPoints.length) return true;
    for (const point of deploymentOrder(arenaRuntime?.getDeployments() ?? [], deploymentChoice)) if (arenaRuntime?.selectDeployment(point.id)) {
      position = { x: point.x, z: point.z }; yaw = point.yaw; pitch = point.pitch; vertical = velocityY = 0;
      deploymentResolved = true; resolvedDeployment = point.id; updateCameras(0, false, false); return true;
    }
    capturePending = false; hud.message = 'No clear deployment at that point. Choose another entry.';
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    publish(); return false;
  }
  /** Down from wherever the camera is now into the player's eye, once `position` and `yaw` say where that is. */
  function beginDescent() {
    deploymentIntro.begin(!!motionPreference?.matches, {
      height: camera.position.y - (vertical + eyeHeight()), x: camera.position.x - position.x, z: camera.position.z - position.z,
      yaw: Math.atan2(Math.sin(camera.rotation.y - yaw), Math.cos(camera.rotation.y - yaw)), pitch: camera.rotation.x, fov: camera.fov,
    });
    const conditions = atmosphere.conditions, minutes = Math.floor(conditions.hour * 60) % 1440;
    briefing.begin({ respawn: respawnDescent, reduced: !!motionPreference?.matches, time: `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`, weather: WEATHER[conditions.weather].name });
    deploymentRoof = roofOverhead();
  }
  /**
   * Cast down onto roof faces, excluding the local body/effects and ground below the eye. Loading casts it once too:
   * the ground's triangles are sorted where a ray first comes down, which held the frame of the click that starts play.
   */
  function roofOverhead() {
    const roofRay = new THREE.Raycaster(new THREE.Vector3(position.x, vertical + eyeHeight() + 180, position.z), new THREE.Vector3(0, -1, 0), .1, 179.6);
    return firstVisibleHit(roofRay, gameplayCandidates())?.point.y ?? null;
  }
  /**
   * Leaves the respawn map the way the first entry does, rather than cutting to
   * the ground. The player cannot act until it lands, so their shield waits too.
   */
  function beginRespawnDescent() {
    deploymentIntro.reset(); readySound = 0; respawnDescent = true; beginDescent();
    hud.phase = 'deploying';
    arenaRuntime?.holdSpawnShield(DEPLOYMENT_SECONDS + SPAWN_SHIELD_SECONDS);
    // The death handler released the mouse itself, so browsers let it back without a click. A refusal falls back to Resume on landing.
    if (!pilotEnabled && strategyMode !== 'streamer' && inputMode === 'mouse' && document.pointerLockElement !== canvas) void requestFpsPointerLock(canvas, () => !disposed, getRawMouse()).catch(() => {});
  }
  function enterPlay() {
    if (disposed || !['ready', 'paused'].includes(hud.phase)) return;
    if (!pilotEnabled && inputMode === 'mouse' && document.pointerLockElement !== canvas) { captureFailed(); return; }
    if (!deployInitially()) return;
    capturePending = false; hud.message = ''; lastTime = performance.now(); clearInput();
    // Coming back from the map or a menu is not the start of anything, so the Encik stays quiet.
    const returning = !!mapReturnStance;
    if (mapReturnStance) { restoreMapStance(mapReturnStance); mapReturnStance = null; }
    canvas.focus(); initAudio();
    if (introEligible && !deploymentIntro.begun) beginDescent();
    hud.phase = deploymentIntro.active ? 'deploying' : 'playing';
    if (hud.phase === 'playing' && !checkpoint?.continuation && !returning) radioCall('start');
    updateCameras(0, false, false); publish();
  }
  function finishDeployment() {
    if (hud.phase !== 'deploying') return;
    briefing.land(deploymentIntro.active);
    deploymentIntro.skip(); clearInput(); hud.phase = 'playing';
    updateCameras(0, false, false); canvas.focus({ preventScroll: true });
    if (respawnDescent) { respawnDescent = false; arenaRuntime?.holdSpawnShield(SPAWN_SHIELD_SECONDS); } else radioCall('start');
    publish();
  }
  function captureFailed() {
    if (disposed) return;
    capturePending = false; hud.message = 'Mouse capture was blocked. Click the Enter or Resume button to retry. Mouse play requires capture; Escape releases it.'; publish();
  }
  function start() {
    if (disposed || capturePending || !['ready', 'paused'].includes(hud.phase)) return;
    initAudio();
    // A round started from the pad is played on the pad, whatever pointer last moved.
    inputMode = isGamepadActive() ? 'gamepad' : requiresFpsPointerLock(lastPointerType) ? 'mouse' : 'touch';
    // Returning to the respawn map needs a free cursor. Capturing it here can
    // race the death handler releasing it before pointerlockchange arrives.
    if (expedition && hud.arenaSelf?.alive === false) {
      capturePending = false; hud.phase = 'playing'; hud.message = ''; clearInput();
      updateCameras(0, false, false); publish(); return;
    }
    if (inputMode !== 'mouse') { enterPlay(); return; }
    if (document.pointerLockElement === canvas) { enterPlay(); return; }
    if (!canvas.requestPointerLock) { captureFailed(); return; }
    capturePending = true;
    // Called directly by the user's Enter/Resume click. Gameplay waits for pointerlockchange.
    try {
      capturePromisePending = true;
      void requestFpsPointerLock(canvas, () => capturePending && !disposed, getRawMouse())
        .catch(captureFailed).finally(() => { capturePromisePending = false; });
    } catch { captureFailed(); }
  }
  function stopInspect() {
    if (inspectElapsed !== null) inspectTail = INSPECT_CUT;
    inspectElapsed = inspectNext = null; hud.inspecting = false;
  }
  /** K: a cosmetic look over the gun, at its magazine or in its chamber, available whenever the infantry weapon is idle. It never touches the ammunition. */
  function inspectWeapon(asked: InspectLook = 'over') {
    const look = lookFor(specs[hud.weapon].id, asked);
    if (!canInspect(specs[hud.weapon].id, look) || look === 'magazine' && loadout[hud.weapon].magazineOut) return;
    // Shift is the run as well: asked for with K, it is not one until it is pressed again.
    if (look === 'magazine' && !slide.active && !stickRunning) { keys.delete('shift'); sprintStands = false; wasSprinting = false; }
    if (weaponSwitch || pilotEnabled || hud.phase !== 'playing' || hud.health <= 0 || hud.arenaSelf?.alive === false || vehicles.active || supplyUse || grenadeHeld || loadout[hud.weapon].reloadRemaining > 0 || ads || touchAim || trigger || pullBuffer > 0 || wasSprinting || slide.active) return;
    if (hud.inspecting) { stopInspect(); if (look !== inspecting) inspectNext = look; }
    else { inspectElapsed = inspectTail = inspectSounds = 0; inspecting = look; inspectNext = null; hud.inspecting = true; hud.inspectLook = look; cantWanted = false; handsSound('world-inspect', .08); }
    canvas.focus({ preventScroll: true }); publish();
  }
  function reload() {
    if(galloping() || merlionOperating() || weaponSwitch)return;
    if (grenadeHeld || recoveryPicker || grenadePicker || arenaConditionModifiers(conditions).frozen) return;
    if (knifeBusy()) { putKnifeAway(); return; }
    letGo(); stopInspect();
    if (hud.phase === 'playing') canvas.focus({ preventScroll: true });
    if (hud.phase === 'playing' && supplyUse) endSupply();
    // Existing ammo pouches are automatic reserves, never a wheel item or a second use key.
    if (hud.phase === 'playing' && hud.health > 0 && (!vehicles.active || vehicles.canUseFirearm) && !loadout[hud.weapon].reloadRemaining && !spareMagazines(loadout[hud.weapon]) && !loadout[hud.weapon].pendingMagazine && loadout[hud.weapon].magazine < magazineCapacity(loadout[hud.weapon], specs[hud.weapon]) && supplies['kit-ammo'] > 0) {
      const ammo = itemById('kit-ammo')!;
      if (reserveRoom(loadout[hud.weapon]) && applyQuickItem(ammo, reload)) return;
    }
    if (hud.phase === 'playing' && hud.arenaSelf?.alive && (!vehicles.active || vehicles.canUseFirearm) && beginReload(loadout[hud.weapon], hud.weapon, specs)) {
      burstLeft = 0;
      emptyReload[hud.weapon] = loadout[hud.weapon].reloadEmpty === true;
      reloadGate = armReloadGate(trigger, sprintIntent); pullBuffer = 0;
      radioCall('reload');
      arenaRuntime?.reload(hud.weapon, specs[hud.weapon].capacity); ads = false; touchAim = false; actualAim = false;
      // A resumed M16 or MP5 reload begins partway through a gesture whose sound may already have played.
      const spec = specs[hud.weapon], state = loadout[hud.weapon], empty = emptyReload[hud.weapon];
      previousReloadRemaining = OWN_RELOAD_SOUNDS.has(spec.id) || spec.handling?.earlyBelt
        ? 1 - reloadAnimationProgress(spec, 1 - state.reloadRemaining / reloadDuration(spec, empty, state), empty) : 1;
      publish();
    }
  }
  /** Stops the held weapon's reload, keeping its progress if no rounds went in yet. */
  function stopReload() {
    reloadAudio.clear();
    if (!interruptReload(loadout[hud.weapon], hud.weapon, specs)) return;
    previousReloadRemaining = 1; publish();
  }
  function switchWeapon(index: number, fromPickup = false) {
    if (fromPickup) weaponSwitch = null;
    if (weaponSwitch) return;
    if (grenadeHeld?.pinned) return;
    letGo(); putKnifeAway();
    if (grenadeHeld) { grenadeHeld = null; publish(); }
    if (hud.phase === 'deploying' || deploymentIntro.active || hud.phase === 'loading' || hud.phase === 'error' || index === hud.weapon || !validWeaponIndex(index) || !equipment.carriedFamilies.includes(index)) return;
    stopInspect(); stopReload(); endSupply();
    burstLeft = 0; emptyFireAudio.clear();
    if (!fromPickup) { trigger = false; pullBuffer = 0; triggerSpent = false; dryFireSpent = false; }
    const shoulderedMode = primaryWeaponFamily(index) === primaryWeaponFamily(hud.weapon) && specs[primaryWeaponFamily(index)].equipment.variant === 'cc-bilateral';
    if (!shoulderedMode && !fromPickup) { ads = false; touchAim = false; }
    resetWeaponRecoil(); cantWanted = false; cant = 0;
    const previous = hud.weapon;
    weaponSwitch = !fromPickup && hud.phase === 'playing' && !vehicles.active && !swimming() && weapons[previous] && equipment.carriedFamilies.includes(previous)
      ? beginWeaponSwitch(previous, index, specs) : null;
    // No stow or draw to hear: a thumb on a rifle's selector, or a hand landing on the gun in a vehicle seat.
    if (!fromPickup && !weaponSwitch && hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false && !swimming() && (!vehicles.active || vehicles.canUseFirearm)) {
      const cue = primaryWeaponFamily(previous) === primaryWeaponFamily(index) ? WEAPON_MODE_CUE : weaponSettleCue(specs[index]);
      handsSound(cue.group, cue.pan, cue.level);
    }
    switchStart.position.copy(rig.position); switchStart.quaternion.copy(rig.quaternion); switchStart.scale.copy(rig.scale);
    hud.weapon = index; weapons.forEach((w, i) => w.visible = i === (weaponSwitch ? previous : index));
    if (hud.phase === 'playing') canvas.focus({ preventScroll: true });
    effects.attachMuzzle(muzzleSocket(weapons[index], FPS_WEAPONS[index].id));
    effects.setStyles(weaponStyles, index); publish();
  }
  function toggleWeaponMode() {
    const rifle = primaryWeaponFamily(hud.weapon), launcher = launcherOf(rifle);
    if (hud.phase !== 'playing' || launcher === undefined || !equipment.carriedFamilies.includes(rifle) || vehicles.active && !vehicles.canUseFirearm || supplyUse || grenadeHeld || loadout[hud.weapon].reloadRemaining > 0 || loadout[hud.weapon].cooldown > 0) return;
    switchWeapon(hud.weapon === rifle ? launcher : rifle);
  }
  /** Puts the guns, their dress and the vehicles' paint in step with equipment that has changed as a whole. */
  function wearEquipment() {
    grenadeHands.wear(grenadeSet('grenade-frag', equipment.grenadeSkin));
    vehicles.setSkins(equipment.vehicleSkins);
    hud.weapon = equipment.carriedFamilies[0]; fetchFestiveShots();
    keepShadersLinked(); undress.splice(0).forEach(dispose => dispose());
    weapons.forEach((model, family) => { undress.push(dressCarriedWeapon(model, specs[family])); model.visible = family === hud.weapon; weaponStyles[family] = effectStyleForWeapon(specs[family]); });
    effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id)); effects.setStyles(weaponStyles, hud.weapon);
  }
  /** Rentals run to the end of a life/game; equipment never changes mid-fight. */
  function settleEquipmentRentals() {
    const next = expireLoadoutRentals(equipment); if (next === equipment) return;
    for (const id of Object.keys(equipment.supplies)) if (!next.supplies[id] && !looted[id]) delete supplies[id];
    equipment = next; specs = next.weapons; fieldProfile = expireRentals(fieldProfile);
    if (!next.insert.secondWind) delete hud.secondWind;
    hud.weapon = equipment.carriedFamilies.includes(hud.weapon) ? hud.weapon : equipment.carriedFamilies[0];
    hud.armor = Math.min(hud.armor, equipment.armor); vehicles.setSkins(equipment.vehicleSkins);
    loadout = createPooledLoadout(specs, equipment.carriedFamilies);
    undress.splice(0).forEach(dispose => dispose());
    weapons.forEach((model, family) => { undress.push(dressCarriedWeapon(model, specs[family])); model.visible = family === hud.weapon; weaponStyles[family] = effectStyleForWeapon(specs[family]); });
    effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id)); effects.setStyles(weaponStyles, hud.weapon);
    expedition?.onEquipment(copyProfile(fieldProfile)); options.onLoadout?.(equipment);
  }
  function reset() {
    world.streetProps?.reset(); world.liveProps?.reset(); propStates.clear(); propHeard.clear(); later = []; damage.reset(); hud.damage = undefined;
    weaponSwitch = null; rig.scale.set(1, 1, 1);
    mapReturnStance = null; mapCaptureUntil = 0;
    gunshotSpaces.clear();
    gunshots.clear(); emptyFireAudio.clear();
    impactAudio.clear(); bulletFlybys.clear(); casingAudio.clear();
    reloadAudio.clear();
    if (hud.phase === 'loading' || hud.phase === 'error') return;
    if (options.arena?.session.role === 'guest') return;
    settleEquipmentRentals();
    pilotEnabled = false; pilot.reset(); strategicPlanner?.reset();
    deploymentResolved = false; resolvedDeployment = null; deploymentIntro.reset(); briefing.clear(); deploymentRoof = null; readySound = 0; overviewZoom = 1; overviewPan = { x: 0, z: 0 }; overviewLook.x = overviewLook.y = overviewCursor.x = overviewCursor.y = 0;
    readyAt = {}; clearedHostTimers = {}; pendingUtility.clear();
    arenaRuntime?.reset();
    hud.objectiveHints = false; hud.objectiveMarkers = [];
    capturePending = false; hud.phase = 'ready'; hud.hits = 0; hud.shots = 0; hud.landed = 0; hud.elapsed = 0; hud.message = '';
    seenGrenadeCues.clear(); grenadeVisuals.reset(); grenadeHeld = null; grenadePicker = null; conditions = {}; grenadeLastAt = -Infinity;
    cancelStreak(); streakVisuals.reset(); combatVisuals.reset(); commanderScene.reset(); hud.commanderCard = null; seenEvents.clear(); openedSupplies.clear(); eventClock = -1; shake = 0; blackout = 0; hud.combatBanner = null; hud.mapDangers = []; hud.mapJammed = false; hud.cloudCover = null;
    delete hud.secondWind;
    hud.health = hud.maxHealth; hud.armor = equipment.armor; hud.incoming = false; hud.hurt = false; hud.earned = 0; hud.earnedXp = 0; hud.lastDamage = 0; hud.callout = ''; hud.chain = 0;
    killChain = { count: 0, lastAt: -Infinity }; calloutTime = 0; stopVoice(); encik.reset(); matchAnnouncer.reset(); matchCalls.clear(); comms.clear(); hud.encikCallout = null;
    rangeShots = 0; rangeFell.clear(); rangeCompletionAge = 0;
    looted = {}; supplies = { ...equipment.supplies };
    if (onRange) arenaRuntime?.wearRange(equipment, supplies); else arenaRuntime?.setFieldSupplies(supplies);
    roundId = randomRoundId(); hurtTime = 0; hitDirections.clear(); supplyUse = null; foodEffects = {}; recoveryPicker = null; hud.recoveryPicker = null;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    clearHorse();
    vehicles.reset(); loadout = createPooledLoadout(specs, equipment.carriedFamilies); position = { x: spawn.x, z: spawn.z }; yaw = spawn.yaw; pitch = spawn.pitch;
    vertical = velocityY = hitTime = 0; resetWeaponRecoil(); carry.set(0, 0, 0); clearInput();
    rounds.length = 0; effects.reset();
    aimProgress = 0; bloom.forEach(state => { state.amount = 0; state.delay = 0; });
    targets.forEach(t => { t.health = t.maxHealth; t.armor = t.tier.armor; Object.assign(t.meter, createRangeDamageMeter()); t.bar.update(1, 1); t.activation = 0; });
    updateRangeTargets();
    updateCameras(0, false, false); publish();
  }
  /** The shutter in reach, and whether it would come down or go up; none while it is moving or in a doorway somebody is standing in. */
  function shutterNear() {
    if (hud.phase !== 'playing' || !hud.arenaSelf?.alive || vehicles.active || mountedHorse() || swimming()) return undefined;
    const now = hud.arena?.elapsed ?? 0, eyes = { x: position.x, y: vertical + 1.75, z: position.z }; let best: { i: number; off: number; shut: boolean } | undefined;
    for (let i = 0; i < propSites.length; i++) {
      const at = atShutter(propSites[i], eyes); if (!at || at.off >= (best?.off ?? Infinity)) continue;
      const s = propStates.get(i), closed = shutterClosed(s, now), shut = !!s?.shut; if (s?.phase === 'gone' || closed > 0 && closed < 1 || !shut && at.under) continue;
      best = { i, off: at.off, shut };
    }
    return best;
  }
  const shutterPrompt = () => { const at = vehicles.active || vehicles.hud(position).interact ? undefined : shutterNear(); return at ? `E · ${at.shut ? 'Lift' : 'Pull down'} the shutter` : ''; };
  /** Works the shutter in reach, unless there is something to get into instead. */
  function interactShutter() {
    const at = vehicles.active || vehicles.hud(position).interact ? undefined : shutterNear(); if (!at) return false;
    arenaRuntime?.pullShutter(at.i); canvas.focus({ preventScroll: true }); return true;
  }
  function interactVehicle() {
    if (interactShutter()) return;
    if (interactHorse() || mountedHorse()) return;
    if (grenadeHeld || merlionOperating()) return;
    if (hud.phase !== 'playing' || hud.arenaSelf?.alive === false || (!vehicles.active && !atStreetLevel())) return;
    arenaRuntime?.vehicleAction(vehicles.active ? 'exit' : 'enter', vehicles.active ?? vehicles.nearest(position));
    // Shared boarding can be rejected or delayed; reset input only when the
    // authoritative vehicle/seat transition is adopted in updateArena.
    canvas.focus({ preventScroll: true });
  }
  /** Whether there is a knife to draw: on foot, in a match or the open world, with nothing else in hand. */
  const knifeAllowed = () => !!arenaRuntime && hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false && !vehicles.active && !swimming() && !mountedHorse() && !merlionOperating() && !arenaConditionModifiers(conditions).frozen && !mantle.active;
  const knifeBusy = () => knifeOut || !!knife.stroke || knifeLands !== null || knifeGun > 0;
  const gestureBusy = () => gesture.up > .25;
  /** Both arms round something heavy. Anything that needs a hand lets go of it first. */
  const armsFull = () => lettingGo <= 0 && hud.arenaSelf?.alive === true && isHeavy(hud.arenaSelf.carrying);
  const carryBusy = () => carried.up > .25;
  function letGo() { if (armsFull()) lettingGo = 1.5; }
  function stepCarrying(dt: number) {
    lettingGo = isHeavy(hud.arenaSelf?.carrying) ? Math.max(0, lettingGo - dt) : 0;
    if (armsFull()) {
      if (carried.up === 0) { pickupHands.cancel(); stopInspect(); stopReload(); endSupply(); putKnifeAway(); endGesture(); trigger = false; burstLeft = 0; pullBuffer = 0; handsSound('world-cloth-up', 0); }
      ads = touchAim = false;
      if (trigger || pullBuffer > 0) { letGo(); handsSound('world-cloth-up', 0); pullBuffer = TRIGGER_BUFFER + .3; }
    }
    advanceCarry(carried, armsFull() ? hud.arenaSelf!.carrying : undefined, dt);
  }
  const roomToStand = () => footMovement.canOccupy(position.x, vertical, position.z, .38, 1.8, liftCollision());
  function endGesture() {
    if (!gestureGoing) return; gestureGoing = false;
    // Getting up, unless it was the trigger that ended it: whoever sat down to shoot stays low.
    if (sat) { sat = null; if (!trigger && pullBuffer <= 0 && keyboardCrouch.active && roomToStand()) keyboardCrouch.clear(); }
  }
  /** Lets go of the gun and does it. False where it cannot be done. */
  function beginGesture(id: GestureId) {
    if (!knifeAllowed() || armsFull() || knifeBusy() || supplyUse || grenadeHeld || grenadeAfter || weaponSwitch || slide.active || !grounded()) return false;
    pickupHands.cancel(); stopInspect(); stopReload(); cancelCarrierTransfer(); ads = touchAim = false; trigger = false; burstLeft = 0; pullBuffer = 0;
    if (prone) { if (!roomToStand()) return false; prone = false; }
    sat = null;
    if (id === 'sit') { sat = { x: position.x, z: position.z }; if (!crouchRequested()) keyboardCrouch.toggle(); }
    startGesture(gesture, id); gestureGoing = true; return true;
  }
  /** Firing, a hurt the host saw, moving off where they sat, or anything else in the hands ends it. */
  function stepGesture(dt: number) {
    if (gestureGoing && (!knifeAllowed() || knifeBusy() || trigger || pullBuffer > 0 || ads || touchAim || supplyUse || grenadeHeld || weaponSwitch || prone || loadout[hud.weapon].reloadRemaining > 0
      || sat && (Math.hypot(position.x - sat.x, position.z - sat.z) > .2 || !crouchRequested())
      || gesture.age > .9 && hud.arenaSelf && !hud.arenaSelf.gesture)) {
      endGesture();
      // A quick tap is remembered until the gun is back up, so it still fires.
      if (pullBuffer > 0) pullBuffer = TRIGGER_BUFFER + .2;
    }
    if (gestureGoing && !gesture.id) { gestureGoing = false; sat = null; }
    advanceGesture(gesture, gestureGoing, dt);
  }
  /** On the ladder's last step the knife is all there is, so it stays out. */
  const onlyKnife = () => ladder && !!ladderStep(hud.arenaSelf?.ladder).knife;
  function putKnifeAway() { if (onlyKnife()) return; if (knifeOut) { knifeOut = false; publish(); } knifeKeyAt = null; }
  /** Where a jab would go from, and whether one now would be from behind: the host's own rule, on what this screen shows. */
  const knifeEye = () => ({ x: position.x, y: vertical + eyeHeight(), z: position.z });
  function knifeAim() { return new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
  function atTheirBack() {
    const self = hud.arenaSelf, eye = knifeEye(), aim = knifeAim(); if (!self) return false;
    return !!hud.arena?.actors.some(a => a.id !== self.id && a.alive && !a.vehicle && !a.transport && hostile(self, a) && knifeStroke(eye, aim, a) === 'back');
  }
  /** One jab. A gun being loaded stops, and is up again a moment after the blade lands. */
  function jab() {
    if (!knifeAllowed() || knifeWait > 0 || supplyUse || grenadeHeld || grenadeAfter || weaponSwitch || hud.mapExpanded || hud.proxyMenu || wheel || recoveryPicker || grenadePicker || slide.active) return false;
    letGo(); pickupHands.cancel(); stopInspect(); stopReload(); cancelCarrierTransfer(); ads = touchAim = false; trigger = false; burstLeft = 0; pullBuffer = 0;
    const back = atTheirBack(); startKnifeStroke(knife, back); knifeWait = KNIFE.interval; knifeLands = KNIFE_STROKE[back ? 'back' : 'front'].hit;
    handsSound('hands-grenade-throw', .2, .8); feel('fire', .25); publish(); return true;
  }
  /** The key goes down: a jab at once. Still held a moment later, the knife stays out until another weapon is chosen. */
  function pressKnife(held: boolean) {
    if (!held) { knifeKeyAt = null; return; }
    if (!knifeAllowed()) return;
    jab(); if (!knifeOut) knifeKeyAt = performance.now();
  }
  function stepKnife(dt: number) {
    if (onlyKnife() && !knifeOut && knifeAllowed()) { stopReload(); ads = touchAim = false; knifeOut = true; publish(); }
    if (!knifeAllowed()) { if (knifeOut || knife.stroke) { knifeOut = false; knife.stroke = null; publish(); } knifeKeyAt = knifeLands = null; }
    if (knifeKeyAt !== null && performance.now() - knifeKeyAt >= KNIFE.hold * 1000) { knifeKeyAt = null; stopReload(); ads = touchAim = false; knifeOut = true; publish(); }
    knifeWait = Math.max(0, knifeWait - dt); knifeGun = Math.max(0, knifeGun - dt);
    if (knifeLands !== null && (knifeLands -= dt) <= 0) { knifeLands = null; knifeGun = KNIFE.recover; arenaRuntime?.stab(knifeEye(), knifeAim()); }
    if (knifeOut && trigger) jab();
  }
  function switchVehicleSeat() {
    if (hud.phase !== 'playing' || !vehicles.active) return;
    arenaRuntime?.vehicleAction('switch');
    clearInput(); canvas.focus({ preventScroll: true }); publish();
  }
  /**
   * Radio traffic as either side steps up or stands down, read from the
   * hottest sector in the district: the push you started is what you hear.
   */
  function announceHeat(rows: readonly ArenaHeat[]) {
    if (!rows.length || hud.phase !== 'playing') return;
    // Where a district rests is its normal state, not news: arriving only takes a reading.
    const arriving = heatDistrict !== hud.expeditionZone; heatDistrict = hud.expeditionZone ?? '';
    for (const faction of SQUAD_FACTIONS) {
      const hottest = Math.max(...rows.map(row => row[faction])), steps = HEAT_CALLS[faction];
      const tier = steps.filter(step => hottest >= step.at).length, was = heatTiers[faction];
      if (tier === was) continue;
      heatTiers[faction] = tier;
      if (arriving) continue;
      if (tier > was) comms.add('system', faction === 'mercenaries' ? 'Intel' : 'HQ', steps[tier - 1].up);
      else if (tier === 0 && was >= 2 && steps[0].down) comms.add('system', faction === 'mercenaries' ? 'Intel' : 'HQ', steps[0].down);
    }
  }
  // The loot being looked at, what the pilot can reach, and the card last built for it.
  let focusedLoot: FieldLoot | null = null, reachableLoot: FieldLoot | null = null, cardKey = '', lastCard: LootCard | null = null;
  const lookDirection = new THREE.Vector3();
  function updateExpeditionPrompts() {
    if (matchDrops) {
      focusedLoot = hud.phase === 'playing' && hud.arenaSelf?.alive && !vehicles.active
        ? focusLoot(hud.fieldLoot, { ...position, y: vertical }, camera.position, camera.getWorldDirection(lookDirection)) : null;
      if (focusedLoot?.kind === 'armor') {
        hud.lootCard = matchArmorCard(focusedLoot, hud.armor, equipment.armor);
      } else if (focusedLoot) {
        const item = itemById(focusedLoot.catalogId!)!, replaced = putDownFor(item.family!);
        hud.lootCard = { id: focusedLoot.id, name: item.name, tier: item.tier, kind: 'weapon', type: 'Dropped weapon',
          description: item.description, stats: [], action: 'Pick up', detail: `Replaces ${specs[replaced].name}`,
          note: 'Full magazine + spare ammo · equipped until respawn' };
        const drop = isCentralDrop(focusedLoot.id) && hud.arena?.weaponDrops?.find(d => d.id === focusedLoot!.id);
        if (drop && hud.arena && hud.arenaSelf) {
          const self = hud.arenaSelf, claim = drop.claim;
          const contested = hud.arena.actors.some(a => contestsCentralDrop(a, self, drop));
          const left = Math.ceil((claim?.until ?? drop.expires) - hud.arena.elapsed);
          hud.lootCard.type = 'Central weapon crate';
          hud.lootCard.description = `${FPS_WEAPONS[item.family!].role} · equipped until respawn`;
          hud.lootCard.action = claim?.by === self.id ? `Securing · ${left}s` : `Secure · ${CENTRAL_DROP.secure}s`;
          hud.lootCard.note = 'Stay still. Firing or taking a hit interrupts. Fills your rig with spares.';
          hud.lootCard.blocked = self.centralAward ? 'Already claimed a drop this life' : contested ? 'Clear opponents within 5 m'
            : claim && claim.by !== self.id ? 'Being secured' : !claim && left <= CENTRAL_DROP.secure ? 'Match ending' : undefined;
        }
      } else hud.lootCard = null;
      hud.lootPrompt = focusedLoot ? `E · ${hud.lootCard!.action} ${focusedLoot.name}${focusedLoot.kind === 'weapon' && !isCentralDrop(focusedLoot.id) ? ' + ammo' : ''}${hud.lootCard!.blocked ? ` · ${hud.lootCard!.blocked}` : ''}` : '';
      markers?.focus(focusedLoot?.id ?? null);
      return;
    }
    if (!expedition) return;
    const alive = !!hud.arenaSelf?.alive;
    // Crossing into a named place is worth saying once, so the district reads
    // as somewhere with parts rather than as one field of coordinates.
    const here = sectorAt(expedition.zone, position.x, position.z);
    const heat = hud.arena?.heat?.find(row => row.sector === (here?.id ?? ''));
    hud.sectorHeat = heat ? { 'armed-forces': heat['armed-forces'], mercenaries: heat.mercenaries } : null;
    announceHeat(hud.arena?.heat ?? []);
    if ((here?.name ?? '') !== hud.sector) {
      hud.sector = here?.name ?? '';
      if (here && hud.phase === 'playing') comms.add('system', 'Location', `Entering ${here.name}.`);
    }
    const npc = alive && atStreetLevel() && !vehicles.active ? nearestNpc(npcs, position) : null;
    const gateway = alive && !vehicles.active && onTheGround() ? findWorldGateway(expedition.zone, position) : null;
    focusedLoot = alive && !vehicles.active ? focusLoot(hud.fieldLoot, { ...position, y: vertical }, camera.position, camera.getWorldDirection(lookDirection)) : null;
    // The pilot does not look where it walks, so it takes whatever is in reach.
    reachableLoot = alive && pilotEnabled ? hud.fieldLoot.filter(item => withinReach(item, { ...position, y: vertical }) && canTake(item))
      .sort((a, b) => Math.hypot(a.x - position.x, a.z - position.z) - Math.hypot(b.x - position.x, b.z - position.z))[0] ?? null : null;
    hud.lootCard = focusedLoot ? cardFor(focusedLoot) : null;
    hud.lootPrompt = hud.lootCard ? `E · ${hud.lootCard.action} ${hud.lootCard.tier} ${hud.lootCard.name}${hud.lootCard.blocked ? ` · ${hud.lootCard.blocked}` : ''}` : '';
    markers?.focus(focusedLoot?.id ?? null);
    hud.npcPrompt = npc && !focusedLoot ? `E · ${npcInteractionPrompt(npc)}` : '';
    hud.travelPrompt = gatewayPrompt(gateway);
    if (npc && !greetedNpcs.has(npc.id) && hud.phase === 'playing') {
      greetedNpcs.add(npc.id);
      comms.add('system', npc.name, npc.interaction.kind === 'vendor'
        ? `${npcInteractionPrompt(npc)}.` : `${npc.role}. Come closer if you want to talk.`);
    }
  }
  /** Compatible spares and free physical positions for pickups. */
  const carriedGuns = (): CarriedGun[] => equipment.carriedFamilies.map(family => ({ family, spec: specs[family], reserve: loadout[family].reserve, magazines: spareMagazines(loadout[family]), room: availableMagazineSlots(loadout[family]).length }));
  /** The family a found gun of `family` puts down: the same reading `pickupSlot` gives the pickup, the slot it fills and what is in it now. */
  function putDownFor(family: number) {
    const slot = pickupSlot(currentLifeAccess(fieldProfile), family, hud.weapon), carry = restoreCarrySlots(fieldProfile.carry, currentLifeAccess(fieldProfile).owned, fieldProfile.rentals);
    return slot === 'sidearm' ? family : slot === 'extra' ? carry.extra ?? family : carry.main;
  }
  /** Whether E would take an item now: rounds need a gun that fires them, supplies room on the belt. */
  function canTake(loot: FieldLoot) {
    if (loot.kind === 'ammo') return !!ammoTarget(loot.caliberMm, carriedGuns(), hud.weapon);
    if (loot.kind === 'weapon') {
      const item = itemById(loot.catalogId ?? '');
      if (item?.family !== undefined && equipment.carriedFamilies.includes(item.family) && fieldProfile.guns[item.family].variant === item.id) return reserveRoom(loadout[item.family]);
    }
    if (loot.kind === 'armor') {
      const item = itemById(loot.catalogId ?? '');
      return !!item && !armorPickup(hud.armor, itemById(fieldProfile.plate), item).blocked;
    }
    const item = itemById(loot.catalogId ?? '');
    return loot.kind !== 'medical' || !!item && utilityPickup(supplies, item.id, charges(item.id) < utilityCapacity(item.id)) !== 'ready';
  }
  /** The card over a looked-at item, rebuilt only when the item or what it is weighed against changes. */
  function cardFor(loot: FieldLoot) {
    const item = loot.kind === 'medical' ? itemById(loot.catalogId ?? '') : undefined;
    const utilityCooling = !!item && charges(item.id) < utilityCapacity(item.id);
    const key = `${loot.id}|${utilityCooling}|${hud.weapon}|${supplies[loot.catalogId ?? ''] ?? 0}|${carriedGuns().map(gun => `${gun.reserve}/${gun.room}`).join()}|${fieldProfile.plate}|${hud.armor}|${fieldProfile.guns.map(gun => gun.variant).join()}|${fieldProfile.carry?.main}/${fieldProfile.carry?.extra}`;
    if (key !== cardKey || !lastCard) {
      cardKey = key;
      lastCard = lootCard(loot, {
        weapons: specs, belt: supplies, utilityCooling, carried: carriedGuns(), inHand: hud.weapon, plate: itemById(fieldProfile.plate), armor: hud.armor, variantOf: family => fieldProfile.guns[family]?.variant ?? '',
        replaces: putDownFor,
        variantSpec: item => {
          if (item.family === undefined) return null;
          const next = copyProfile(fieldProfile); next.owned = [...new Set([...next.owned, item.id])]; next.guns[item.family].variant = item.id;
          return resolveLoadout(next).weapons[item.family] ?? null;
        },
      });
    }
    return lastCard;
  }
  function interactLoot(action: ArmorPickupAction = 'collect') {
    if (matchDrops) {
      if (action === 'collect' && hud.phase === 'playing' && hud.arenaSelf?.alive && !vehicles.active && focusedLoot && !supplyUse && !grenadeHeld) {
        if (focusedLoot.kind === 'armor') arenaRuntime?.pickupArmor(focusedLoot.id);
        else arenaRuntime?.pickupWeapon(focusedLoot.id);
      }
      return;
    }
    if (!expedition || hud.phase !== 'playing' || !hud.arenaSelf?.alive || vehicles.active || !arenaRuntime || travelPending) return;
    const target = (focusedLoot && hud.fieldLoot.some(item => item.id === focusedLoot!.id) ? focusedLoot : null) ?? (pilotEnabled ? reachableLoot : null);
    if (!target) return;
    const item = target.catalogId ? itemById(target.catalogId) : undefined;
    if ((target.kind === 'weapon' && (!item || item.category !== 'weapon' || !validWeaponIndex(item.family))) || (target.kind === 'armor' && item?.category !== 'plate')) return;
    if (action === 'swap' && target.kind !== 'armor') return;
    if (target.kind === 'weapon' && item?.family !== undefined && equipment.carriedFamilies.includes(item.family) && fieldProfile.guns[item.family].variant === item.id && !reserveRoom(loadout[item.family])) { hud.lootNotice = 'Rig pouches full. Magazine stays here.'; lootNoticeTime = 3; publish(); return; }
    const armorResult = target.kind === 'armor' && item ? armorPickup(hud.armor, itemById(fieldProfile.plate), item, action) : null;
    if (armorResult?.blocked) { pickupSound('combat-denied'); hud.lootNotice = `${armorResult.blocked}. ${target.name} stays here.`; lootNoticeTime = 3; publish(); return; }
    // Loose rounds go into the calibre pool shared by matching carried guns.
    if (target.kind === 'ammo') {
      ammoPlacementSource = 'pickup';
      const gun = ammoTarget(target.caliberMm, carriedGuns(), hud.weapon);
      if (!gun) { pickupSound('combat-denied'); hud.lootNotice = `${ammoBlocked(target.caliberMm, carriedGuns(), hud.weapon)}. ${target.name} stay here.`; lootNoticeTime = 3; publish(); return; }
      const taken = expedition.loot.collect(expedition.zone, target.id, { ...position, y: vertical }); if (!taken) return;
      const added = addReserveRounds(loadout[gun.family], taken.amount); pickupSound('combat-pickup-ammo');
      hud.lootNotice = `+${added / specs[gun.family].capacity} compatible magazines · ${specs[gun.family].caliberMm} mm · ${spareMagazines(loadout[gun.family])} spare`;
      comms.add('system', 'Supplies', hud.lootNotice); radioCall('pickup');
      markers?.remove(taken.id); hud.fieldLoot = expedition.loot.remaining(expedition.zone); lootNoticeTime = 3;
      updateExpeditionPrompts(); canvas.focus({ preventScroll: true }); publish();
      return;
    }
    // Supplies go on the belt, to be used when they are wanted rather than where they lay.
    if (target.kind === 'medical') {
      if (item?.category !== 'consumable') return;
      const channel = utilityChannel(item);
      if (pendingUtility.has(item.id)) return;
      const pickup = utilityPickup(supplies, item.id, charges(item.id) < utilityCapacity(item.id));
      if (pickup === 'ready') {
        hud.lootNotice = `Already fully charged · ${target.name} stays here.`; lootNoticeTime = 3; publish(); return;
      }
      const taken = expedition.loot.collect(expedition.zone, target.id, { ...position, y: vertical }); if (!taken) return;
      if (pickup === 'recharge') {
        readyAt[item.id] = restoreUtility(item.id, fullAt(item.id), hud.elapsed);
        clearedHostTimers[item.id] = hud.arenaSelf?.utilityReadyAt?.[item.id] ?? 0;
        arenaRuntime.setFieldSupplies(supplies, item.id);
        hud.lootNotice = `${item.name} · +1 charge · ${charges(item.id)} of ${utilityCapacity(item.id)} ready`;
      } else {
        looted[item.id] = supplies[item.id] = 1;
        arenaRuntime.setFieldSupplies(supplies);
        const slot = utilitySlot(utilityKind(item) ?? '');
        if (slot && !pickUtility(beltSelected, supplies)) beltSelected = slot.kind;
        hud.lootNotice = `${item.name} unlocked for this match · ${channel === 'combat' ? 'G combat' : channel === 'reserve' ? 'Automatic ammo reserve' : 'F recovery'}`;
      }
      pickupHands.start(item);
      pickupSound(item.supplyType === 'food' ? 'combat-pickup-food' : 'combat-pickup-item');
      comms.add('system', 'Supplies', hud.lootNotice); radioCall('pickup');
      markers?.remove(taken.id); hud.fieldLoot = expedition.loot.remaining(expedition.zone); lootNoticeTime = 3;
      updateExpeditionPrompts(); canvas.focus({ preventScroll: true }); publish();
      return;
    }
    const collected = expedition.loot.collect(expedition.zone, target.id, { ...position, y: vertical }); if (!collected) return;
    if (collected.kind === 'weapon' && item && validWeaponIndex(item.family)) {
      pickupSound('combat-pickup-weapon');
      const family = item.family, changed = fieldProfile.guns[family].variant !== item.id, wasCarried = equipment.carriedFamilies.includes(family);
      const previousSpecs = specs, previousCarry = equipment.carriedFamilies;
      const next = copyProfile(fieldProfile); next.owned = [...new Set([...next.owned, item.id])]; next.guns[family].variant = item.id;
      const slot = pickupSlot(currentLifeAccess(next), family, hud.weapon);
      if (slot !== 'sidearm') next.carry = { ...next.carry, [slot]: family };
      fieldProfile = next; equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true }); specs = equipment.weapons;
      if (!changed && wasCarried) addReserveRounds(loadout[family], specs[family].capacity);
      else {
        loadout = replacePooledWeapon(loadout, previousSpecs, previousCarry, specs, equipment.carriedFamilies, family);
      }
      arenaRuntime.updateLoadout(fieldProfile, supplies);
      undress.splice(0).forEach(dispose => dispose());
      weapons.forEach((model, i) => { undress.push(dressCarriedWeapon(model, specs[i])); weaponStyles[i] = effectStyleForWeapon(specs[i]); });
      effects.setStyles(weaponStyles, family);
      const equipsWeapon = changed || !wasCarried || family !== hud.weapon;
      switchWeapon(family, true);
      if (equipsWeapon && hud.weapon === family) pickupHands.start(item, specs[family]);
      expedition.onEquipment(copyProfile(fieldProfile));
      hud.lootNotice = !changed && wasCarried ? `+${specs[family].capacity} rounds for ${specs[family].name}.` : `${item.name} equipped for this expedition.`;
    } else if (collected.kind === 'armor' && item && armorResult) {
      pickupHands.start(item);
      pickupSound('combat-pickup-armor');
      if (armorResult.equip) {
        const next = copyProfile(fieldProfile); next.owned = [...new Set([...next.owned, item.id])]; next.plate = item.id;
        fieldProfile = next; equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true }); specs = equipment.weapons;
        arenaRuntime.updateLoadout(fieldProfile, supplies);
        expedition.onEquipment(copyProfile(fieldProfile));
      }
      arenaRuntime.setVitals({ armor: armorResult.armor }); hud.armor = armorResult.armor;
      hud.lootNotice = armorResult.equip ? `${item.name} equipped · ${Math.ceil(armorResult.armor)} armor.`
        : `+${Math.ceil(armorResult.restored)} armor · ${Math.ceil(armorResult.armor)} / ${equipment.armor} · kept ${equipment.plateName}.`;
    }
    comms.add('system', 'Supplies', hud.lootNotice); radioCall('pickup');
    markers?.remove(collected.id); hud.fieldLoot = expedition.loot.remaining(expedition.zone); lootNoticeTime = 4;
    updateExpeditionPrompts(); canvas.focus({ preventScroll: true }); publish();
  }
  function applyMatchArmor(receipt: MatchArmorPickup) {
    armorPickupSeen = receipt.serial;
    pickupHands.start(itemById(receipt.catalogId)!);
    if (receipt.plateId && fieldProfile.plate !== receipt.plateId) {
      const next = copyProfile(fieldProfile);
      next.owned = [...new Set([...next.owned, receipt.plateId])]; next.plate = receipt.plateId;
      fieldProfile = next; equipment = resolveLoadout(next, { deferRentalExpiry: true });
      options.onLoadout?.(equipment);
    }
    pickupSound('combat-pickup-armor');
    hud.lootNotice = `${itemById(receipt.catalogId)!.name} recovered · ${Math.ceil(hud.armor)} armor`; lootNoticeTime = 3;
    updateExpeditionPrompts();
  }
  /** The next gun of the ladder, or the one to start a life with: full, and in place of whatever was in hand. */
  function takeLadderGun(receipt: MatchWeaponPickup) {
    pickupSeen = receipt.serial;
    const item = itemById(receipt.catalogId)!, family = item.family!, step = ladderStep(hud.arenaSelf?.ladder), next = copyProfile(fieldProfile);
    next.owned = [...new Set([...next.owned, item.id])];
    next.guns.forEach((gun, i) => { gun.variant = receipt.variants[i]; });
    // The kit's own two guns stay in the profile for the match's end; only the ladder's is carried.
    fieldProfile = next; equipment = { ...resolveLoadout(next, { deferRentalExpiry: true }), carriedFamilies: [family] }; specs = equipment.weapons;
    loadout = createPooledLoadout(specs, equipment.carriedFamilies);
    weaponSwitch = null; stopInspect(); reloadAudio.clear(); supplyUse = null;
    burstLeft = 0; pullBuffer = 0; ads = touchAim = false; resetWeaponRecoil();
    wearEquipment(); options.onLoadout?.(equipment);
    knifeOut = !!step.knife && knifeAllowed();
    if (step.knife) pickupHands.cancel(); else pickupHands.start(item, specs[family]);
    pickupSound('combat-pickup-weapon');
    hud.lootNotice = step.knife ? 'Knife only · one kill wins it' : `${LADDER_STEPS.indexOf(step) + 1} of ${LADDER_STEPS.length} · ${item.name}`; lootNoticeTime = 3;
    updateExpeditionPrompts();
  }
  function applyMatchPickup(receipt: MatchWeaponPickup) {
    if (receipt.ladder) { takeLadderGun(receipt); return; }
    pickupSeen = receipt.serial;
    const previousSpecs = specs, previousCarry = equipment.carriedFamilies;
    const next = copyProfile(fieldProfile), physical = physicalWeaponFamilies(receipt.carried), family = itemById(receipt.catalogId)!.family!;
    next.owned = [...new Set([...next.owned, ...receipt.carried.map(i => receipt.variants[i])])];
    next.guns.forEach((gun, i) => { gun.variant = receipt.variants[i]; });
    next.carry = { main: physical.find(f => f !== 2)!, extra: physical.filter(f => f !== 2)[1] ?? null };
    fieldProfile = next; equipment = resolveLoadout(next, { deferRentalExpiry: true }); specs = equipment.weapons;
    const received = [family, ...physical.filter(i => i !== family && (!previousCarry.includes(i) || previousSpecs[i].equipment.variant !== receipt.variants[i]))];
    for (const [index, picked] of received.entries()) {
      loadout = replacePooledWeapon(loadout, index ? specs : previousSpecs, index ? equipment.carriedFamilies : previousCarry, specs, equipment.carriedFamilies, picked);
      if (receipt.central && picked === family) {
        packCentralCrateMagazines(loadout, picked);
      } else {
        addReserveRounds(loadout[picked], specs[picked].reserve);
        const launcher = launcherOf(picked);
        if (launcher !== undefined) addReserveRounds(loadout[launcher], specs[launcher].reserve);
      }
    }
    // Equipping a pickup must preserve held movement, stance and momentum.
    weaponSwitch = null; stopInspect(); reloadAudio.clear(); supplyUse = null;
    burstLeft = 0; resetWeaponRecoil();
    undress.splice(0).forEach(dispose => dispose());
    weapons.forEach((model, i) => { undress.push(dressCarriedWeapon(model, specs[i])); model.visible = i === family; weaponStyles[i] = effectStyleForWeapon(specs[i]); });
    hud.weapon = family;
    if (!receipt.central) pickupHands.start(itemById(receipt.catalogId)!, specs[family]);
    else pickupHands.cancel();
    effects.attachMuzzle(muzzleSocket(weapons[family], FPS_WEAPONS[family].id)); effects.setStyles(weaponStyles, family);
    options.onLoadout?.(equipment);
    pickupSound('combat-pickup-weapon'); hud.lootNotice = `${itemById(receipt.catalogId)!.name} equipped · ammo included`; lootNoticeTime = 3;
    updateExpeditionPrompts();
  }
  function interactNpc() {
    if (!expedition || hud.phase !== 'playing' || !hud.arenaSelf?.alive || vehicles.active || !arenaRuntime || travelPending || !atStreetLevel()) return;
    const npc = nearestNpc(npcs, position); if (!npc) return;
    if (npc.interaction.kind === 'dialogue') {
      if (!npc.interaction.lines.length) return;
      const index = dialogueProgress.get(npc.id) ?? 0;
      const line = npc.interaction.lines[index % npc.interaction.lines.length];
      dialogueProgress.set(npc.id, index + 1);
      hud.lootNotice = `${npc.name}: ${line}`; lootNoticeTime = 6; markers?.react(npc.id, index % 3 === 2 ? 'point' : 'talk', 3.2);
      comms.add('system', npc.name, line);
      canvas.focus({ preventScroll: true }); publish(); return;
    }
    const result = expedition.onVendorPurchase(npc.interaction.catalogId, npc.interaction.price);
    if (result.purchased) {
      // Keep expedition-only weapons and armor while adopting the persistent
      // wallet, inventory and newly selected quick item from the purchase.
      fieldProfile = { ...fieldProfile, credits: result.profile.credits, tokens: result.profile.tokens,
        rentals: { ...fieldProfile.rentals, [npc.interaction.catalogId]: result.profile.rentals[npc.interaction.catalogId] },
        stowedSupplies: result.profile.stowedSupplies, utilityChoices: result.profile.utilityChoices, quickItem: result.profile.quickItem };
      equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true }); supplies = withLooted(equipment.supplies);
      respawnProfile = { ...respawnProfile, rentals: result.profile.rentals, stowedSupplies: result.profile.stowedSupplies, utilityChoices: result.profile.utilityChoices };
      if (itemById(npc.interaction.catalogId)?.grenade) grenadeChoice = npc.interaction.catalogId;
      else if (!itemById(npc.interaction.catalogId)?.effect?.reserve) recoveryChoice = npc.interaction.catalogId;
      arenaRuntime.updateLoadout(fieldProfile, supplies);
      beltSelected = utilityKind(itemById(npc.interaction.catalogId)) ?? beltSelected;
      hud.credits = fieldProfile.credits; hud.tokens = fieldProfile.tokens;
      expedition.onEquipment(copyProfile(fieldProfile));
    }
    if (result.purchased) pickupSound('combat-pickup-buy');
    hud.lootNotice = result.message; lootNoticeTime = 4; markers?.react(npc.id, result.purchased ? 'offer' : 'talk', 2.4);
    comms.add('system', npc.name, result.message);
    updateExpeditionPrompts(); canvas.focus({ preventScroll: true }); publish();
  }
  /** What a way out says to someone standing at it. Only one that waits for T names the key. */
  function gatewayPrompt(gateway: ReturnType<typeof findWorldGateway>) { return gateway ? `${gateway.border ? '' : 'T · '}${worldGatewayAction(gateway)}` : ''; }
  function travelZone() {
    if (!(expedition || rangeTravel) || travelPending || hud.phase !== 'playing' || !hud.arenaSelf?.alive || vehicles.active || !atStreetLevel()) return;
    const gateway = findWorldGateway(region, position); if (!gateway) return;
    if (gateway.border) return; // Walk through the boundary; T cannot shortcut it.
    const transition = resolveWorldTransition(region, gateway.id, position); if (!transition) return;
    commitTravel(transition, false, gateway.kind === 'ferry');
  }
  /** A vehicle crossing waiting on a hosted simulation's answer about its crew. */
  let heldCrossing: WorldTransition | null = null;
  /** The worker hosting this district's simulation stopped; the district is reloaded with the simulation on this thread. */
  let simulationLost = false;
  function recoverSimulation() {
    if (!simulationLost || travelPending || disposed || hud.phase === 'loading') return;
    // A match has no checkpoint to come back to: it starts again, at once.
    if (!expedition) { simulationLost = false; if (options.onSimulationLost) { travelPending = true; if (document.pointerLockElement === canvas) document.exitPointerLock(); options.onSimulationLost(); } return; }
    if (hud.phase === 'paused') return;
    simulationLost = false;
    // Alive and in play: come back where the player stands, carrying what they carry. Otherwise the district starts as it was entered.
    if (hud.phase === 'playing' && hud.health > 0) commitTravel({ gatewayId: 'simulation-recovery', from: expedition.zone, to: expedition.zone, spawn: { x: position.x, z: position.z, yaw, pitch } }, true, false, true);
    else { travelPending = true; expedition.onTravel({ gatewayId: 'simulation-recovery', from: expedition.zone, to: expedition.zone, spawn: expedition.spawn! }, expedition.checkpoint!); }
  }
  function commitTravel(transition: WorldTransition, physical = false, ferry = false, recovery = false) {
    const travel = expedition ?? rangeTravel;
    if (!travel || travelPending || hud.phase !== 'playing' || hud.health <= 0) return;
    if (heldCrossing) { /* Said when it was first asked. */ }
    else if (recovery) comms.add('system', 'Simulation', 'Background simulation stopped. The district restarted without it.');
    else comms.add('system', 'Travel', ferry ? `Taking the bumboat to ${getWorldZone(transition.to).name}.` : `Moving to ${getWorldZone(transition.to).name}.`);
    if (!recovery && !heldCrossing && hud.arena?.proxies?.operation?.cargo==='carried') comms.add('system','Proxy cargo','Cargo forfeited on leaving the district. Personal favor is retained.');
    stopReload();
    const checkpoint: FpsCheckpoint = { ...(hud.secondWind ? { secondWind: { ...hud.secondWind } } : {}), horse: horse && { ...horse }, comms: comms.snapshot(), pilot: pilotEnabled, pilotStrategy: strategyMode === 'streamer' ? 'local' : strategyMode, encikVoice: hud.encikVoice, vision: visionState.on, utilityCooldowns: Object.fromEntries(Object.keys(supplies).flatMap(id => fullAt(id) > hud.elapsed ? [[id, fullAt(id) - hud.elapsed]] : [])), fieldSupplies: { ...looted }, health: hud.health, armor: hud.armor, weapon: hud.weapon, magazineInventory: loadout[equipment.carriedFamilies[0]]?.magazineInventory, ammunition: loadout.map(state => ({ ...state, magazineInventory: undefined, reserveMagazine: undefined, cooldown: 0, reloadRemaining: 0 })) };
    checkpoint.maidTravelSeconds = maid?.travelSeconds(playerFeet()) ?? maidArrivalSeconds;
    checkpoint.vehicleDepartures = structuredClone((expedition?.checkpoint ?? rangeTravel?.checkpoint)?.vehicleDepartures ?? {});
    if (physical && vehicles.mounted && !recovery) {
      const source = { ...vehicles.mounted };
      const state = { ...source, x: transition.spawn.x, y: source.y + borderRise(transition.gatewayId), z: transition.spawn.z };
      const crew = arenaRuntime?.vehicleTravel(region);
      // A simulation on another thread has not said yet who crosses: hold the crossing and ask again next frame.
      if (arenaRuntime && crew === undefined) { heldCrossing = transition; return; }
      heldCrossing = null;
      if (arenaRuntime && !crew) { vehicles.setNotice('The whole crew must be ready to cross.'); return; }
      if (crew) { crew.vehicle.x = state.x; crew.vehicle.y = state.y; crew.vehicle.z = state.z; }
      checkpoint.vehicleTravel = { state, seat: vehicles.seat ?? 0, view: vehicleView, ...(crew ? { crew } : {}) };
      const departed = checkpoint.vehicleDepartures[region] ?? { kinds: [], crew: [] };
      checkpoint.vehicleDepartures[region] = { kinds: [...new Set([...departed.kinds, state.kind])], crew: [...new Set([...departed.crew, ...(crew?.sourceCrewIds ?? [])])] };
      const arrival = checkpoint.vehicleDepartures[transition.to];
      if (arrival) arrival.kinds = arrival.kinds.filter(kind => kind !== state.kind);
      arenaRuntime?.detachVehicle();
    }
    if (rangeTravel) checkpoint.rangeSupplies = { ...supplies };
    if (physical) checkpoint.continuation = { inputMode, keys: [...keys].filter(key => ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'c', 'control'].includes(key)), muted: hud.muted, stick: moveStick ? { ...moveStick } : null };
    travelPending = true;
    if (!physical) pause();
    travel.onTravel(transition, checkpoint);
  }
  function jump() {
    if (mountedHorse()) return;
    if(merlionOperating())return;
    if (swimming()) return;
    if (arenaConditionModifiers(conditions).frozen) return; if (hud.phase === 'playing' && hud.arenaSelf?.alive) { canvas.focus({ preventScroll: true }); if (!vehicles.active && (slide.active || stance() === 'stand')) bufferJump(bodyMotion); } }
  function setInput(key: string, held: boolean) {
    if (key === 'look') { if (!held) lookAt.release(); else if (hud.canLookAt && canTurnToAlert()) { ads = false; touchAim = false; lookAt.press({ yaw, pitch }); } return; }
    if (mountedHorse() && held && ['z', 'control', 'c'].includes(key)) return;
    if (held && (hud.proxyMenu || hud.mapExpanded && !mapMovementKeys.has(key))) return;
    if (hud.phase !== 'playing' || !hud.arenaSelf?.alive) return;
    if (merlionOperating() && key !== 'fire') return;
    if (key === 'reserve-transfer') {
      if (!held) cancelCarrierTransfer();
      else if (carrierCanTransfer()) { stopInspect(); ads = touchAim = false; reserveTransferHeld = true; reserveTransferWeapon = hud.weapon; }
      publish(); return;
    }
    if (key === 'k') { if (held) inspectWeapon(); return; }
    if (key === 'v') { if (vehicles.active) { if (held) switchVehicleSeat(); } else pressKnife(held); return; }
    if (key === 'z') { if (held && !vehicles.active && !mantle.active && grounded()) {
      letGo();
      sprintStands = false;
      // Going prone out of a sprint is a dive: the run carries on through the air and lands flat.
      // Like the slide, it takes a real run: a sprint held against a wall just lies down.
      if (!prone && wasSprinting && !slide.active && Math.hypot(bodyMotion.x, bodyMotion.z) > INFANTRY_SPEED.sprint * movement().movement * SLIDE_ENTRY_SHARE) { const thrown = startDive(dive, bodyMotion.x, bodyMotion.z, gradeAlong(bodyMotion.x, bodyMotion.z)); velocityY = thrown.lift; bodyMotion.x = thrown.x; bodyMotion.z = thrown.z; handsSound('world-jump', 0); }
      if (!prone || footMovement.canOccupy(position.x, vertical, position.z, .38, 1.8)) prone = !prone; keyboardCrouch.clear(); keys.delete('c'); publish(); } return; }
    if (held && !vehicles.active && (key === 'c' || key === 'control') && footMovement.canOccupy(position.x, vertical, position.z, .38, 1.2)) prone = false;
    // Letting the touch latch go is the second press of crouch: it stands up out of the slide.
    if (key === 'c' && !held && keys.has('c')) endSlide(slide);
    if (key === 'fire') pullTrigger(held);
    else if (held) keys.add(key); else keys.delete(key);
  }
  /** A fresh press is a new pull, buffered until it fires or `TRIGGER_BUFFER` runs out. */
  function pullTrigger(held: boolean) {
    // Shooting comes first: the view goes back to where the gun was.
    if (held) lookAt.release();
    if (hud.streakPlacement) { if (held) confirmStreak(); trigger = false; burstLeft = 0; pullBuffer = 0; return; }
    if ((hud.mapExpanded || wheel || recoveryPicker || grenadePicker) && held) return;
    if (grenadeHeld) {
      if (hud.phase !== 'playing' || hud.proxyMenu || arenaConditionModifiers(conditions).frozen) return;
      grenadeFireHeld = held;
      if (held && grenadeHeld.ready >= GRENADE_READY_SECONDS) grenadeHeld.pinned = true;
      else if (!held && grenadeHeld.pinned) swingGrenade();
      trigger = false; burstLeft = 0; pullBuffer = 0; return;
    }
    if (arenaConditionModifiers(conditions).frozen) return;
    if (held) { pickupHands.cancel(); stopInspect(); }
    if (held && !trigger) { dryFireSpent = false; triggerSpent = false; pullBuffer = TRIGGER_BUFFER; }
    trigger = held; if (!held) triggerSpent = false;
  }
  /** Analog movement from the left thumb stick; a null or centred stick hands control back to the keys. */
  function setMoveAxis(stick: StickVector | null) {
    if (hud.proxyMenu && stick) return;
    if (resumeCrossing && hud.phase === 'loading') { crossingStick = stick && stick.magnitude > 0 ? { ...stick } : null; return; }
    if (hud.phase !== 'playing' || !hud.arenaSelf?.alive) { moveStick = null; return; }
    moveStick = stick && stick.magnitude > 0 ? stick : null;
  }
  /**
   * Keys a mounted vehicle should see. The vehicle model reads a held-key set,
   * so the stick is translated into one rather than that model growing a second
   * input path; held keys stay in the set beside it. Full forward deflection
   * reads as shift, which is the run on foot and the rotor boost in the air.
   */
  function drivingKeys(): ReadonlySet<string> {
    if (!moveStick) return keys;
    mountedKeys.clear();
    for (const key of keys) mountedKeys.add(key);
    for (const key of stickKeys(moveStick)) mountedKeys.add(key);
    return mountedKeys;
  }
  /**
   * Relative look travel, in the same pixels a mouse would have moved. The fire
   * button forwards its own drag through here, so a thumb can hold the trigger
   * and correct its aim at the same time without a second finger.
   */
  function lookBy(dx: number, dy: number) {
    if (pilotEnabled || hud.phase !== 'playing') return;
    const travel = dragLook(dx, dy);
    look(travel.dx, travel.dy, true);
  }
  /**
   * The controller's right stick, already in mouse pixels for this frame. It
   * points at a wheel or picker while one is open, as the mouse does, and is
   * helped by the aim assist, as the thumb is.
   */
  let padLookAt = -Infinity;
  function padLook(dx: number, dy: number) {
    if (pilotEnabled || hud.phase !== 'playing') return;
    if (wheel) pointCalloutWheel(dx, dy); else if (grenadePicker) pointGrenadePicker(dx, dy); else if (recoveryPicker) pointRecoveryPicker(dx, dy);
    else { padLookAt = performance.now(); look(dx, dy, true); }
  }
  /** The left trigger: sights up while it is held, like the right mouse button. */
  function setAimHeld(held: boolean) {
    if (pilotEnabled || hud.phase !== 'playing' || hud.proxyMenu) { ads = false; return; }
    if (held && !ads) stopInspect();
    ads = held;
  }
  /** A controller button standing in for a key, so both share one set of rules (holds, wheels, the map). */
  function pressKey(code: string, down: boolean) {
    const key = code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code;
    canvas.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key, bubbles: true, cancelable: true }));
  }
  /** What the hands feel. A mouse has no motor; a controller always does, and a phone only while it is the input. */
  function feel(kind: Parameters<typeof haptic>[0], strength = 1) {
    if (pilotEnabled || inputMode === 'mouse' && !isGamepadActive()) return;
    haptic(kind, strength, inputMode === 'touch');
  }
  function feelDamage(lost: number, blast: boolean | undefined, alive: boolean) {
    if (!alive) feel('death'); else if (lost > 0) feel(blast ? 'blast' : 'damage', Math.min(1, lost / Math.max(1, hud.maxHealth) * 2.5));
  }
  /** Opens the whole-district map over the scene, or folds it back into the corner. */
  function toggleObjectiveHints() {
    if (!expedition || hud.phase !== 'playing' || hud.arenaSelf?.alive === false) return;
    hud.objectiveHints = !hud.objectiveHints; canvas.focus({ preventScroll: true }); publish();
  }
  function toggleMap() {
    if (hud.phase === 'playing') playMenuSound('hover');
    if (hud.phase !== 'playing') return;
    hud.mapExpanded = !hud.mapExpanded;
    const posture = { prone, crouch: crouchRequested() };
    const heldMovement = [...keys].filter(key => mapMovementKeys.has(key));
    const heldStick = moveStick;
    clearInput(); restoreMapStance(posture); wheel = null; hud.calloutWheel = null; hud.proxyMenu = false;
    if (hud.mapExpanded) {
      for (const key of heldMovement) keys.add(key);
      moveStick = heldStick;
    }
    if (hud.mapExpanded) {
      mapCaptureUntil = 0; mapReturnStance = null;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    } else {
      canvas.focus({ preventScroll: true });
      if (!pilotEnabled && inputMode === 'mouse' && document.pointerLockElement !== canvas) recaptureAfterMap(posture);
    }
    publish();
  }
  /**
   * The console dropping over a round is not a pause either: play carries on
   * with the controls let go and the mouse free, and the mouse comes back the
   * way it does after the map when the console goes away. Outside a round
   * there is nothing to hold.
   */
  function holdForConsole(held: boolean) {
    if (disposed || held === consoleHeld) return;
    if (!['playing', 'deploying'].includes(hud.phase)) { consoleHeld = false; return; }
    consoleHeld = held;
    const posture = { prone, crouch: crouchRequested() };
    if (held) {
      // The console swallows key-ups, so nothing may stay held under it.
      clearInput(); restoreMapStance(posture); wheel = null; hud.calloutWheel = null; recoveryPicker = null; hud.recoveryPicker = null;
      mapCaptureUntil = 0; mapReturnStance = null;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    } else if (!hud.mapExpanded && !hud.proxyMenu && !pilotEnabled && inputMode === 'mouse' && document.pointerLockElement !== canvas && (!expedition || hud.arenaSelf?.alive !== false)) recaptureAfterMap(posture);
    publish();
  }
  /**
   * Closing the map is not a pause: the match never stopped, so play carries on
   * while the mouse comes back. Denial, or no answer, leaves a working Resume button.
   */
  function recaptureAfterMap(posture: { prone: boolean; crouch: boolean }) {
    mapReturnStance = posture; mapCaptureUntil = performance.now() + MAP_CAPTURE_GRACE_MS;
    capturePromisePending = true;
    void requestFpsPointerLock(canvas, () => !disposed, getRawMouse()).catch(() => {
      if (!mapCaptureUntil) return;
      pause(); captureFailed();
    }).finally(() => { capturePromisePending = false; });
  }
  /**
   * The laser's beam and dot and the torch, from the emitters on the weapon in
   * hand. The viewmodel is drawn in camera space, so an emitter's place there
   * goes through the camera to reach the world, and so does the way it points.
   * Each is sighted from the eye along the gun's own direction, less the angle
   * it is carried at (`carryZero`): a gun held at rest puts the dot where the
   * crosshair is, which is where the round goes, and one turned aside by a
   * reload, an inspection or a sprint takes it along.
   */
  function updateRail(active: boolean, nightVision = false) {
    const model = weapons[hud.weapon], spec = specs[hud.weapon];
    const emitters = railEmitters(model, spec);
    const devices = fittedWeaponDevices(weaponDevices, spec?.accessories);
    const enabled = active && !supplyUse;
    const laserOn = enabled && devices.laser, lightOn = enabled && devices.light;
    if (emitters.lens) emitters.lens.material.emissiveIntensity = devices.light && emitters.light ? 2.4 : 0;
    canvas.dataset.rail = spec?.accessories?.rail ? `${spec.accessories.rail}:${laserOn || lightOn ? 'on' : 'off'}` : '';
    canvas.dataset.railLaser = String(laserOn); canvas.dataset.railLight = String(lightOn);
    laserLive = false;
    if ((!laserOn && !lightOn) || (!emitters.laser && !emitters.light)) { railEffects.update({ camera }); return; }
    let laser: Parameters<typeof railEffects.update>[0]['laser'];
    if (emitters.laser && laserOn) {
      emitters.laser.updateWorldMatrix(true, false);
      camera.localToWorld(emitters.laser.getWorldPosition(railFrom));
      laserRay.set(camera.position, railDeviceAim(emitters.laser, camera, railForward, carryZero)); laserRay.near = .05; laserRay.far = 150;
      const hit = stopAtWater(visibleHits(laserRay, gameplayCandidates(), 1))[0];
      railTo.copy(hit?.point ?? laserRay.ray.at(150, railTo));
      laser = { from: railFrom, to: railTo, hit: !!hit }; laserLive = true;
    }
    let light: Parameters<typeof railEffects.update>[0]['light'];
    if (emitters.light && lightOn) {
      emitters.light.updateWorldMatrix(true, false);
      light = { from: camera.localToWorld(emitters.light.getWorldPosition(railLight)), direction: railDeviceAim(emitters.light, camera, railLightForward, carryZero) };
    }
    railEffects.update({ camera, laser, light, nightVision, dark: atmosphere.light.lighting.shift });
  }
  function railHud(): Pick<FpsHud, 'rail' | 'secondSight' | 'canted' | 'scopeZoom'> {
    const accessories = specs[hud.weapon]?.accessories;
    const devices = fittedWeaponDevices(weaponDevices, accessories);
    return { scopeZoom: scopeZoom.read(specs[hud.weapon]), rail: accessories?.rail ? { kind: accessories.rail, on: devices.laser || devices.light, laserOn: devices.laser, lightOn: devices.light } : null, secondSight: secondSight(specs[hud.weapon]), canted: cantWanted };
  }
  function visionHud(): FpsHud['vision'] {
    const worn = equipment.vision; if (!worn) return null;
    return { name: worn.name, kind: worn.spec.kind, generation: worn.spec.generation, iff: !!worn.spec.iff, iffOnly: iffOnly(worn.spec, visionState), on: visionState.on, palette: activePalette(visionState, worn.spec),
      palettes: visionViews(worn.spec), warm: visionState.warm, calibrating: visionState.calibrating > 0,
      overload: visionState.on && visionState.glare > .05 && visionOverload(worn.spec, atmosphere.light.lighting.shift, blackout) > 0, tripped: visionState.tripped };
  }
  /** N: the worn device on or off. J: the next thermal palette. The touch button walks both (see vision-devices). */
  function useVision(step: 'toggle' | 'palette' | 'button') {
    const spec = equipment.vision?.spec;
    if (!spec || hud.phase !== 'playing') return;
    const was = visionState.on;
    const changed = step === 'toggle' ? (toggleVision(visionState, spec), true) : step === 'palette' ? cycleVisionPalette(visionState, spec) : stepVisionButton(visionState, spec) || was !== visionState.on;
    if (!changed) return;
    visionSound(visionState.on && !was ? 'on' : !visionState.on ? 'off' : 'palette', spec);
    publish();
  }
  /** The touch control switches fitted devices together; PC B/L switches each emitter. */
  function canAdjustScopeZoom() {
    return hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false && !pilotEnabled
      && !hud.mapExpanded && !hud.proxyMenu && !wheel && !recoveryPicker && !grenadePicker && !grenadeHeld
      && !supplyUse && inspectElapsed === null && !swimming() && (!vehicles.active || vehicles.canUseFirearm)
      && loadout[hud.weapon].reloadRemaining <= 0 && !!scopeZoom.read(specs[hud.weapon]);
  }
  function adjustScopeZoom(direction: number) {
    if (!canAdjustScopeZoom() || !scopeZoom.step(specs[hud.weapon], direction)) return;
    handsSound('world-scope-click', .05);
    canvas.focus({ preventScroll: true }); publish();
  }
  function toggleRail() {
    if (hud.phase !== 'playing' || !toggleWeaponRail(weaponDevices, specs[hud.weapon].accessories)) return;
    handsSound('world-switch-click', .1);
    publish();
  }
  function toggleDevice(device: 'laser' | 'light') {
    if (hud.phase !== 'playing' || !toggleWeaponDevice(weaponDevices, specs[hud.weapon].accessories, device)) return;
    handsSound('world-switch-click', .1);
    publish();
  }
  function toggleKeyboardCrouch() {
    if (mountedHorse()) return;
    if (hud.phase !== 'playing' || vehicles.active || hud.arenaSelf?.alive === false) return;
    if (prone) {
      if (!footMovement.canOccupy(position.x, vertical, position.z, .38, 1.2)) return;
      prone = false; keyboardCrouch.clear();
    }
    // A second press stands up out of a slide.
    endSlide(slide);
    sprintStands = false; keyboardCrouch.toggle(); publish();
  }
  function interactFacility() {
    if (!expedition || hud.phase !== 'playing' || !hud.arenaSelf?.alive || vehicles.active || !hud.facilityPrompt || !hud.facility) return;
    arenaRuntime?.facilityAction(hud.facility.id);
  }
  function openProxyMenu() {
    if (!hud.proxyReach || hud.phase!=='playing' || grenadeHeld?.pinned) return;
    if (hud.proxyMenu) { closeProxyMenu(); return; }
    const posture={prone,crouch:crouchRequested()};
    clearInput(); wheel=null; hud.calloutWheel=null; recoveryPicker=null; hud.recoveryPicker=null;
    restoreMapStance(posture); hud.proxyMenu=true;
    if (document.pointerLockElement===canvas) document.exitPointerLock();
    publish();
  }
  function closeProxyMenu(resumeCapture=true) {
    if (!hud.proxyMenu) return;
    hud.proxyMenu=false;
    if (hud.phase==='playing' && hud.arenaSelf?.alive && !pilotEnabled && inputMode==='mouse' && document.pointerLockElement!==canvas) {
      // Capture needs the close/choice gesture. If denied, the normal Resume button remains usable.
      mapReturnStance={prone,crouch:crouchRequested()};
      pause(); if (resumeCapture) start(); return;
    }
    canvas.focus({preventScroll:true}); publish();
  }
  function chooseProxyAction(action: ProxyAction) {
    if (!expedition || !arenaRuntime || hud.phase!=='playing' || hud.arenaSelf?.alive!==true) return false;
    const rewardId = hud.arena?.proxies?.operation?.weaponId;
    // The simulation's own answer decides: a hosted one gives it a moment after its provisional yes, and the weapon is kept only then.
    return arenaRuntime.proxyAction(action, accepted => {
      if (disposed) return;
      if (!accepted) { hud.lootNotice='Unable to transfer: approach the cargo or an operational friendly facility with room for support.'; lootNoticeTime=4; publish(); return; }
      const menuWasOpen=hud.proxyMenu;
      if (action==='keep') {
        const item=itemById(rewardId!)!, family=item.family!;
        const previousSpecs=specs, previousCarry=equipment.carriedFamilies;
        const next=recoverProxyWeapon(fieldProfile,item.id,hud.weapon);
        fieldProfile=next; equipment=resolveLoadout(next, { deferRentalExpiry: true }); specs=equipment.weapons;
        loadout=replacePooledWeapon(loadout,previousSpecs,previousCarry,specs,equipment.carriedFamilies,family);
        if (comesWithCargoKit(item.id) && supplyProxyMagazines(loadout, family)) { hud.lootNotice = 'Cargo kit: excess rifle spares exchanged for launcher magazines.'; lootNoticeTime = 5; }
        arenaRuntime?.updateLoadout(fieldProfile, supplies);
        undress.splice(0).forEach(dispose=>dispose()); weapons.forEach((model,index)=>undress.push(dressCarriedWeapon(model,specs[index])));
        weaponStyles[family] = effectStyleForWeapon(specs[family]);
        const launcher = launcherOf(family);
        if (launcher !== undefined) weaponStyles[launcher] = effectStyleForWeapon(specs[launcher]);
        effects.setStyles(weaponStyles, family);
        switchWeapon(family); expedition.onEquipment(copyProfile(fieldProfile));
      }
      if (menuWasOpen) closeProxyMenu();
      else { canvas.focus({preventScroll:true}); publish(); }
    });
  }
  function merlionOperating() { return !!hud.arenaSelf?.alive && hud.arena?.merlion?.operator === hud.arenaSelf.id; }
  function merlionBlocked(player: WaterActor) {
    if (vehicles.active || player.vehicle || player.transport) return 'Disembark to use the controls';
    if (player.swimming) return 'Climb onto the deck at a gold ladder';
    if (player.prone) return 'Stand up to use the controls';
    if (arenaConditionModifiers(conditions).frozen) return 'Controls unavailable while frozen';
    if (grenadeHeld?.pinned) return 'Throw your grenade first';
    return '';
  }
  function merlionAction(action: MerlionAction) {
    const player = hud.arenaSelf, state = hud.arena?.merlion;
    if (hud.phase !== 'playing' || !player?.alive || !state || pilotEnabled) return;
    if (action !== 'leave' && merlionBlocked(player)) return;
    if (action === 'operate' && (state.operator || !nearMerlion(player, 'console'))) return;
    arenaRuntime?.merlionAction(action);
    if (action === 'operate') {
      endSupply(); grenadeHeld = null; actualAim = false; aimProgress = 0; stopReload();
    }
    // Shared controls reset movement on the confirmed operator transition.
    canvas.focus({preventScroll:true});
    publish();
  }
  function interactContext() {
    if (interactHorse()) return;
    if(merlionOperating()){merlionAction('leave');return;}
    const player = hud.arenaSelf;
    if(hud.arena?.merlion && player && !merlionBlocked(player)){
      if(nearMerlion(player,'console')){merlionAction('operate');return;}
      if(nearMerlion(player,'cache')){merlionAction('supply');return;}
    }
    if (hud.proxyReach) { openProxyMenu(); return; }
    if (hud.arena?.proxies?.operation?.cargo==='carried' && hud.facility && hud.facility.owner===PLAYER_FACTION && Math.hypot(hud.facility.x-position.x,hud.facility.z-position.z)<=4) { chooseProxyAction('deliver'); return; }
    if (focusedRack) { takeRangeWeapon(); return; }
    if (canResupply()) { resupplyRange(); return; }
    if (!vehicles.active && hud.facilityPrompt && !focusedLoot) { interactFacility(); return; }
    const npc = !!expedition && !vehicles.active && atStreetLevel() && !!nearestNpc(npcs, position);
    const target = fpsInteractionTarget(!!vehicles.active, (!!expedition || matchDrops) && !!focusedLoot, npc);
    if (target === 'loot') interactLoot();
    else if (target === 'npc') interactNpc();
    else if (interactShutter()) return;
    else if (!vehicles.hud(position).interact && carrierCanTransfer()) setInput('reserve-transfer', true);
    else interactVehicle();
  }
  /** X: to the gun's second sight and back: rolled over onto a dot beside the scope, or up to the open sights on top of it. */
  function toggleCant() {
    if (hud.phase !== 'playing' || vehicles.active && !vehicles.canUseFirearm || !secondSight(specs[hud.weapon])) return;
    cantWanted = !cantWanted; handsSound('world-aim', .05, .7); publish();
  }
  function toggleAim() {
    if(merlionOperating())return;
    if(swimming() && !swimmingCanFire(hud.weapon,carry.length())) return;
    if (pilotEnabled || hud.phase !== 'playing' || hud.arenaSelf?.alive === false || loadout[hud.weapon].reloadRemaining > 0) return;
    stopInspect(); touchAim = !touchAim; canvas.focus({ preventScroll: true }); publish();
  }
  function toggleVehicleView() {
    if (hud.phase !== 'playing' || !vehicles.active) return;
    vehicleView = firstPersonVehicle() ? 'third-person' : 'first-person';
    ads = touchAim = false; updateCameras(0, false, false); publish();
  }
  const mapMovementKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'c', 'z', 'control', ' ']);
  const keyboardKeys = ['[', ']', 'y', 'tab', 'w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'c', 'z', ' ', 'r', 'k', 'q', 'f', 'g', '1', '2', '3', '4', '5', '6', '7', '8', 'e', 'i', 'v', 'l', 'n', 't', 'm', 'h', 'j', 'u', 'b', 'x', 'control', 'escape'];
  const keydown = (event: KeyboardEvent) => {
    // Let go of by itself, Alt would hand the keyboard to the browser's menu.
    if (event.key === 'Alt' && hud.phase === 'playing' && document.pointerLockElement === canvas) event.preventDefault();
    const key = fpsControlKey(event);
    if (hud.mapExpanded && (!key || !mapMovementKeys.has(key))) return;
    if (hud.proxyMenu) return;
    if (resumeCrossing && hud.phase === 'loading') {
      if (key === 'escape') pause();
      else if (key && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'c', 'control'].includes(key)) crossingKeys.add(key);
      return;
    }
    if (hud.phase === 'deploying' && (key === 'escape' || key === ' ')) {
      event.preventDefault(); if (!event.repeat) { if (key === 'escape') pause(); else finishDeployment(); } return;
    }
    if (!key || hud.phase !== 'playing' || !keyboardKeys.includes(key)) return;
    event.preventDefault();
    if (key === 'y') { if (!event.repeat && !pilotEnabled) openCalloutWheel(); return; }
    // While the wheel is open, Tab turns its page and a number says that slot at once; moving keeps working.
    if (wheel && key === 'tab') { setCalloutPage(wheel.page + (event.shiftKey ? -1 : 1)); return; }
    if (wheel && /^[1-8]$/.test(key)) { const callout = CALLOUT_PAGES[wheel.page].callouts[Number(key) - 1]; if (callout && !event.repeat) sendCallout(callout.id); return; }
    if (hud.streakPlacement && key === 'escape') { cancelStreak(); return; }
    if (['4','5','6'].includes(key) && !wheel && !expedition && !onRange && options.arena) { if (!event.repeat) useStreak(Number(key) - 4); return; }
    if (key === 'tab') {
      if (!event.repeat && !event.ctrlKey && !expedition && !onRange && options.arena && hud.arenaConnected && !recoveryPicker && !grenadePicker) {
        hud.scoreboardHeld = true;
        publish();
      }
      return;
    }
    if (key === 'q') { if (!event.repeat) {if(merlionOperating())merlionAction('mist');else toggleAim();} return; }
    if (key === 'm') { if (!event.repeat) toggleMap(); return; }
    if (key === 'h') { if (!event.repeat) toggleObjectiveHints(); return; }
    if (key === 'escape') pause();
    else if (pilotEnabled) { pause(); hud.message = 'AI stopped. Click Resume to take control.'; publish(); }
    else if(merlionOperating()){if(key==='e'&&!event.repeat)merlionAction('leave');return;}
    else if (fpsKeyAction(key, !!vehicles.active)) {
      const action = fpsKeyAction(key, !!vehicles.active)!;
      if (action === 'crouch-hold') {
        if (!keyboardCrouch.holding) endSlide(slide);
        keyboardCrouch.hold(event.code || key, true); setInput('control', true);
      } else if (!event.repeat) {
        switch (action) {
          case 'interact': interactContext(); break;
          case 'vision': useVision('toggle'); break;
          case 'palette': useVision('palette'); break;
          case 'light': toggleDevice('light'); break;
          case 'laser': toggleDevice('laser'); break;
          case 'cant': toggleCant(); break;
          case 'scope-out': adjustScopeZoom(-1); break;
          case 'scope-in': adjustScopeZoom(1); break;
          case 'seat': setInput('v', true); break;
          case 'vehicle-camera': toggleVehicleView(); break;
          case 'crouch-toggle': toggleKeyboardCrouch(); break;
          case 'prone': setInput('z', true); break;
          case 'inspect': inspectWeapon(fpsInspectLook(event)); break;
          case 'weapon-mode': toggleWeaponMode(); break;
        }
      }
    }
    else if (key === 'i') { if (!event.repeat && focusedLoot?.kind === 'armor') interactLoot('swap'); }
    else if (key === 't') { if (!event.repeat) { if (hud.travelPrompt.startsWith('T · ')) travelZone(); else setInput('look', true); } }
    else if (key === 'r') reload();
    else if (key === 'f') { if (!event.repeat && !wheel && !grenadePicker && !recoveryPicker) recoveryKeyAt = performance.now(); }
    else if (key === 'g') { if (!event.repeat && !wheel && !grenadePicker && !recoveryPicker) grenadeKeyAt = performance.now(); }
    else if (/^[1-3]$/.test(key)) switchWeapon(physicalWeaponFamilies(equipment.carriedFamilies)[Number(key) - 1]);
    else if (key === ' ') { if (vehicles.active) keys.add(' '); else if (!event.repeat) jump(); }
    else {
      // A fresh sprint key asks a toggled crouch or a prone body to stand; one already held when C or Z went down does not.
      if (key === 'shift' && !event.repeat) sprintStands = keyboardCrouch.active || prone;
      keys.add(key);
    }
  };
  const pilotEscape = (event: KeyboardEvent) => { if (pilotEnabled && event.key === 'Escape') { event.preventDefault(); pause(); } };
  const keyup = (event: KeyboardEvent) => {
    const key = fpsControlKey(event, true); if (!key) return;
    if (key === 'e') cancelCarrierTransfer();
    if (key === 't') setInput('look', false);
    crossingKeys.delete(key);
    if (key === 'tab' && hud.scoreboardHeld) { hud.scoreboardHeld = false; publish(); }
    if (key === 'control') {
      keyboardCrouch.hold(event.code || key, false);
      if (!keyboardCrouch.holding) keys.delete(key);
    } else keys.delete(key);
    if (key === 'shift') sprintStands = false;
    if (key === 'g') releaseGrenadeKey();
    if (key === 'v') pressKnife(false);
    if (key === 'y') closeCalloutWheel(true);
    if (key === 'f') releaseRecoveryKey();
  };
  /** Map and callout scrolling keep priority over the scope's zoom ring, and that over cycling the carried guns. */
  const scrollWheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (overviewActive()) { event.preventDefault(); zoomDeployment(Math.exp(-event.deltaY * .0015)); return; }
    if (wheel) { event.preventDefault(); if (Math.abs(event.deltaY) > 4) setCalloutPage(wheel.page + Math.sign(event.deltaY)); return; }
    if (document.pointerLockElement !== canvas) return;
    if (actualAim) {
      if (!canAdjustScopeZoom()) return;
      event.preventDefault();
      const direction = scopeWheel(event.deltaY, event.deltaMode, performance.now());
      if (direction) adjustScopeZoom(direction);
      return;
    }
    // Off the sights the wheel walks the carried guns in their 1-3 order: down for the next, up for the last.
    if (hud.phase !== 'playing' || pilotEnabled || hud.mapExpanded || hud.proxyMenu || recoveryPicker || grenadePicker || grenadeHeld || supplyUse || merlionOperating()) return;
    event.preventDefault();
    const step = weaponWheel(event.deltaY, event.deltaMode, performance.now());
    const next = step ? cycleWeaponFamily(equipment.carriedFamilies, hud.weapon, -step) : undefined;
    if (next !== undefined) switchWeapon(next);
  };
  const pointerSource = (event: PointerEvent) => {
    lastPointerType = event.pointerType;
    if (overviewActive() && !overviewDrag) {
      const rect = canvas.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      const pin = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-deployment-id]') : null;
      overviewHovered = inside && event.pointerType === 'mouse' ? pin?.dataset.deploymentId ?? (event.target === canvas ? pickOverview(event) : null) : null;
      if (overviewHovered) { overviewCursor.x = overviewLook.x; overviewCursor.y = overviewLook.y; return; }
      const follow = inside && event.pointerType === 'mouse' && !motionPreference?.matches;
      overviewCursor.x = follow ? THREE.MathUtils.clamp((event.clientX - rect.left) / rect.width * 2 - 1, -1, 1) : 0;
      overviewCursor.y = follow ? THREE.MathUtils.clamp((event.clientY - rect.top) / rect.height * 2 - 1, -1, 1) : 0;
    }
    if (hud.phase === 'playing' && hud.arenaSelf?.alive !== false && !hud.mapExpanded && !hud.proxyMenu && inputMode === 'touch' && requiresFpsPointerLock(event.pointerType)) {
      inputMode = 'mouse'; pause();
      hud.message = 'Mouse detected. Click Resume to capture it; Escape opens the menu.'; publish();
    }
  };
  const canLook = () => hud.phase === 'playing' && !hud.proxyMenu && !hud.mapExpanded && !arenaConditionModifiers(conditions).frozen;
  /** Holding the look key turns the view to what the alert on screen is about. On foot only: a seat or a saddle has its own view. */
  const lookAt = createLookAt();
  const canTurnToAlert = () => canLook() && hud.arenaSelf?.alive === true && !vehicles.active && !mountedHorse() && !merlionOperating() && !pilotEnabled;
  function turnToAlert(dt: number) {
    const at = hud.canLookAt ? alertAt : null; lookAt.settle(dt, at !== null);
    if (!lookAt.active) return;
    if (!canTurnToAlert()) { lookAt.clear(); return; }
    const view = lookAt.step(dt, { yaw, pitch }, at && bearingTo(camera.position, { x: at.x, y: at.y ?? (world.bounds.groundHeight?.(at.x, at.z) ?? 0) + (at.up ?? 1.2), z: at.z }));
    if (view) { yaw = view.yaw; pitch = clampFpsPitch(view.pitch); }
  }
  /** `assisted` marks a thumb's drag, which the aim assist may bend; the mouse and the pilot are never helped. */
  const look = (dx: number, dy: number, assisted = false) => {
    if (!canLook() || lookAt.holding) return;
    if (dx || dy) lookAt.turned();
    const wasYaw = yaw, wasPitch = pitch;
    const aimingScale = merlionOperating() ? 1 : scopeZoomLookScale(specs[hud.weapon], weapons[hud.weapon] ? getWeaponSight(weapons[hud.weapon])?.magnification ?? 6 : 6, actualAim);
    dx *= aimingScale; dy *= aimingScale;
    ({ yaw, pitch } = turnFpsLook(yaw, pitch, dx, dy, !merlionOperating() && (ads || touchAim)));
    if(merlionOperating())pitch=THREE.MathUtils.clamp(pitch,MERLION.minPitch,MERLION.maxPitch);
    const contact = assisted && !merlionOperating() ? assistContact() : null;
    if (contact) {
      const bent = assistLook(yaw - wasYaw, pitch - wasPitch, wasPitch, contact, trigger);
      yaw = wasYaw + bent.yaw; pitch = clampFpsPitch(wasPitch + bent.pitch);
    }
    // Pulling down pays off the climb instead of banking it, so compensating a
    // burst and then releasing does not drag the sights under the target.
    compensateRecoil(kick, pitch - wasPitch, yaw - wasYaw);
  };
  // With the callout wheel open the mouse points at a slot instead of turning the view.
  const mousemove = (event: MouseEvent) => { if (!pilotEnabled && document.pointerLockElement === canvas) { if (wheel) pointCalloutWheel(event.movementX, event.movementY); else if (grenadePicker) pointGrenadePicker(event.movementX, event.movementY); else if (recoveryPicker) pointRecoveryPicker(event.movementX, event.movementY); else look(event.movementX, event.movementY); } };
  // Pointer events only report the first press and final release of a mouse chord.
  // Mouse events report each button independently, including LMB while RMB is held.
  const mousedown = (event: MouseEvent) => {
    // Chrome on Windows starts its scrolling cursor on a middle press.
    if (event.button === 1) event.preventDefault();
    if (pilotEnabled || hud.proxyMenu || hud.phase !== 'playing' || document.pointerLockElement !== canvas) return;
    // A click on the open wheel says the slot (left) or puts the wheel away (right); it never fires.
    if (wheel) { closeCalloutWheel(event.button === 0); return; }
    // Choosing or cancelling a utility consumes the click, never a shot.
    if (grenadePicker) { closeGrenadePicker(event.button === 0); grenadeKeyAt = null; return; }
    if (recoveryPicker) { closeRecoveryPicker(event.button === 0); recoveryKeyAt = null; return; }
    if (event.button === 0) pullTrigger(true);
    if (event.button === 1) quickThrow();
    if (event.button === 2) { stopInspect(); ads = true; }
  };
  const mouseup = (event: MouseEvent) => {
    if (pilotEnabled || document.pointerLockElement !== canvas) return;
    if (event.button === 0) pullTrigger(false);
    if (event.button === 2) ads = false;
  };
  const pointerdown = (event: PointerEvent) => {
    if (overviewActive() && event.button === 0) {
      const id = pickOverview(event), point = overviewPoints().find(p => p.id === id);
      if (point && point.available !== false) {
        event.preventDefault();
        if (respawnOverviewActive()) { arenaRuntime?.chooseRespawn(point.id); publish(); }
        else chooseDeployment(point.id);
        return;
      }
      event.preventDefault(); canvas.setPointerCapture(event.pointerId); overviewDrag = { id: event.pointerId, x: event.clientX, y: event.clientY }; return;
    }
    if (pilotEnabled) return;
    if (hud.phase !== 'playing' || hud.mapExpanded || hud.proxyMenu) return;
    canvas.focus();
    if (document.pointerLockElement === canvas) return;
    if (inputMode === 'touch' && !requiresFpsPointerLock(event.pointerType)) {
      canvas.setPointerCapture(event.pointerId); drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    } else {
      pause();
    }
  };
  const pointermove = (event: PointerEvent) => {
    if (overviewActive() && overviewDrag?.id === event.pointerId) {
      const rect = canvas.getBoundingClientRect();
      const delta = overviewPanDelta(camera, rect.width, rect.height,
        { x: overviewDrag.x - rect.left, y: overviewDrag.y - rect.top }, { x: event.clientX - rect.left, y: event.clientY - rect.top });
      overviewPan.x = THREE.MathUtils.clamp(overviewPan.x + delta.x, -(world.bounds.maxX - world.bounds.minX) / 2, (world.bounds.maxX - world.bounds.minX) / 2);
      overviewPan.z = THREE.MathUtils.clamp(overviewPan.z + delta.z, -(world.bounds.maxZ - world.bounds.minZ) / 2, (world.bounds.maxZ - world.bounds.minZ) / 2);
      overviewDrag.x = event.clientX; overviewDrag.y = event.clientY; updateCameras(0, false, false); publish(); return;
    }
    if (document.pointerLockElement === canvas || !drag || event.pointerId !== drag.id) return;
    // The scene is the look surface on a touchscreen: a drag anywhere the thumb
    // layer is not turns the camera, at the gain a thumb needs rather than a mouse's.
    const travel = dragLook(event.clientX - drag.x, event.clientY - drag.y);
    look(travel.dx, travel.dy, true); drag.x = event.clientX; drag.y = event.clientY;
  };
  const pointerup = (event: PointerEvent) => {
    if (overviewDrag?.id === event.pointerId) overviewDrag = null;
    if (drag?.id === event.pointerId) drag = null;
  };
  // A look drag ending on the glass is not the trigger letting go: the fire
  // button may still be held under the other thumb.
  const releasePointer = (event: PointerEvent) => {
    if (overviewDrag?.id === event.pointerId) overviewDrag = null;
    if (drag?.id === event.pointerId) drag = null;
    if (event.pointerType !== 'touch') { trigger = false; burstLeft = 0; pullBuffer = 0; triggerSpent = false; dryFireSpent = false; emptyFireAudio.clear(); ads = false; }
  };
  const lockchange = () => {
    const locked = document.pointerLockElement === canvas;
    if (locked && capturePending) enterPlay();
    // The map can be reopened before the mouse comes back from closing it.
    else if (locked && (hud.mapExpanded || consoleHeld || !['playing', 'deploying'].includes(hud.phase))) document.exitPointerLock();
    else if (locked && mapCaptureUntil) { mapCaptureUntil = 0; mapReturnStance = null; canvas.focus({ preventScroll: true }); }
    if (!locked && performance.now() >= mapCaptureUntil && !hud.mapExpanded && !consoleHeld && !hud.proxyMenu && !pilotEnabled && (!expedition || hud.arenaSelf?.alive !== false) && ['playing', 'deploying'].includes(hud.phase) && (wasLocked || inputMode === 'mouse' && !respawnDescent)) pause(); wasLocked = locked; publish();
  };
  const proxyKeydown = (event: KeyboardEvent) => {
    if (!hud.proxyMenu || hud.phase!=='playing' || event.altKey || event.ctrlKey || event.metaKey) return;
    const key=fpsControlKey(event);
    if (!key || !['escape','e','1','2','3','4'].includes(key)) return;
    event.preventDefault(); event.stopPropagation();
    if (event.repeat) return;
    if (key==='escape'||key==='e') closeProxyMenu();
    else chooseProxyAction((['return','rival','keep','carry'] as const)[Number(key)-1]);
  };
  const mapKeydown = (event: KeyboardEvent) => {
    if (!hud.mapExpanded || hud.phase !== 'playing') return;
    const key = fpsControlKey(event);
    if (key === 'm' || key === 'escape') {
      event.preventDefault(); event.stopPropagation(); if (!event.repeat) toggleMap();
    } else if (key && mapMovementKeys.has(key)) {
      // Map controls hold focus while inspecting; capture movement before button defaults.
      event.stopPropagation(); keydown(event);
    }
  };
  const lockerror = () => { if (!capturePromisePending) captureFailed(); };
  const contextmenu = (event: Event) => event.preventDefault();
  const visibility = () => { if (document.hidden) pause(); };
  function listen() {
    window.addEventListener('keydown', pilotEscape, true);
    window.addEventListener('keydown', mapKeydown, true);
    window.addEventListener('keydown', proxyKeydown, true);
    canvas.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup);
    window.addEventListener('pointerdown', pointerSource, true); window.addEventListener('pointermove', pointerSource, true);
    canvas.addEventListener('pointerdown', pointerdown); canvas.addEventListener('pointermove', pointermove);
    window.addEventListener('pointerup', pointerup); canvas.addEventListener('pointercancel', releasePointer); canvas.addEventListener('lostpointercapture', releasePointer);
    overviewSurface.addEventListener('pointerleave', leaveOverview);
    window.addEventListener('blur', leaveOverview);
    canvas.addEventListener('contextmenu', contextmenu); document.addEventListener('mousemove', mousemove);
    canvas.addEventListener('mousedown', mousedown); window.addEventListener('mouseup', mouseup); canvas.addEventListener('wheel', scrollWheel, { passive: false });
    document.addEventListener('pointerlockchange', lockchange); document.addEventListener('pointerlockerror', lockerror);
    window.addEventListener('blur', pause); document.addEventListener('visibilitychange', visibility);
  }
  function unlisten() {
    window.removeEventListener('keydown', pilotEscape, true);
    canvas.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup);
    window.removeEventListener('pointerdown', pointerSource, true); window.removeEventListener('pointermove', pointerSource, true);
    canvas.removeEventListener('pointerdown', pointerdown); canvas.removeEventListener('pointermove', pointermove);
    window.removeEventListener('pointerup', pointerup); canvas.removeEventListener('pointercancel', releasePointer); canvas.removeEventListener('lostpointercapture', releasePointer);
    overviewSurface.removeEventListener('pointerleave', leaveOverview);
    window.removeEventListener('blur', leaveOverview);
    canvas.removeEventListener('contextmenu', contextmenu); document.removeEventListener('mousemove', mousemove);
    canvas.removeEventListener('mousedown', mousedown); window.removeEventListener('mouseup', mouseup); canvas.removeEventListener('wheel', scrollWheel);
    document.removeEventListener('pointerlockchange', lockchange); document.removeEventListener('pointerlockerror', lockerror);
    window.removeEventListener('keydown', mapKeydown, true);
    window.removeEventListener('keydown', proxyKeydown, true);
    window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', visibility);
  }
  if (engaged) listen();

  function startPilot() {
    if (disposed || !['ready', 'paused', 'playing'].includes(hud.phase) || vehicles.active) return;
    capturePending = false; pilot.reset(); strategicPlanner?.reset(); clearInput(); pilotEnabled = true; nextPilotAt = 0;
    hud.pilotStatus = 'Observing'; hud.message = '';
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    if (hud.phase !== 'playing') enterPlay();
    publish();
  }
  let sectorNavigator:ReturnType<typeof createVerticalNavigator> | undefined;
  function setPilotStrategy(mode: FpsHud['pilotStrategy'], streamer?: import('./pilot-strategy-contract').PilotStrategy, skill?: PilotSkill, aimbot = false, aimMode: AimMode = DEFAULT_AIM_MODE, wallhacks = false, wallRead?: ReturnType<typeof wallPeekCommentary>) {
    if (disposed || (mode === 'streamer' && !streamer) || mode === strategyMode) return;
    pilot.reset(); strategicPlanner?.reset(); clearInput();
    coveredDistances.clear();
    streamerWallhacks = mode === 'streamer' && wallhacks && (!options.arena || options.arena.session.role === 'solo');
    strategyMode = mode; strategicPlanner = mode === 'streamer' && streamer ? createStrategyPlanner(streamer,undefined,{
      sectors:options.tutorial ? [] : zoneSectors(region),
      height:() => playerFeet().y,
      placePoint:place => placeTravelPoint(place,world.bounds,(p,y) => {
        const at = y ?? groundUnder(world.bounds, p.x, p.z, playerFeet().y);
        const floor = footMovement.supportHeight(p.x,p.z,at+.4,.38,1.8);
        return floor !== null && footMovement.canOccupy(p.x,floor,p.z,.38,1.8,vehicles.footObstacles().slice(world.obstacles.length)) ? floor : null;
      }),
      approach:target => sectorApproach(target,playerFeet,function* () {
        const env = options.arena?.environment ?? zoneWorld.environment;
        sectorNavigator ??= createVerticalNavigator({bounds:world.bounds,obstacles:world.obstacles,surfaces:getWalkSurfaces(world.scene),
          traversalObstacles:getTraversalObstacles(world.scene),lifts:getBuildingLifts(world.scene)},
          arenaNavigationAnchors(world.obstacles,env,boundedMatch ? undefined : {spawns:fleetSpawns,openWorld:!!expedition}),env.bakedNavigation);
        const ground = world.bounds.groundHeight?.(target.x,target.z) ?? 0;
        const y = target.y ?? footMovement.supportHeight(target.x,target.z,ground+.4,.38,1.8) ?? ground;
        return yield* sectorNavigator.plan(playerFeet(),{...target,y},undefined,vehicles.footObstacles().slice(world.obstacles.length));
      }),
      point:(sector,from) => sectorTravelPoint(sector,world.bounds,from,options.arena?.environment?.navigationAnchors ?? zoneWorld.environment.navigationAnchors ?? [],p => {
        const ground = world.bounds.groundHeight?.(p.x,p.z) ?? 0;
        const support = footMovement.supportHeight(p.x,p.z,ground+.4,.38,1.8);
        return support !== null && footMovement.canOccupy(p.x,support,p.z,.38,1.8,vehicles.footObstacles().slice(world.obstacles.length));
      }),
    }) : mode === 'llm' ? createStrategyPlanner(llmPilotStrategy()) : null;
    const prediction = mode === 'streamer' && aimMode !== 'Reactive'
      ? openingMemory(skill ?? DEFAULT_PILOT_SKILL, aimMode === 'Lucky reads' ? occupiedOpening : undefined)
      : undefined;
    pilot = createPlayerPilot(strategicPlanner ?? undefined, mode === 'streamer' ? skill : undefined, mode === 'streamer' && aimbot, prediction, streamerWallhacks ? wallRead : undefined);
    hud.pilotStrategy = mode; hud.pilotPlan = mode === 'llm' ? 'Waiting for the strategist' : 'Local utility planner';
    nextPilotAt = 0; publish();
  }
  function takeControl() {
    if (disposed) return;
    pause(); start();
  }
  /**
   * Everything the player may shoot at right now, as the pilot's sensor and the thumb's aim assist both see it.
   * `figure` is the aim assist's reading: every aim point a body has, in order from the head down, which it
   * treats as a line. The pilot keeps its own list, chest first, so what it sees and aims at does not change.
   */
  function combatSubjects(includeAllies = false, figure = false): PilotSubject[] {
    const subjects: PilotSubject[] = [];
    if (options.arena) {
      // Read rendered avatars here, never hand the authoritative actor list to a policy.
      // Articulated avatars publish their chest and face; a falling body is not a target.
      for (const root of world.scene.children) if (root.visible && typeof root.userData.arenaActorId === 'string' && !root.userData.arenaDown && (includeAllies || !root.userData.arenaFriendly)) {
        const named = ['avatar-aim-chest', 'avatar-aim-head'].map(name => namedObject(root, name)?.getWorldPosition(new THREE.Vector3()));
        subjects.push({ id: root.userData.arenaActorId, root, radius: .3, points: named.every(Boolean) ? named as THREE.Vector3[] : [1.15, 1.62].map(y => root.localToWorld(new THREE.Vector3(0, y, 0))) });
        if (figure) subjects[subjects.length - 1].points.reverse();
      }
    }
    for (let i = 0; i < targets.length; i++) if (targets[i].alive) {
      const t = targets[i], points = (figure ? [t.headZone, t.hitZone] : [t.hitZone]).map(zone => zone.getWorldPosition(new THREE.Vector3()));
      if (figure && t.dummy) points.push(t.dummy.localToWorld(new THREE.Vector3().copy(RANGE_DUMMY_HIPS)));
      subjects.push({ id: `target-${i}-${t.activation}`, root: t.root, radius: .24, points });
    }
    const now = hud.arena?.elapsed ?? 0;
    return subjects.map(subject => ({ ...subject, points: subject.points.filter(p => !grenadeSmokeBetween(activeGrenadeEvents(), now, camera.position, p)) })).filter(subject => subject.points.length > 0);
  }
  /**
   * Everyone an IFF reader could box, and which side they are on for the
   * player: arena figures by the same hostility the minimap uses, proxies not
   * after you and the zone's townsfolk as neutral, range targets as hostile,
   * and the range's own section and onlookers as friendly and neutral.
   */
  const iffHeadTop = new THREE.Vector3();
  function iffSubjects(): IffSubject[] {
    const subjects: IffSubject[] = [];
    const self = hud.arenaSelf, actors = new Map((hud.arena?.actors ?? []).map(actor => [actor.id, actor]));
    if (options.arena && self) for (const root of world.scene.children) {
      const id = root.userData.arenaActorId;
      if (typeof id !== 'string' || id === self.id || !root.visible || root.userData.arenaDown) continue;
      const actor = actors.get(id); if (!actor?.alive) continue;
      const side = hostile(self, actor) ? 'enemy' : isProxyFaction(actor.faction) ? 'neutral' : 'ally';
      subjects.push({ id, side, root, points: characterPoints(root), bounds: out => characterBounds(root, out) });
    }
    for (const figure of rangeFigures?.figures ?? [])
      subjects.push({ id: `range-${figure.id}`, side: figure.side, root: figure.root, points: characterPoints(figure.root), bounds: out => characterBounds(figure.root, out) });
    for (const figure of markers?.figures ?? []) if (figure.root.visible)
      subjects.push({ id: `npc-${figure.id}`, side: 'neutral', root: figure.root, points: characterPoints(figure.root), bounds: out => characterBounds(figure.root, out) });
    targets.forEach((target, i) => {
      if (!target.alive || !target.root.visible) return;
      const points = [target.hitZone.getWorldPosition(new THREE.Vector3())];
      if (onRange) points.push(target.headZone.getWorldPosition(new THREE.Vector3()));
      subjects.push({ id: `target-${i}-${target.activation}`, side: 'enemy', root: target.root, points, bounds: out => onRange
        ? out.setFromObject(target.hinge)
        : out.setFromObject(target.hitZone).expandByPoint(target.root.localToWorld(iffHeadTop.set(0, 1.86, .026))) });
    });
    const now = hud.arena?.elapsed ?? 0;
    // Smoke hides a figure from the reader as it does from the eye.
    return subjects.map(subject => ({ ...subject, points: subject.points.filter(p => !grenadeSmokeBetween(activeGrenadeEvents(), now, camera.position, p)) }));
  }
  // This local yes/no hint never enters the pilot observation or a commentary request.
  const occupiedOpening: HoldHint = spot => combatSubjects().some(subject => subject.points.some(point =>
    Math.hypot(point.x - spot.x, point.z - spot.z, point.y - camera.position.y - spot.heightFromEye) <= 3));

  function observePilot(time: number, covered?: PilotContact[]): PilotObservation {
    const subjects = combatSubjects();
    const weaponRay = new THREE.Raycaster(), weaponMeshes: THREE.Mesh[] = [];
    rig.traverseVisible(node => { if (node instanceof THREE.Mesh) weaponMeshes.push(node); });
    const sight = weapons[hud.weapon] ? getWeaponSight(weapons[hud.weapon]) : undefined;
    const screenBlocked = (point: THREE.Vector2) => {
      // The live scope image is a viewing aperture, not an opaque piece of cover.
      if (sight?.lens.visible) {
        const centre = sight.lens.getWorldPosition(new THREE.Vector3());
        const radiusY = sight.radius / (-centre.z * Math.tan(THREE.MathUtils.degToRad(viewCamera.fov / 2)));
        centre.project(viewCamera);
        // A scope's picture is fixed to its true power; a 1x window just shows the screen point where it is.
        const lensScale = sight.magnification > 1.01 ? scopeScreenScale(camera.fov, sight.magnification) : 1;
        if (Math.hypot((point.x * lensScale - centre.x) / (radiusY / viewCamera.aspect), (point.y * lensScale - centre.y) / radiusY) < .9) return false;
      }
      weaponRay.setFromCamera(point, viewCamera);
      return !!weaponRay.intersectObjects(weaponMeshes, false)[0];
    };
    const state = loadout[hud.weapon];
    const waypoints: PilotObservation['waypoints'][number][] = expedition ? hud.fieldLoot.filter(item => Math.abs((item.y ?? 0)-vertical)<1.2 && canTake(item)).map(item => ({ id: item.id, x: item.x, z: item.z, kind: item.kind })) :
      targets.flatMap((target, i) => target.alive ? [{ id: `target-${i}-${target.activation}`, ...targetPositions[i], kind: 'target' as const }] : []);
    if (rangeStation && spareMagazines(state) < 1) waypoints.push({ id: 'range-resupply', x: rangeStation.point.x, z: rangeStation.point.z, kind: 'ammo' });
    if (expedition && pilotDestination) {
      const gateway = findWorldRoute(expedition.zone, pilotDestination)[0];
      if (gateway) waypoints.push({ id: gateway.id, ...gateway.position, kind: 'checkpoint' });
    }
    return { time, alive: hud.arenaSelf?.alive !== false, health: hud.health, maxHealth: hud.maxHealth, armor: hud.armor,
      ...(Math.abs(vertical) > .35 && !vehicles.active ? { vehiclePrompt: '' } : {}), magazine: roundReady(state, specs[hud.weapon]) ? state.magazine : 0, reserve: state.reserve, reloading: state.reloadRemaining > 0, aiming: actualAim, weapon: hud.weapon, availableWeapons: equipment.carriedFamilies.filter(index => loadout[index].magazine > 0 || loadout[index].reserve > 0 || !!loadout[index].pendingMagazine),
      position: { x: position.x, z: position.z }, yaw, pitch,
      contacts: visiblePilotContacts(camera, world.scene, subjects, screenBlocked, covered), waypoints, ballistics: specs[hud.weapon].ballistics,
      supplies: PILOT_HEALING_KINDS.flatMap(kind => {
        const item = pickUtility(kind, supplies, { health: hud.health, maxHealth: hud.maxHealth }, recoveryChoice);
        return item?.effect?.health && charges(item.id) ? [{ kind, health: item.effect.health, seconds: supplyProfile(item).seconds }] : [];
      }), grenades: activeGrenades().filter(g => !conditions.deafened && Math.hypot(g.position.x - position.x, g.position.z - position.z) <= grenadeDangerRadius(itemById(g.id)!.grenade!) + 2).map(g => ({ x: g.landing.x, z: g.landing.z, radius: grenadeDangerRadius(itemById(g.id)!.grenade!) + 2, remaining: g.remaining })), usingSupply: !!supplyUse,
      underThreat: hud.incoming || hurtTime > 0 || time < pilotGunfireUntil || hud.cloudCover?.kind === 'gas' || hud.mapDangers.some(d => d.kind !== 'crate' && Math.hypot(d.x - position.x, d.z - position.z) <= d.radius + 8),
      lootPrompt: canResupply() && spareMagazines(state) < 1 ? 'E · Range resupply' : reachableLoot ? `E · ${reachableLoot.tier} ${reachableLoot.name}` : '', travelPrompt: hud.travelPrompt.startsWith('T · ') ? hud.travelPrompt : '' };
  }
  function updatePilot(time: number) {
    if (!pilotEnabled || hud.phase !== 'playing' || options.arena && !hud.arenaSelf) return;
    try {
      const covered: PilotContact[] | undefined = streamerWallhacks ? [] : undefined;
      lastPilotObservation = observePilot(time, covered);
      if (covered) {
        coveredDistances.clear();
        for (const contact of covered) coveredDistances.set(contact.id, contact.distance);
      }
      const decision = pilot.decide(structuredClone(lastPilotObservation), covered);
      const action = normalizePilotAction(decision.action);
      hud.pilotPlan = strategicPlanner?.status() ?? 'Local utility planner';
      hud.pilotGoal = decision.goal; hud.pilotStatus = decision.status; hud.pilotContacts = lastPilotObservation.contacts.length;
      if (!lastPilotObservation.alive) { clearInput(); return; }
      if (action.cancelSupply) endSupply();
      if (action.callout) radioCall(action.callout);
      for (const [key, held] of [['w', action.forward], ['s', action.backward], ['a', action.left], ['d', action.right], ['shift', action.sprint], ['c', action.crouch]] as const) setInput(key, held === true);
      setInput('fire', action.fire === true);
      if (!action.fire) pullBuffer = 0;
      pilotObserver?.(action,lastPilotObservation);
      const snap = decision.snapAim;
      if (snap && strategyMode === 'streamer' && canLook() && !merlionOperating()) {
        const nextPitch = clampFpsPitch(pitch + snap.pitch);
        if (Math.hypot(snap.yaw, nextPitch - pitch) > .12) hud.pilotAimSnaps++;
        compensateRecoil(kick, nextPitch - pitch, snap.yaw);
        yaw += snap.yaw; pitch = nextPitch;
      } else look(action.lookX ?? 0, action.lookY ?? 0);
      touchAim = action.aim === true; ads = false;
      if (action.weapon !== undefined) switchWeapon(action.weapon);
      prone = specs[hud.weapon].requiresMount === true && action.fire === true && grounded();
      if (action.reload) reload();
      if (action.jump) jump();
      if (action.useSupply) useUtility(action.useSupply);
      if (action.interact) expedition ? interactLoot() : interactContext();
      if (action.travel) travelZone();
    } catch {
      pause(); hud.message = 'AI pilot stopped because its controller failed. You can resume manually.'; publish();
    }
  }

  /**
   * The figure the thumb's aim assist is working on. Which one, and whether it
   * can be seen, is settled a few times a second, because the sight check
   * raycasts the scene; where it is relative to the aim is recomputed on every
   * drag, from its root, so a moving figure is followed between checks.
   */
  let assistLock: { root: THREE.Object3D; offset: THREE.Vector3; /** Every aim point of the figure in sight, in order along the body. */ line: THREE.Vector3[]; radius: number } | null = null, assistTimer = 0;
  const assistFrame = new THREE.Object3D(), assistPoint = new THREE.Vector3();
  /** The angles from the aim itself — yaw and pitch, not the rendered camera, which carries the view kick. */
  function aimContact(point: THREE.Vector3, radius: number) {
    assistFrame.position.copy(camera.position); assistFrame.rotation.set(pitch, yaw, 0, 'YXZ'); assistFrame.updateMatrixWorld(true);
    const local = assistFrame.worldToLocal(assistPoint.copy(point)), distance = local.length();
    if (distance < .1) return null;
    return { yawError: Math.atan2(-local.x, -local.z), pitchError: Math.atan2(local.y, Math.hypot(local.x, local.z)), angularRadius: Math.atan(radius / distance), distance };
  }
  function assistContact() {
    const lock = assistLock;
    if (!lock || !lock.root.visible || lock.root.userData.arenaDown) return null;
    // The nearest place on the figure, not the nearest of its points: see `nearestOnFigure`.
    const points = lock.line.map(offset => aimContact(lock.root.localToWorld(assistPoint.copy(offset)), lock.radius));
    return points.every(Boolean) ? nearestOnFigure(points as NonNullable<typeof points[number]>[]) : null;
  }
  function refreshAimAssist(dt: number) {
    assistTimer -= dt; if (assistTimer > 0) return;
    const held = assistLock;
    assistTimer = .1; assistLock = null; canvas.dataset.aimAssist = ''; hud.aimAssistLocked = false;
    if (inputMode === 'mouse' || pilotEnabled || vehicles.mounted || merlionOperating() || !getAimAssist()) return;
    // One subject per aim point, so the lock lands on the point that can be seen
    // (a head over a wall, not the chest behind it). Only points already near
    // the sights are raycast at all.
    const near: PilotSubject[] = [];
    for (const subject of combatSubjects(false, true)) for (const point of subject.points) {
      const contact = aimContact(point, subject.radius);
      if (contact && contact.distance <= ASSIST_RANGE && Math.hypot(contact.yawError, contact.pitchError) < assistCone(contact.angularRadius))
        near.push({ id: `${near.length}`, root: subject.root, radius: subject.radius, points: [point] });
    }
    if (!near.length) return;
    let best: { subject: PilotSubject; score: number } | null = null;
    const sighted = visiblePilotContacts(camera, world.scene, near);
    for (const seen of sighted) {
      const subject = near[Number(seen.id)], contact = aimContact(subject.points[0], subject.radius);
      const score = contact ? Math.hypot(contact.yawError, contact.pitchError) / assistCone(contact.angularRadius) : Infinity;
      if (!best || score < best.score) best = { subject, score };
    }
    if (best) {
      const offset = best.subject.root.worldToLocal(best.subject.points[0].clone());
      // The same aim point as last time keeps its offset. A moving root never
      // gives the same numbers twice, and tracking reads a changed offset as a
      // new point and sits that frame out, which was one frame in every refresh.
      const same = held && held.root === best.subject.root && held.offset.distanceToSquared(offset) < .1 * .1;
      const root = best.subject.root, line = sighted.map(seen => near[Number(seen.id)]).filter(subject => subject.root === root).map(subject => root.worldToLocal(subject.points[0].clone()));
      assistLock = { root, offset: same ? held.offset : offset, line, radius: best.subject.radius };
    }
    canvas.dataset.aimAssist = assistLock ? 'locked' : ''; hud.aimAssistLocked = !!assistLock;
  }
  /**
   * Tracking: while a thumb rests on the look surface or the fire button, the
   * sights follow part of the locked target's bearing from frame to frame. The
   * bearing is world-space, eye to target, so recoil (which moves the aim, not
   * the bearing) is never paid off here and `compensateRecoil` is not told.
   */
  let assistBearing: { root: THREE.Object3D; offset: THREE.Vector3; yaw: number; pitch: number } | null = null;
  function trackAimAssist(dt: number) {
    const lock = assistLock, thumb = inputMode === 'touch' && (drag !== null || trigger) || inputMode === 'gamepad' && (trigger || performance.now() - padLookAt < 120);
    const contact = lock && thumb && hud.phase === 'playing' && !hud.proxyMenu && !hud.mapExpanded && !arenaConditionModifiers(conditions).frozen ? assistContact() : null;
    if (!lock || !contact) { assistBearing = null; return; }
    const point = lock.root.localToWorld(assistPoint.copy(lock.offset));
    const dx = point.x - camera.position.x, dy = point.y - camera.position.y, dz = point.z - camera.position.z;
    const bearing = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
    if (assistBearing && assistBearing.root === lock.root && assistBearing.offset.equals(lock.offset)) {
      const turn = assistTrack(assistBearing, bearing, contact, dt);
      yaw += turn.yaw; pitch = clampFpsPitch(pitch + turn.pitch);
    }
    assistBearing = { root: lock.root, offset: lock.offset, ...bearing };
  }

  /**
   * Recoil takes the shooter's own aim, not only the rendered view, which is
   * what makes a burst something to hold down rather than watch. The engine
   * still owns `pitch` and `yaw`; the recoil only says how far to move them.
   */
  function applyAimPush() {
    // A flinch's aim is the player's for good, so it is never owed back like recoil's.
    const nudge = flinch.takeAim();
    if (nudge.pitch || nudge.yaw) { yaw += nudge.yaw; pitch = clampFpsPitch(pitch + nudge.pitch); }
    const push = takeAimPush(kick);
    if (!push.pitch && !push.yaw) return;
    yaw += push.yaw;
    const wanted = pitch + push.pitch;
    pitch = clampFpsPitch(wanted);
    // Aim the look limit refused was never taken, so it is not owed back
    // either: without this a burst fired at the sky would hand back climb it
    // never got, dragging the sights below where the shooter left them.
    if (pitch !== wanted) compensateRecoil(kick, pitch - wanted, 0);
  }
  /** The scene of death: see createDeathCam for the shot, and the DeathRecap panel that floats over it. */
  function placeDeathCamera(dt: number) {
    const scene = deathScene!, id = scene.recap.killer?.id, killer = id ? hud.arena?.actors.find(actor => actor.id === id) : undefined;
    // Once they fall or leave, hold on the last place they were seen.
    if (killer?.alive) scene.killerAt = { x: killer.x, y: killer.y, z: killer.z };
    const shot = scene.cam.shot(scene.age, scene.killerAt);
    actualAim = false; aimProgress = 0; rig.visible = false; supplyHands.update(null, 0); mantleHands.update(null); grenadeHands.update(null); knifeHands.root.visible = false; gestureHand.root.visible = false; if (carryHands) carryHands.root.visible = false; swimHands.update(null);
    arenaRuntime?.showOwnCorpse(!!motionPreference?.matches || scene.age >= DEATH_CAM_LEAVES_BODY);
    camera.position.set(shot.x, shot.y, shot.z);
    if (shot.clear) {
      // Lifting off the body must not pass through the wall behind it.
      const target = chaseTarget.set(scene.body.x, scene.feet + .9, scene.body.z), offset = chaseOffset.subVectors(camera.position, target), reach = offset.length();
      chaseRay.set(target, offset.normalize()); chaseRay.near = .2; chaseRay.far = reach;
      const obstruction = firstVisibleHit(chaseRay, world.scene.children.filter(o => !o.userData.fpsEffect && !o.userData.arenaActorId), false, true);
      if (obstruction) camera.position.copy(target).addScaledVector(offset, Math.max(.4, obstruction.distance - .35));
    }
    // Damped, so the look does not twitch with each snapshot of a moving killer.
    if (!scene.look) scene.look = new THREE.Vector3(shot.look.x, shot.look.y, shot.look.z);
    else if (motionPreference?.matches) scene.look.set(shot.look.x, shot.look.y, shot.look.z);
    else { scene.look.x = THREE.MathUtils.damp(scene.look.x, shot.look.x, 9, dt); scene.look.y = THREE.MathUtils.damp(scene.look.y, shot.look.y, 9, dt); scene.look.z = THREE.MathUtils.damp(scene.look.z, shot.look.z, 9, dt); }
    camera.lookAt(scene.look); camera.rotateZ(shot.roll);
    camera.fov = shot.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    canvas.dataset.weaponVisible = 'false';
    canvas.dataset.deathCam = JSON.stringify({ age: scene.age, x: camera.position.x, y: camera.position.y, z: camera.position.z, look: scene.look, roll: shot.roll, fov: shot.fov });
    // The tag follows the killer every frame, between the slower React snapshots.
    const tag = overviewSurface.querySelector<HTMLElement>('[data-death-killer]');
    if (tag) {
      const at = scene.killerAt ? chaseTarget.set(scene.killerAt.x, scene.killerAt.y + .55, scene.killerAt.z).project(camera) : null;
      const shown = !!at && scene.age > DEATH_CAM_LEAVES_BODY && at.z < 1 && Math.abs(at.x) < 1 && Math.abs(at.y) < 1;
      tag.style.visibility = shown ? 'visible' : 'hidden';
      if (at && shown) { tag.style.left = `${(at.x + 1) * 50}%`; tag.style.top = `${(1 - at.y) * 50}%`; }
    }
  }
  function endDeathScene() {
    if (!deathScene) return;
    deathScene = null; hud.deathRecap = null; canvas.dataset.deathCam = '';
    resetDeploymentView();
  }
  /** From the panel's button or key: straight on to the respawn map. */
  function skipDeathScene() {
    if (!expedition || !deathScene) return;
    endDeathScene(); updateCameras(0, false, false); publish();
  }
  function updateVehicleCamera(dt: number) {
    const v = vehicles.viewMounted; if (!v) return;
    let widen = 0; vehicles.inside = firstPersonVehicle();
    if (firstPersonVehicle()) {
      placeVehicleFirstPersonCamera(camera, vehicles.models[v.kind], v, vehicles.seat ?? 0, yaw, pitch);
    } else {
      const car = v.kind === 'car' ? carChase.follow(v, dt, !!motionPreference?.matches) : null; widen = car?.widen ?? 0;
      const target = new THREE.Vector3(v.x, (car?.y ?? v.y) + 1.65, v.z), distance = car?.distance ?? 13;
      const direction = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const wanted = target.clone().addScaledVector(direction, distance); if (car) wanted.y += CAR_CHASE.over; wanted.y = Math.max(.7, wanted.y);
      const offset = wanted.clone().sub(target); chaseRay.set(target, offset.clone().normalize()); chaseRay.near = .2; chaseRay.far = offset.length();
      // Riders and other figures are not camera obstacles: a nearby head used
      // to pull the chase camera into the cab on alternating frames.
      const solid = world.scene.children.filter(o => o !== vehicles.root && !o.userData.fpsEffect && !o.userData.arenaActorId), length = offset.length(); offset.normalize();
      let obstruction: ReturnType<typeof firstVisibleHit> | null = firstVisibleHit(chaseRay, solid, false, true);
      if (car && obstruction && Math.abs(v.speed) > 3) {
        // A lamp post or a trunk going by does not jerk the camera in: something that wide is not in the way to both sides.
        const side = new THREE.Vector3(offset.z, 0, -offset.x).normalize().multiplyScalar(.6);
        if ([1, -1].every(way => { chaseRay.ray.origin.copy(target).addScaledVector(side, way); return !firstVisibleHit(chaseRay, solid, false, true); })) obstruction = null;
      }
      const open = obstruction ? Math.max(.5, obstruction.distance - .4) : length;
      camera.position.copy(target).addScaledVector(offset, car ? carChase.clear(length, open, dt) : open);
      if (car) camera.lookAt(camera.position.x - direction.x, camera.position.y - direction.y, camera.position.z - direction.z); else camera.lookAt(target);
    }
    const impact = vehicles.impactView;
    applyVehicleImpactCamera(camera, impact, firstPersonVehicle());
    canvas.dataset.vehicleImpact = JSON.stringify(impact);
    camera.fov = THREE.MathUtils.damp(camera.fov, (ads || touchAim) && !vehicles.canUseFirearm ? 48 : 68 + widen, 8, dt);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    canvas.dataset.vehicleView = firstPersonVehicle() ? 'first-person' : 'third-person';
    canvas.dataset.vehicleDrawn = JSON.stringify({ x: v.x, z: v.z, yaw: v.yaw, speed: v.speed, error: vehicles.driveError, host: vehicles.mounted && { x: vehicles.mounted.x, z: vehicles.mounted.z, speed: vehicles.mounted.speed } });
    canvas.dataset.vehicleCamera = JSON.stringify({ x: camera.position.x, y: camera.position.y, z: camera.position.z, pitch: camera.rotation.x, yaw: camera.rotation.y, roll: camera.rotation.z });
  }
  /** Places every camera, then eases the view across a boarding or a step out instead of cutting. */
  function updateCameras(dt: number, moving: boolean, sprinting: boolean) {
    placeCameras(dt, moving, sprinting);
    const riding = vehicles.active ?? null;
    const steady = hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false && !deathScene && !overviewActive() && !deploymentIntro.active;
    if (!steady) boardingGlide.cancel();
    else if (glideVehicle !== undefined && riding !== glideVehicle && bailoutAge === undefined && !motionPreference?.matches) boardingGlide.begin(lastView, camera.position);
    glideVehicle = steady ? riding : undefined;
    boardingGlide.apply(camera, dt);
    lastView.position.copy(camera.position); lastView.quaternion.copy(camera.quaternion);
    const glide = boardingGlide.active ? boardingGlide.progress.toFixed(2) : '';
    if (glide !== canvas.dataset.boardingGlide) canvas.dataset.boardingGlide = glide;
  }
  function placeCameras(dt: number, moving: boolean, sprinting: boolean) {
    updateHorse(dt);
    if (hud.phase !== 'playing' || hud.health <= 0 || hud.arenaSelf?.alive === false || vehicles.active || deploymentIntro.active) pickupHands.cancel();
    ammoPlacementHands.update();
    if (weaponSwitch && (hud.health <= 0 || hud.arenaSelf?.alive === false || vehicles.active || swimming() || hud.phase !== 'playing' && hud.phase !== 'paused')) weaponSwitch = null;
    if (weaponSwitch && hud.phase === 'playing') {
      const was = weaponSwitch.elapsed;
      weaponSwitch.elapsed += Math.max(0, dt);
      const cue = weaponSwitchCue(weaponSwitch, specs, was, weaponSwitch.elapsed);
      if (cue) handsSound(cue.group, cue.pan, cue.level);
      if (weaponSwitchFrame(weaponSwitch).done) weaponSwitch = null;
    }
    const switching = weaponSwitch ? weaponSwitchFrame(weaponSwitch) : null;
    const heldFamily = switching?.family ?? hud.weapon;
    weapons.forEach((weapon, family) => { weapon.visible = family === heldFamily; });
    rig.scale.set(1, 1, 1);
    canvas.dataset.weaponSwitch = switching ? JSON.stringify({ ...switching, from: weaponSwitch!.from, to: weaponSwitch!.to }) : '';
    if (bailoutAge !== undefined) {
      if (vehicles.active || hud.health <= 0 || hud.phase !== 'playing' || bailoutAge + dt >= BAILOUT_ROLL_SECONDS) bailoutAge = undefined;
      else bailoutAge += dt;
    }
    const landingRoll = bailoutRoll(bailoutAge, !!motionPreference?.matches);
    canvas.dataset.bailoutRoll = JSON.stringify({ age: bailoutAge ?? null, ...landingRoll });
    // Combat and movement always take priority over this local cosmetic action.
    if (inspectElapsed !== null) {
      if (hud.phase !== 'playing' || hud.health <= 0 || hud.arenaSelf?.alive === false || vehicles.active || supplyUse || grenadeHeld || loadout[hud.weapon].reloadRemaining > 0 || ads || touchAim || trigger || sprinting) stopInspect();
      else {
        inspectElapsed += dt; inspectAt = Math.min(1, inspectElapsed / inspectLength(inspecting, INSPECT_DURATION));
        const beats = inspectCues(specs[hud.weapon].id, inspecting, LOCKS_OPEN.has(specs[hud.weapon].id) ? !isChambered(loadout[hud.weapon]) : specs[hud.weapon].bolt === 'open' && magazineRounds(loadout[hud.weapon], specs[hud.weapon]) > 0);
        if (inspectSounds < beats.length && inspectElapsed >= beats[inspectSounds][0]) handlingSound(beats[inspectSounds++][1]);
        if (inspectAt >= 1) stopInspect();
      }
    } else if (inspectTail > 0) {
      const next = inspectNext; inspectTail = weaponSwitch ? 0 : Math.max(0, inspectTail - dt);
      if (!inspectTail && next) { inspectNext = null; inspectWeapon(next); }
    }
    canvas.dataset.inspectProgress = inspectElapsed === null ? '' : inspectAt.toFixed(3); canvas.dataset.inspectLook = inspectElapsed === null ? '' : inspecting;
    playerBody.root.visible = false;
    camera.near = WORLD_CAMERA_NEAR; camera.far = 800;
    const highlightedBeam = overviewActive() ? overviewHovered ?? overviewSurface.querySelector<HTMLElement>('[data-deployment-id]:focus-visible')?.dataset.deploymentId ?? null : null;
    overview.update(overviewActive(), respawnOverviewActive() ? hud.respawn?.selected ?? '' : deploymentChoice, overviewPoints(), highlightedBeam, motionPreference?.matches ? 1 : dt);
    canvas.dataset.deploymentHover = overviewActive() ? highlightedBeam ?? '' : '';
    if (overviewActive()) {
      // Freeze cursor motion while grabbing the map; touch and reduced motion
      // always use the composed, neutral angle. Damping uses real frame time.
      if (motionPreference?.matches || lastPointerType === 'touch') overviewLook.x = overviewLook.y = overviewCursor.x = overviewCursor.y = 0;
      else if (!overviewDrag) {
        overviewLook.x = THREE.MathUtils.damp(overviewLook.x, overviewCursor.x, 5, dt);
        overviewLook.y = THREE.MathUtils.damp(overviewLook.y, overviewCursor.y, 5, dt);
      }
      const view = overviewView();
      camera.position.set(view.x, view.y, view.z); camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ'); camera.fov = view.fov; camera.near = view.near; camera.far = view.far;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      actualAim = false; aimProgress = 0; rig.visible = false; supplyHands.update(null, 0); mantleHands.update(null); grenadeHands.update(null); knifeHands.root.visible = false; gestureHand.root.visible = false; if (carryHands) carryHands.root.visible = false; swimHands.update(null);
      canvas.dataset.weaponVisible = 'false'; canvas.dataset.deploymentIntro = ''; canvas.dataset.readyAction = '';
      canvas.dataset.deploymentOverview = 'true';
      canvas.dataset.deploymentCamera = JSON.stringify({ x: view.x, y: view.y, z: view.z, pitch: view.pitch, yaw: view.yaw, fov: view.fov, near: camera.near, far: camera.far, ready: null, speed: 0, blur: 0 });
      // Keep pins locked to the world between the slower React HUD snapshots.
      const pins = overviewSurface.querySelectorAll<HTMLElement>('[data-deployment-id]');
      if (pins.length) for (const marker of deploymentMarkers(overviewPoints(), camera)) {
        const pin = Array.from(pins).find(pin => pin.dataset.deploymentId === marker.id);
        if (pin) { pin.style.left = `${marker.x}%`; pin.style.top = `${marker.y}%`; pin.style.visibility = marker.visible ? 'visible' : 'hidden'; pin.dataset.hovered = String(marker.id === highlightedBeam); }
      }
      return;
    }
    canvas.dataset.deploymentOverview = 'false';
    if (deathScene) { placeDeathCamera(dt); return; }
    canvas.dataset.deathCam = '';
    // Bounded camera-relative inertia, driven by angle deltas (not frame rate).
    const yawDelta = Math.atan2(Math.sin(yaw - lastLookYaw), Math.cos(yaw - lastLookYaw));
    // A heavier gun is left further behind by a turn and takes longer to catch up. Only the model lags; the aim is the camera's.
    const heft = weaponHeft(specs[primaryWeaponFamily(hud.weapon)]?.mobility ?? 1);
    lookLagX = THREE.MathUtils.damp(THREE.MathUtils.clamp(lookLagX + yawDelta * .025 * heft, -.003 * heft, .003 * heft), 0, 12 / heft, dt);
    lookLagY = THREE.MathUtils.damp(THREE.MathUtils.clamp(lookLagY - (pitch - lastLookPitch) * .025 * heft, -.003 * heft, .003 * heft), 0, 12 / heft, dt);
    const pitchDelta = pitch - lastLookPitch;
    lastLookYaw = yaw; lastLookPitch = pitch;
    const merlion = merlionRenderState ?? hud.arena?.merlion;
    if(merlionOperating()&&merlion){
      const s=merlion,at=merlionMouth(s.yaw),dir=merlionDirection(s.yaw,s.pitch);
      actualAim=false;aimProgress=0;rig.visible=false;playerBody.root.visible=false;supplyHands.update(null,0);mantleHands.update(null); swimHands.update(null);
      camera.position.set(at.x+dir.x*.65,at.y+.45+dir.y*.65,at.z+dir.z*.65);
      camera.lookAt(camera.position.x+dir.x,camera.position.y+dir.y,camera.position.z+dir.z);camera.fov=65;
      canvas.dataset.merlionCamera=JSON.stringify({yaw:s.yaw,pitch:s.pitch,hostYaw:hud.arena?.merlion?.yaw,inputYaw:yaw});camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      return;
    }
    if (vehicles.mounted && !vehicles.canUseFirearm) {
      canvas.dataset.body = JSON.stringify({ visible: false, rig: equipment.rigId, plate: equipment.plateId,
        slots: playerBody.root.userData.magazineSlots, magazines: playerBody.root.userData.magazines });
      actualAim = ads || touchAim; aimProgress = 0; rig.visible = false; supplyHands.update(null, 0); mantleHands.update(null); swimHands.update(null);
      updateVehicleCamera(dt); return;
    }
    const aiming = !galloping() && !weaponSwitch && (!swimming() || swimmingCanFire(hud.weapon,carry.length())) && !grenadeHeld && !grenadeAfter && arenaConditionModifiers(conditions).aim > 0 && (ads || touchAim) && (!sprinting || airAim) && sightsReady && loadout[hud.weapon].reloadRemaining === 0 && !supplyUse && !knifeBusy();
    if (aiming && !wasAiming && hud.phase === 'playing') handsSound('world-aim', .05);
    wasAiming = aiming;
    actualAim = aiming;
    // Heavier carry costs time to settle the sights as well as ground speed.
    aimProgress = THREE.MathUtils.damp(aimProgress, aiming ? 1 : 0, 15 * (aiming ? movement().aimSpeed * aimSpeedScale(foodEffects) * arenaConditionModifiers(conditions).aim : 1), dt);
    const aim = smoothStep(aimProgress);
    rig.visible = !galloping() && hud.arenaSelf?.alive !== false && (!vehicles.active || firstPersonVehicle()) && (!swimming() || swimmingSidearm(hud.weapon));
    const poseStance = stance(), crouching = poseStance !== 'stand' && !slide.active;
    slideWeight = THREE.MathUtils.damp(slideWeight, slide.active ? 1 : 0, slide.active ? 14 : 8, dt);
    diveFlight = THREE.MathUtils.damp(diveFlight, dive.flying ? 1 : 0, dive.flying ? 9 : 14, dt);
    mantleWeight = THREE.MathUtils.damp(mantleWeight, mantle.active ? 1 : 0, mantle.active ? 16 : 9, dt);
    // A high ledge takes both hands, so the gun goes right out of frame; a low one or a vault keeps it in the right.
    const climb = mantleMotion(mantle);
    mantleStow = THREE.MathUtils.damp(mantleStow, mantle.active && climb.twoHanded && climb.release < .5 ? 1 : 0, mantle.active && climb.release < .5 ? 20 : 13, dt);
    const traversal = mantle.active ? (mantle.vault ? 'vault' : 'mantle') : dive.flying ? 'dive' : dive.belly ? 'dive-slide' : '';
    if (traversal !== (canvas.dataset.traversal ?? '')) canvas.dataset.traversal = traversal;
    const speed = carry.length(), onGround = grounded();
    const sideSpeed = carry.x * Math.cos(yaw) - carry.z * Math.sin(yaw);
    const forwardSpeed = -carry.x * Math.sin(yaw) - carry.z * Math.cos(yaw);
    const targetEye = eyeHeight(), aid = mobilityBenefits(equipment.mobilityAid);
    const stanceReduction = onGround && !slide.active && !mountedHorse() ? stanceTimeReduction(aid, poseStance, bodyMotion.eye, targetEye,
      !!aid.kneel && poseStance === 'crouch' && bodyMotion.eye > targetEye && onHardGround()) : 0;
    const step = advanceBodyMotion(bodyMotion, targetEye, poseStance, slide.active ? 0 : speed, onGround, sprinting && speed > .2, sideSpeed, forwardSpeed, dt, stanceReduction);
    playerBody.update(dt, equipment, loadout, {
      x: position.x, y: vertical, z: position.z, yaw, activeFamily: heldFamily, hiddenMagazineSlots: ammoPlacements.hiddenSlots,
      velocity: { x: sideSpeed, z: -forwardSpeed }, turn: dt > 0 ? yawDelta / dt : 0,
      crouch: poseStance === 'crouch' ? 1 : 0, prone: poseStance === 'prone', airborne: !onGround && !slide.active || dive.belly, slide: slide.active ? 1 : 0,
      bailoutAge, gaitPhase: bodyMotion.gait, sprint: bodyMotion.sprint, ...(sat && gestureGoing ? { sitting: true, crouch: 0 } : {}),
      visible: !mountedHorse() && (rig.visible || gesture.up > 0) && hud.health > 0 && !vehicles.active && !landingRoll.active && !swimming(),
    });
    if (debugDatasets) canvas.dataset.body = JSON.stringify({ visible: playerBody.root.visible, rig: equipment.rigId, plate: equipment.plateId,
      slots: playerBody.root.userData.magazineSlots, magazines: playerBody.root.userData.magazines });
    if (debugDatasets) canvas.dataset.carriedWeapons = JSON.stringify(physicalWeaponFamilies(equipment.carriedFamilies).flatMap(family => {
      const mount = playerBody.weaponMount(family);
      return mount ? [{ family, kind: mount.userData.carryClass, visible: mount.children[0].visible }] : [];
    }));
    // A slide has no stride: no bob and no footsteps.
    if (step && hud.phase === 'playing' && !conditions.deafened) movementSound(poseStance === 'prone' ? .18 : poseStance === 'crouch' ? .25 : sprinting ? .65 : .4);
    if (poseStance !== lastStance && hud.phase === 'playing' && !vehicles.active) handsSound(poseStance === 'stand' ? 'world-cloth-up' : 'world-cloth-down', 0);
    lastStance = poseStance;
    if (wasOnGround && !onGround && velocityY > .5 && hud.phase === 'playing' && !vehicles.active) handsSound('world-jump', 0);
    wasOnGround = onGround;
    const wet = swimming();
    if (wet !== wasSwimming && hud.phase === 'playing' && !vehicles.active) handsSound(wet ? 'combat-water-enter' : 'combat-water-exit', 0, wet ? 1 : 1.2);
    wasSwimming = wet;
    // The stroke (see fps-swim-hands): the water is heard as each pull begins, and the head comes up with it.
    // With the sidearm out the right hand keeps it clear of the water and the left swims alone.
    const handsFree = wet && hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false;
    if (advanceSwim(swim, { swimming: wet, hands: handsFree, armed: wet && rig.visible, speed, forward: forwardSpeed }, dt) && hud.phase === 'playing') handsSound('combat-swim-stroke', stepSide = -stepSide, .9);
    const stroke = swimMotion(swim);
    const motionScale = motionPreference?.matches ? 0 : 1, swimScale = wet ? motionScale : 0;
    const gait = bodyMotion.gait, gaitWeight = bodyMotion.gaitWeight * motionScale;
    const headBob = Math.sin(gait * 2) * (poseStance === 'prone' ? .008 : .012) * gaitWeight * (1 - aim * .85);
    let visualEye = swimming() ? SWIMMING.eyeHeight + stroke.bob * swimScale : bodyMotion.eye + (bodyMotion.compression + headBob) * motionScale;
    if (!footMovement.canOccupy(position.x, vertical, position.z, .38, visualEye + .05)) visualEye = Math.min(visualEye, eyeHeight());
    // The dive (see fps-dive): nose down in the flight, knocked by the chest landing, wide on the belly. Aim steadies it.
    const diveRaw = diveView(dive, diveFlight), diveScale = motionScale * (1 - aim * .7);
    const diveLook = { pitch: diveRaw.pitch * diveScale, roll: diveRaw.roll * diveScale, eyeDrop: diveRaw.eyeDrop * diveScale, fov: diveRaw.fov * diveScale * (1 - aim), gunDrop: diveRaw.gunDrop * diveScale, gunPush: diveRaw.gunPush * diveScale, tuck: diveRaw.tuck * diveScale };
    camera.position.set(position.x, vertical + Math.max(swimming()?SWIMMING.eyeHeight-.02:.4, visualEye - landingRoll.eyeDrop) - diveLook.eyeDrop, position.z);
    const view = recoilView(kick), pose = recoilPose(kick);
    camera.rotation.set(pitch + view.pitch + landingRoll.pitch + diveLook.pitch + (handsView.pitch + climb.pitch) * motionScale + stroke.pitch * swimScale + (conditions.dazed ? Math.sin(hud.elapsed * 8) * .018 : 0), yaw + view.yaw, landingRoll.bank + diveLook.roll + (handsView.roll + climb.roll) * motionScale + stroke.roll * swimScale + (bodyMotion.lean + slideWeight * .045) * motionScale * (1 - aim * .9), 'YXZ');
    camera.fov = aimWorldFov(aim * motionScale) + Math.max(Math.max(bodyMotion.sprint * 6, slideWeight * 8) * (1 - aim) * motionScale, diveLook.fov);
    // Something looked at with the look key is brought a little nearer, and the gun dips out of its way.
    camera.fov *= 1 - LOOK_AT.zoom * lookAt.closeness * motionScale;
    if (vehicles.mounted) updateVehicleCamera(dt);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const sway = Math.sin(gait) * (poseStance === 'prone' ? .025 : .014) * gaitWeight * (1 - aim * .94);
    const bodyFollow = (bodyMotion.compression * .35 + bodyMotion.eyeVelocity * -.012) * motionScale * (1 - aim * .8);
    // A laser that is switched off still weighs the gun down, but it no longer shows where the round goes.
    const fitted = specs[hud.weapon].accessories;
    spreadAngle = weaponSpread(bloom[hud.weapon], hud.weapon, aim, crouching, moving) * accessorySpreadScale(fittedWeaponDevices(weaponDevices, fitted).laser ? fitted : { ...fitted, rail: undefined }, aim);
    if (moving && !prone) spreadAngle *= specs[hud.weapon].handling?.walkingSpread ?? 1;
    if (bloom[hud.weapon].amount > .01) spreadAngle *= specs[hud.weapon].handling?.sustainedSpread ?? 1;
    spreadAngle *= slideSpread(slide);
    if(swimming()) spreadAngle=Math.max(spreadAngle,THREE.MathUtils.lerp(SWIMMING.spread,SWIMMING.aimSpread,aim));
    const spreadPixels = Math.tan(spreadAngle) * canvas.clientHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    hud.crosshairSpread = THREE.MathUtils.damp(hud.crosshairSpread, Math.max(3, spreadPixels), 20, dt);
    const state = loadout[hud.weapon], spec = specs[hud.weapon], empty = emptyReload[hud.weapon];
    const clockRemaining = state.reloadRemaining / reloadDuration(spec, empty, state);
    const remaining = 1 - reloadAnimationProgress(spec, 1 - clockRemaining, empty);
    const savedPose = reloadAnimationProgress(spec, state.reloadSaved ?? 0, empty);
    const intro = deploymentIntro.active ? deploymentIntro.frame(vertical + visualEye, pitch, deploymentRoof) : null;
    const readyProgress = intro?.weaponVisible ? intro.ready : undefined;
    if (intro) {
      const rackKick = readyProgress === undefined || motionPreference?.matches ? null : readyViewKick(readyProgress, specs[hud.weapon]);
      camera.position.set(position.x + intro.x, intro.height, position.z + intro.z); camera.rotation.set(intro.pitch + (rackKick?.pitch ?? 0), yaw + intro.yaw, rackKick?.roll ?? 0, 'YXZ'); camera.fov = intro.fov; camera.far = Math.max(800, intro.height + 400);
      camera.near = aerialNearPlane(intro.height, overviewHighest);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      rig.visible = intro.weaponVisible; playerBody.root.visible = false;
      if (hud.phase === 'deploying' && readyProgress !== undefined) {
        // The sounds land on the motion's own beats, the release as the bolt starts forward.
        const beats = readyBeats(specs[hud.weapon].id);
        if (readyProgress * READY_SECONDS >= beats.pull && readySound < 1) { handlingSound('BOLT BACK'); readySound = 1; }
        if (readyProgress * READY_SECONDS >= beats.release && readySound < 2) { handlingSound('CHAMBER'); readySound = 2; }
      }
    }
    canvas.dataset.deploymentIntro = hud.phase === 'deploying' ? intro?.stage ?? '' : '';
    canvas.dataset.deploymentCamera = JSON.stringify({ x: camera.position.x, y: camera.position.y, z: camera.position.z, pitch: camera.rotation.x, yaw: camera.rotation.y, fov: camera.fov, near: camera.near, far: camera.far, ready: readyProgress ?? null, speed: intro?.speed ?? 0, blur: intro?.blur ?? 0 });
    const progress = remaining > 0 ? 1 - remaining : null;
    const beltProgress = progress ?? (specs[hud.weapon].feed === 'belt' ? savedPose : 0);
    if (specs[hud.weapon].handling?.pairedMagazine) {
      const primary = weapons[hud.weapon]?.getObjectByName('g36-inspired__config-magazine-30');
      const mate = weapons[hud.weapon]?.getObjectByName('quartermaster-mate');
      if (primary && mate) { primary.position.x = state.pairReverse ? -.04 : 0; mate.position.x = primary.position.x + .04; }
    }
    const reloadStyle = getReloadStyle();
    canvas.dataset.reloadStyle = reloadStyle;
    const motion = readyProgress === undefined
      ? weaponReloadMotion(specs[hud.weapon].feed === 'belt' ? beltProgress : progress ?? 0, emptyReload[hud.weapon], specs[hud.weapon], reloadStyle)
      : readyMotion(readyProgress, handleSide(specs[hud.weapon].id), readyBeats(specs[hud.weapon].id));
      poseMP5Pair(weapons[hud.weapon], state.pairReverse === true);
    const energy = readyProgress === undefined
      ? reloadEnergy(specs[hud.weapon].feed === 'belt' ? beltProgress : progress ?? 0, emptyReload[hud.weapon], specs[hud.weapon], reloadStyle)
      : readyEnergy(readyProgress, specs[hud.weapon]);
    const energyScale = motionPreference?.matches ? .25 : 1;
    for (const axis of ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const) motion[axis] += energy[axis] * energyScale;
    canvas.dataset.readyAction = readyProgress === undefined ? '' : motion.action.toFixed(3);
    // A supported gun stays low for reloads; hands, magazine and feed cover
    // still perform their complete handling animation around the planted legs.
    const reloadTravel = 1 - (handling[hud.weapon]?.bipodDeployment ?? 0);
    // Canting rolls the weapon over until the offset dot stands upright on the
    // eye line: the eye goes to that sight's point, turned by the same roll.
    // Open sights on top of a scope only need the eye raised to them.
    const scopeSight = weapons[hud.weapon] ? getWeaponSight(weapons[hud.weapon]) : undefined;
    const offsetSight = scopeSight?.offset ?? scopeSight?.irons;
    cant = THREE.MathUtils.damp(cant, cantWanted && offsetSight && remaining <= 0 ? 1 : 0, 14, dt);
    if (cant < .001) cant = 0;
    viewCamera.fov = THREE.MathUtils.lerp(HIP_FOV, aimedSightViewFov(scopeSight, viewCamera.aspect, offsetSight ? cant : 0), aim);
    viewCamera.updateProjectionMatrix();
    const roll = offsetSight ? cant * offsetSight.roll : 0;
    const mainEyeX = scopeSight?.aimX ?? 0;
    const eyeX = offsetSight ? THREE.MathUtils.lerp(mainEyeX, offsetSight.aimX * Math.cos(roll) - offsetSight.aimHeight * Math.sin(roll), cant) : mainEyeX;
    const eyeY = THREE.MathUtils.lerp(handling[hud.weapon]?.aimHeight ?? .435, offsetSight ? offsetSight.aimX * Math.sin(roll) + offsetSight.aimHeight * Math.cos(roll) : 0, offsetSight ? cant : 0);
    const eyeDepth = THREE.MathUtils.lerp(handling[hud.weapon]?.aimDepth ?? -.47, offsetSight?.aimDepth ?? 0, offsetSight ? cant : 0);
    // Integral modes keep the parent gun's carry and fitted weight.
    const run = runningWeaponMotion(bodyMotion, specs[primaryWeaponFamily(hud.weapon)], aim, !!motionPreference?.matches);
    // A gun mode built into another gun is carried as that gun is.
    const heldId = specs[primaryWeaponFamily(hud.weapon)].id, atWork = { reload: progress, free: reloadTravel, empty: emptyReload[hud.weapon], ready: readyProgress };
    const hold = gunHold(heldId, { ...atWork, inspect: inspectElapsed === null ? null : inspectAt, look: inspecting, lookedAt: specs[hud.weapon].id });
    // Sliding, the gun rolls in across the chest, still pointed where the shots go.
    const slideCant = slideWeight * motionScale * (1 - aim);
    rig.position.set(THREE.MathUtils.lerp(hold.x, -eyeX, aim) + sway + run.x - slideCant * .05 + motion.x * reloadTravel + lookLagX,
      THREE.MathUtils.lerp(hold.y, -eyeY, aim) + Math.abs(sway) + run.y - slideCant * .03 - mantleWeight * motionScale * .16 + bodyFollow + motion.y * reloadTravel + lookLagY,
      THREE.MathUtils.lerp(hold.z, eyeDepth, aim) + run.z + pose.push + motion.z * reloadTravel + bodyMotion.surge * motionScale * (1 - aim));
    // The weapon carries the buck, the sideways half of the pattern and the roll
    // that goes with it; the camera only ever takes the view coupling above.
    // `recoilPose` sizes them; aiming in is the only thing damped here, because
    // a shouldered weapon is held against the shooter rather than by the hands.
    rig.rotation.set(hold.pitch * (1 - aim) + pose.pitch * (1 - aim * .8) + run.pitch + bodyFollow * 1.2 + motion.pitch * reloadTravel,
      hold.yaw * (1 - aim) + run.yaw + motion.yaw * reloadTravel + pose.yaw * (1 - aim * .6), hold.roll * (1 - aim) + run.roll + motion.roll * reloadTravel + pose.roll * (1 - aim * .5) + sway * .7 + roll * Math.max(aim, .35) + slideCant * .3);
    // Nose to a wall, the gun comes in to the chest and cants up across the body (viewmodel-wall-press). A picture only.
    const pressed = wallPress.update(dt, camera.getWorldPosition(pressEye), camera.getWorldDirection(pressAhead), hud.shots !== pressShots,
      hud.phase === 'playing' && !vehicles.active && !wet && progress === null && readyProgress === undefined && inspectElapsed === null ? (1 - aim) * reloadTravel * (1 - mantleWeight) : 0) * (motionPreference?.matches ? .4 : 1);
    pressShots = hud.shots; canvas.dataset.wallPress = pressed.toFixed(2);
    const wall = wallHold(specs[primaryWeaponFamily(hud.weapon)].id);
    rig.position.x += pressed * wall.x; rig.position.y += pressed * wall.y; rig.position.z += pressed * wall.z;
    rig.rotation.x += pressed * wall.pitch; rig.rotation.y += pressed * wall.yaw; rig.rotation.z += pressed * wall.roll;
    // The laser and torch are set for the gun as it is carried, so at rest they meet the crosshair.
    const atRest = gunHold(specs[primaryWeaponFamily(hud.weapon)].id);
    railZero(atRest.pitch * (1 - aim), atRest.yaw * (1 - aim), carryZero);
    railZero(atRest.pitch * (1 - aim) + pressed * wall.pitch, atRest.yaw * (1 - aim) + pressed * wall.yaw, shotZero);
    const inspection = inspectMotion(inspectElapsed === null || inspecting !== 'over' ? 0 : inspectAt), inspectShare = inspectElapsed === null ? smoothStep(inspectTail / INSPECT_CUT) : 1;
    // Keep the hands on the weapon; reduced motion uses a smaller turn and lift.
    const inspectScale = motionPreference?.matches ? .25 : 1;
    rig.position.x += inspection.x * inspectScale; rig.position.y += inspection.y * inspectScale; rig.position.z += inspection.z * inspectScale;
    rig.rotation.x += inspection.pitch * inspectScale; rig.rotation.y += inspection.yaw * inspectScale; rig.rotation.z += inspection.roll * inspectScale;
    if (inspectElapsed !== null) {
      const carried = gunHold(heldId, atWork);
      for (const axis of ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const) inspectAdded[axis] = hold[axis] - carried[axis] + inspection[axis] * inspectScale;
    } else if (inspectTail > 0) {
      // Cut short, the gun comes back in a few frames rather than in one.
      rig.position.x += inspectAdded.x * inspectShare; rig.position.y += inspectAdded.y * inspectShare; rig.position.z += inspectAdded.z * inspectShare;
      rig.rotation.x += inspectAdded.pitch * inspectShare; rig.rotation.y += inspectAdded.yaw * inspectShare; rig.rotation.z += inspectAdded.roll * inspectShare;
    }
    rig.position.y -= landingRoll.weaponDrop + mantleStow * .6 + diveLook.gunDrop + lookAt.closeness * .16; rig.position.z -= diveLook.gunPush;
    rig.rotation.x -= mantleStow * .55; rig.rotation.z += (mantleWeight - mantleStow) * motionScale * .3;
    rig.rotation.x -= landingRoll.tuck * .35 + diveLook.tuck;
    // A scoped gun trails a turn about its eyepiece: the lens stays on the aim
    // point while the tube swings, and the scope shadow follows from that.
    const scoped = !!scopeSight && scopeSight.magnification > 1.01 && hud.phase === 'playing' && !motionPreference?.matches && !vehicles.active;
    const trailing = hud.phase === 'playing' && !motionPreference?.matches && !vehicles.active;
    const turnLag = aimedTurnLag.update(dt, yawDelta, pitchDelta, trailing, heft);
    const turnLagWeight = scoped ? aim * (offsetSight ? 1 - cant : 1) : 0;
    // At the hip the whole gun swings behind the turn, by its weight. Unmagnified sights get
    // nothing on aim: with no eyepiece to pivot about, any swing would move them off the shot.
    const hipTurn = trailing ? (1 - aim) * hipTurnShare(heft) : 0;
    rig.rotation.x += turnLag.pitch * hipTurn; rig.rotation.y += turnLag.yaw * hipTurn;
    if (debugDatasets) canvas.dataset.hipTurnLag = JSON.stringify([+(turnLag.yaw * hipTurn).toFixed(5), +(turnLag.pitch * hipTurn).toFixed(5), +heft.toFixed(3)]);
    // Strafes, jumps and landings swing it the same way, and a shot drives it back at the eye.
    // The eye's own climb is read off the camera, so stance changes count too.
    const eyeClimb = lastEyeY !== undefined && dt > 0 ? (camera.position.y - lastEyeY) / dt : 0;
    lastEyeY = camera.position.y;
    const thrown = scopeSway.update(dt, { lateralSpeed: sideSpeed, verticalSpeed: eyeClimb, jolt: scopeJolt }, scoped);
    scopeJolt = 0; scopeRelief = thrown.relief;
    const swayTilt = scopeSwayTilt(thrown, scoped ? scopeEyeBox(scopeSight!.magnification).gain : 0);
    const tiltYaw = turnLag.yaw + swayTilt.yaw, tiltPitch = turnLag.pitch + swayTilt.pitch;
    // The few millimetres the gun slides behind a turn would move the eye across the eyepiece on a different clock.
    rig.position.x -= lookLagX * turnLagWeight; rig.position.y -= lookLagY * turnLagWeight;
    if (scopeSight && turnLagWeight > 0 && (tiltYaw || tiltPitch)) {
      // The lens keeps its place in the rig, so last frame's matrices locate it in this frame's pose.
      rig.worldToLocal(scopeSight.lens.getWorldPosition(turnLagPivot));
      rig.updateMatrix(); turnLagPivot.applyMatrix4(rig.matrix);
      turnLagTurn.setFromEuler(turnLagAngles.set(tiltPitch * turnLagWeight, tiltYaw * turnLagWeight, 0));
      rig.position.sub(turnLagPivot).applyQuaternion(turnLagTurn).add(turnLagPivot);
      rig.quaternion.premultiply(turnLagTurn);
    }
    if (debugDatasets) { canvas.dataset.aimedTurnLag = JSON.stringify([turnLag.yaw * turnLagWeight, turnLag.pitch * turnLagWeight]); canvas.dataset.scopeTilt = JSON.stringify([tiltYaw * turnLagWeight, tiltPitch * turnLagWeight]); }
    const reachForPouch = !spec.handling?.pairedMagazine || (state.reloadSeconds ?? 0) >= 2.35;
    if (reachForPouch && state.reloadSlot !== undefined && state.reloadSlot >= 0) {
      const pocketPose = pouchWeaponOffset(specs[hud.weapon].feed === 'belt' ? beltProgress : progress, emptyReload[hud.weapon]);
      rig.position.x += pocketPose.x; rig.position.y += pocketPose.y; rig.position.z += pocketPose.z;
      rig.rotation.y += pocketPose.yaw; rig.rotation.z += pocketPose.roll;
    }
    viewScene.updateMatrixWorld(true);
    const reaching = reachForPouch && state.reloadSlot !== undefined && (progress !== null || state.magazineOut);
    const sourceMagazine = state.pendingMagazine ?? state.magazineInventory?.slots[state.reloadSlot ?? -1] ?? (state.reserveMagazine ? { ...state.reserveMagazine, capacity: magazineCapacity(state, specs[hud.weapon]) } : undefined);
    const source = reaching && sourceMagazine ? playerBody.magazineSource(state.reloadSlot!, sourceMagazine) : null;
    // The foreground camera can use a narrower FOV than the body camera. Match
    // projections so the palm contacts the visible magazine, including during ADS exit.
    const projectionScale = Math.tan(THREE.MathUtils.degToRad(viewCamera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const worldToView = source ? new THREE.Matrix4().makeScale(projectionScale, projectionScale, 1).multiply(camera.matrixWorldInverse) : null;
    handling.forEach((model, i) => model.update(i === hud.weapon ? progress : null, emptyReload[i],
      i === hud.weapon ? { prone: prone && hud.phase === 'playing', grounded: onGround, speed, eyeHeight: bodyMotion.eye, dt } : undefined, i === hud.weapon ? readyProgress : undefined,
      i === hud.weapon ? { source: source && worldToView ? { ...source, worldToView } : undefined, magazineOut: state.magazineOut === true, pending: !!state.pendingMagazine, capacity: state.pendingMagazine ? specs[i].capacity : magazineCapacity(state, specs[i]), baseCapacity: specs[i].capacity, saved: savedPose } : undefined,
      { rounds: magazineRounds(loadout[i], specs[i]), capacity: magazineCapacity(loadout[i], specs[i]),
        ...(i === hud.weapon && (specs[i].action === 'bolt' || specs[i].feed === 'belt') && loadout[i].cooldown > 0 && !loadout[i].reloadRemaining && !loadout[i].magazineOut
          ? { cycle: 1 - loadout[i].cooldown / specs[i].interval } : {}), open: !isChambered(loadout[i]), ...(i === hud.weapon ? { dt, shot: hud.shots, trigger: trigger && hud.phase === 'playing' } : {}) }, reloadStyle,
      i === hud.weapon && inspectShare > 0 && inspecting !== 'over' ? { look: inspecting, progress: inspectAt, share: inspectShare } : undefined));
    if (switching?.phase === 'stow' && loadout[heldFamily].magazineOut) {
      const magazine = weapons[heldFamily].getObjectByName(`${FPS_WEAPONS[heldFamily].id}__magazine`);
      if (magazine) magazine.visible = false;
    }
    if (debugDatasets) canvas.dataset.magazineAmmo = JSON.stringify(weapons[hud.weapon] ? magazineAmmoState(weapons[hud.weapon]) : []);
    if (debugDatasets) canvas.dataset.beltAmmo = JSON.stringify(handling[hud.weapon]?.beltAmmo ?? null);
    if (debugDatasets) { canvas.dataset.beltFeed = String(handling[hud.weapon]?.beltFeed ?? ''); canvas.dataset.beltSway = String(handling[hud.weapon]?.beltSway ?? ''); canvas.dataset.looseParts = JSON.stringify(handling[hud.weapon]?.looseParts ?? null); }
    if (debugDatasets) canvas.dataset.actionTravel = (handling[hud.weapon]?.boltTravel ?? 0).toFixed(4);
    if (debugDatasets) canvas.dataset.boltCycle = JSON.stringify(handling[hud.weapon]?.boltCycle ?? null);
    if (debugDatasets) canvas.dataset.beltReload = JSON.stringify(handling[hud.weapon]?.beltReload ?? null);
    if (debugDatasets) canvas.dataset.reloadReach = JSON.stringify(handling[hud.weapon]?.reloadReach ?? null);
    if (debugDatasets) canvas.dataset.magazineInventory = JSON.stringify({ slots: state.magazineInventory?.slots, reloadSlot: state.reloadSlot, pending: state.pendingMagazine ?? null, capacity: magazineCapacity(state, specs[hud.weapon]), spares: spareMagazines(state) });
    // A supply in the hands takes the weapon down and out of view while it is used.
    if (grenadeHeld) grenadeInHands = grenadeHeld.id;
    else if (grenadeInHands) { grenadeAfter ??= { id: grenadeInHands, elapsed: 0, thrown: false, under: 0 }; grenadeInHands = null; }
    if (grenadeAfter && (!rig.visible || supplyUse)) grenadeAfter = null;
    if (grenadeAfter) { grenadeAfter.elapsed += dt; if (grenadeAfter.elapsed >= (grenadeAfter.thrown ? GRENADE_RECOVERY_SECONDS : GRENADE_STOW_SECONDS)) grenadeAfter = null; }
    grenadeUnder = THREE.MathUtils.damp(grenadeUnder, (grenadeHeld?.under ?? (ads || touchAim)) ? 1 : 0, 14, dt);
    grenadeHands.wear(grenadeSet('grenade-frag', equipment.grenadeSkin));
    const grenadeMotion = grenadeHands.update(grenadeHeld
      ? { id: grenadeHeld.id, hold: { ready: grenadeHeld.ready, cooked: grenadeHeld.cooked, pinned: grenadeHeld.pinned, swingAt: grenadeHeld.swingAt, under: grenadeUnder, fuseLeft: itemById(grenadeHeld.id)!.grenade!.fuse - grenadeHeld.cooked } }
      : grenadeAfter ? { id: grenadeAfter.id, release: grenadeAfter } : null, viewCamera.aspect);
    if (grenadeHeld && (grenadeMotion?.weaponDown ?? 1) >= 1) rig.visible = false;
    advanceKnife(knife, { out: knifeOut, behind: knifeOut && atTheirBack() }, dt);
    const gestureDown = gestureHand.update(gesture, viewCamera.aspect); if (gestureDown >= 1) rig.visible = false;
    const carryDown = carryHands?.update(carried, gait, gaitWeight, viewCamera.aspect) ?? 0; if (carryDown >= 1) rig.visible = false;
    carryHands?.root.position.set(sway + lookLagX, Math.abs(sway) + bodyFollow + lookLagY, 0);
    gestureHand.root.position.set(sway + lookLagX + run.x * .4, Math.abs(sway) + bodyFollow + lookLagY + run.y * .4, run.z * .4);
    const knifeMotion = knifeHands.update(knife, hud.elapsed, viewCamera.aspect);
    if ((knifeMotion?.weaponDown ?? 0) >= 1) rig.visible = false;
    knifeHands.root.position.set(sway + lookLagX + run.x * .6, Math.abs(sway) + bodyFollow + lookLagY + run.y * .6, run.z * .6); knifeHands.root.rotation.set(run.pitch * .6, run.yaw * .6, run.roll * .6);
    if (debugDatasets) canvas.dataset.knife = JSON.stringify({ out: knifeOut, up: +knife.up.toFixed(2), over: +knife.over.toFixed(2), stroke: knife.stroke });
    const supplyMotion = supplyHands.update(rig.visible && supplyUse ? supplyUse.profile.style : null, supplyUse ? supplyProgress(supplyUse) : 0, supplyUse?.id, viewCamera.aspect);
    const placementTarget = rig.visible && ammoPlacement ? playerBody.magazineSource(ammoPlacement.slot, ammoPlacement.magazine) : null;
    const packing = placementTarget && ammoPlacement ? ammoPlacementHands.update(ammoPlacement, { ...placementTarget, reachScale: Math.min(1, viewCamera.aspect),
      worldToView: new THREE.Matrix4().makeScale(projectionScale, projectionScale, 1).multiply(camera.matrixWorldInverse) }) : null;
    const supply = packing ?? supplyMotion;
    if (debugDatasets) canvas.dataset.ammoPlacement = JSON.stringify({ animation: ammoPlacementHands.debug, visible: ammoPlacementHands.root.visible, queued: ammoPlacements.count, hiddenSlots: ammoPlacements.hiddenSlots });
    // Both sets of hands ride the same sway as the weapon.
    const itemRun = grenadeHeld && !grenadeHeld.pinned ? .45 : 0;
    grenadeHands.root.position.set(sway + lookLagX + run.x * itemRun, Math.abs(sway) + bodyFollow + lookLagY + run.y * itemRun, grenadeHands.framingDepth + run.z * itemRun);
    grenadeHands.root.rotation.set(run.pitch * itemRun, run.yaw * itemRun, run.roll * itemRun);
    supplyHands.root.position.x = sway + lookLagX; supplyHands.root.position.y = Math.abs(sway) + bodyFollow + lookLagY;
    if (debugDatasets) canvas.dataset.utilityView = JSON.stringify({ supplyVisible: supplyHands.root.visible, supplyDepth: supplyHands.root.position.z, grenadeVisible: grenadeHands.root.visible, grenadeDepth: grenadeHands.root.position.z });
    handsView = knifeMotion?.view ?? grenadeMotion?.view ?? supply?.view ?? { pitch: 0, roll: 0 };
    // The support hand is the one on the ledge.
    const climbing = mantleHands.update(rig.visible && hud.phase === 'playing' ? mantle : null, camera, projectionScale);
    const pickupReach = pickupHands.update(dt, rig, viewCamera.aspect);
    if (debugDatasets) canvas.dataset.pickupGesture = pickupHands.id ?? '';
    const tucked = pickupReach || (supply && supply.weaponTuck > 0) || (climbing && climbing.release < 1) || wet ? handling[hud.weapon] ?? null : null;
    swimHands.update(swim, viewCamera.aspect);
    if (tuckedHandling !== tucked) { tuckedHandling?.setSupportHand(true); tucked?.setSupportHand(false); tuckedHandling = tucked; }
    const weaponTuck = supply?.weaponTuck ?? 0;
    if (weaponTuck > 0) { rig.position.x += weaponTuck * .03; rig.position.y -= weaponTuck * .15; rig.position.z += weaponTuck * .05; rig.rotation.x -= weaponTuck * .36; rig.rotation.y -= weaponTuck * .14; rig.rotation.z -= weaponTuck * .46; }
    if (swim.armed > .001) {
      // Swimming forward the pistol rides high with its muzzle up; going backward it stays levelled ahead; aiming overrides both.
      const held = swim.armed * (1 - aim), high = held * swim.stroke * (1 - swim.back), cover = held * swim.stroke * swim.back, beat = stroke.lift * motionScale;
      rig.position.x += high * .05 + cover * .02; rig.position.y += high * (.1 - beat * .035) + cover * (beat * .02 - .02) + held * (1 - swim.stroke) * stroke.bob * motionScale * .5;
      rig.position.z += high * .1; rig.rotation.x += high * (.75 - beat * .12) + cover * .05; rig.rotation.y += cover * .1; rig.rotation.z -= high * .25 - cover * beat * .08;
    }
    const weaponDown = Math.max(supply?.weaponDown ?? 0, grenadeMotion?.weaponDown ?? 0, knifeMotion?.weaponDown ?? 0, gestureDown, carryDown);
    if (weaponDown > 0) { rig.position.x += weaponDown * .12; rig.position.y -= weaponDown * .62; rig.rotation.x -= weaponDown * .9; rig.rotation.z -= weaponDown * .35; }
    if (switching) {
      const mount = playerBody.weaponMount(heldFamily);
      if (mount) {
        // The hands remain gripping the real held weapon as it travels to/from
        // its body mount. A shoulder waypoint clears the head for back slings.
        viewCamera.fov = camera.fov; viewCamera.updateProjectionMatrix();
        const bodyPose = carryViewPose(mount, camera, viewCamera);
        switchReady.position.copy(rig.position); switchReady.quaternion.copy(rig.quaternion); switchReady.scale.copy(rig.scale);
        const ready = switching.phase === 'stow' ? switchStart : switchReady;
        rig.position.copy(ready.position).lerp(bodyPose.position, switching.bodyWeight);
        rig.quaternion.copy(ready.quaternion).slerp(bodyPose.quaternion, switching.bodyWeight);
        rig.scale.copy(ready.scale).lerp(bodyPose.scale, switching.bodyWeight);
        const arc = Math.sin(Math.PI * switching.progress);
        const back = weaponCarryClass(specs[heldFamily]) === 'back-sling';
        rig.position.y += arc * (back ? .42 : .12);
        rig.position.x += arc * (back ? .20 : -.06);
        rig.position.z -= arc * .15;
      }
    }
    const visionDown = motionPreference?.matches ? 0 : visionMountPose(visionState.mount).weaponDown;
    rig.position.y -= visionDown * .48; rig.rotation.x -= visionDown * .24;
    canvas.dataset.supplyUse = supplyUse ? `${supplyUse.profile.style}:${supplyProgress(supplyUse).toFixed(2)}` : '';
    canvas.dataset.bipodDeployment = (handling[hud.weapon]?.bipodDeployment ?? 0).toFixed(3);
    const stage = reloadStage(remaining, emptyReload[hud.weapon], undefined, onlyLetGo(specs[hud.weapon].id));
    const contact = reloadSoundContact(previousReloadRemaining, remaining, emptyReload[hud.weapon], specs[hud.weapon].id, !!source);
    if (contact && hud.phase === 'playing') handlingSound(contact);
    if (contact === 'BOLT BACK' && specs[hud.weapon].action === 'bolt' && hud.shots > 0 && lastBoltCase !== hud.shots) { effects.eject({ eject: weapons[hud.weapon].getObjectByName(`${FPS_WEAPONS[hud.weapon].id}__socket_eject`), camera, carry }); lastBoltCase = hud.shots; }
    previousReloadRemaining = remaining > 0 ? remaining : 1;
    if (specs[hud.weapon].action === 'bolt' && state.cooldown > 0 && !state.reloadRemaining && readyProgress === undefined) {
      if (lastBoltShot !== hud.shots) { lastBoltShot = hud.shots; boltSoundStage = 0; }
      const cycle = 1 - state.cooldown / specs[hud.weapon].interval;
      if (cycle >= .16 && boltSoundStage < 1) { handlingSound('BOLT BACK'); boltSoundStage = 1; }
      if (cycle >= .36 && boltSoundStage < 2) { effects.eject({ eject: weapons[hud.weapon].getObjectByName(`${FPS_WEAPONS[hud.weapon].id}__socket_eject`), camera, carry }); lastBoltCase = hud.shots; boltSoundStage = 2; }
      if (cycle >= .58 && boltSoundStage < 3) { handlingSound('CHAMBER'); boltSoundStage = 3; }
    }
    canvas.dataset.aimProgress = aimProgress.toFixed(3); canvas.dataset.reloadStage = stage;
    canvas.dataset.weaponVisible = String(rig.visible);
    if (debugDatasets) canvas.dataset.movement = JSON.stringify({ speed: +speed.toFixed(3), eye: +bodyMotion.eye.toFixed(3),
      gait: bodyMotion.gait, sprint: bodyMotion.sprint, run, weaponPosition: rig.position.toArray(), weaponRotation: [rig.rotation.x, rig.rotation.y, rig.rotation.z], x: +position.x.toFixed(3), z: +position.z.toFixed(3), feet: +vertical.toFixed(3), grounded: onGround, stance: poseStance, impact: +bodyMotion.compression.toFixed(4), slide: slide.active, spread: +spreadAngle.toFixed(5) });
    viewScene.updateMatrixWorld(true);
  }
  /** Exposure, sun shadows and the weapon's own lights, from the hour and weather the world resolved to. */
  function lightView(dt: number) {
    const { lighting, key, ambient, shadows } = atmosphere.light;
    // A blackout takes the city's glow with it, which only shows at night.
    renderer.toneMappingExposure = lighting.exposure * (1 - .5 * blackout * lighting.shift);
    sunShadows.update(shadows, camera, lighting.key, dt, SHADOW_MAP_SIZE[getGraphicsSettings().shadowDetail]);
    nightLights.update(lighting, blackout, dt, camera, renderer, atmosphere.look?.uniforms);
    // The viewmodel lives in camera-local space. Rotate the shared sky with the
    // world camera so highlights stay fixed in the world when the player turns.
    viewScene.environment = world.scene.environment;
    viewScene.environmentIntensity = world.scene.environmentIntensity * .85;
    // Three negates these Euler angles when uploading the sampling matrix.
    viewScene.environmentRotation.copy(camera.rotation);
    viewScene.environmentRotation.x *= -1; viewScene.environmentRotation.y *= -1; viewScene.environmentRotation.z *= -1;
    wetView.update(dt, atmosphere.air.sheltered || underground() ? 0 : atmosphere.air.rain); setWeaponRain(getEnvironmentSettings().reducedEffects ? 0 : wetView.wetness, hud.elapsed);
    canvas.dataset.wetSurfaces = wetView.wetness.toFixed(3);
    viewSky.intensity = 2.1 * Math.min(1.25, ambient / .58) * atmosphere.light.skyVisibility;
    viewSky.color.copy(VIEW_SKY).lerp(viewTint.set(lighting.skyFill), lighting.shift);
    viewSky.groundColor.copy(VIEW_GROUND).lerp(viewTint.set(lighting.groundFill), lighting.shift);
    // The sun's shadow map never reaches the view scene, so the gun asks whether the sun reaches the eye.
    const sunlit = viewShade.update(dt, sunShadows.enabled, camera.getWorldPosition(shadeEye), lighting.key);
    weaponLight.intensity = 2.5 * Math.min(1.25, key / 1.12) * atmosphere.light.moonVisibility * sunlit;
    weaponLight.color.copy(VIEW_KEY).lerp(viewTint.set(lighting.keyColor), lighting.shift);
    weaponLight.position.set(lighting.key.x, lighting.key.y, lighting.key.z).applyQuaternion(viewQuaternion.copy(camera.quaternion).invert());
    lampLight.intensity = 3.2 * nightLights.lightAt(camera.position) + 1.5 * cellarHallLightAt(world.scene.userData.cellarLight, camera.position.x, camera.position.y, camera.position.z);
    lampLight.position.copy(UP).applyQuaternion(viewQuaternion);
    // Underground the gun is lit by what lights everything else there.
    const below = cellarLightAt(world.scene.userData.cellarLight, camera.position.x, camera.position.y, camera.position.z);
    if (below) {
      if (!below.well) weaponLight.intensity = 0;
      viewSky.intensity = below.level * .72; viewSky.color.set(below.color); viewSky.groundColor.copy(VIEW_GROUND); viewScene.environmentIntensity *= .35;
      lampLight.intensity = below.level * .55; lampLight.color.set(below.color);
    } else lampLight.color.set('#ffd9a6');
    canvas.dataset.sunShadows = String(sunShadows.enabled); canvas.dataset.shadowCasters = String(sunShadows.casters); canvas.dataset.timeOfDay = lighting.elevation.toFixed(1);
    canvas.dataset.shadowMapSize = String(sunShadows.mapSize);
    canvas.dataset.weaponSunlit = sunlit.toFixed(2);
    canvas.dataset.nightLights = `${nightLights.level.toFixed(2)}:${nightLights.lamps.length}`;
  }
  // Effects and the viewmodel never obstruct a gameplay ray.
  const gameplayRoot = (o: THREE.Object3D) => !o.userData.fpsEffect;
  function gameplayCandidates() {
    return world.scene.children.filter(gameplayRoot);
  }
  /** Rounds in flight, many rays a frame: refreshed once per frame in advanceRounds. */
  const roundIndex = createGameplayRayIndex(world.scene, gameplayRoot);
  const viewShade = createViewmodelSunShade(roundIndex), shadeEye = new THREE.Vector3();
  const wallPress = createViewmodelWallPress(roundIndex), pressEye = new THREE.Vector3(), pressAhead = new THREE.Vector3();
  let pressShots = 0;
  const surface = new THREE.Vector3();
  /**
   * The world-space normal of whatever a ray struck, for orienting an impact.
   * A raycast reports the face normal in the struck object's own space, so it
   * has to go through that object's normal matrix before it means anything in
   * the map; a hit with no face at all (a sprite, a degenerate triangle) falls
   * back to facing the shooter.
   */
  function surfaceNormal(hit: THREE.Intersection, direction: THREE.Vector3) {
    return impactSurfaceNormal(hit, direction, surface);
  }

  const impactKind = (hit: THREE.Intersection): ImpactKind => typeof hit.object.userData.fpsTarget === 'number' ? 'target' : 'surface';
  const splatRay = new THREE.Raycaster(), splatNormal = new THREE.Vector3();
  /**
   * Draws a round stopping on `hit`: the struck material picks its debris and
   * mark. A body bleeds, and throws a spatter onto whatever is close behind it.
   */
  function strike(hit: THREE.Intersection, direction: THREE.Vector3, energy: number, style?: string) {
    const normal = surfaceNormal(hit, direction), kind = impactKind(hit);
    const struck = kind === 'surface' ? hitFinish(hit, normal.y) : undefined, material = struck && SURFACE_LOOKS[struck.finish].sound;
    // Cosmetic rounds touch interpolated figures, equipment and friendly rigs.
    // Only the host's confirmed wound events may produce arena blood.
    if (arenaRuntime && material === 'flesh') return;
    // A narrow part of merged street furniture says how large a mark it has room for (street-fixtures.ts).
    effects.impact(hit.point, normal, kind, energy, style, struck?.finish, (hit.object.userData.markLimit as ((hit: THREE.Intersection) => number) | undefined)?.(hit), struck?.colour);
    const profile = (style ? publishedStyles.get(style)?.impact ?? weaponStyles.find(look => look.id === style)?.impact : undefined) ?? effects.style.impact;
    impactSound(hit.point, material ?? 'metal', energy, profile);
    if (material === 'flesh') bloodSpatter(hit.point, direction, energy);
  }
  /** For the bill: what this round marked, unless it was somebody or the ground. */
  function countDamage(hit: THREE.Intersection, direction: THREE.Vector3) {
    if (!arenaRuntime || impactKind(hit) !== 'surface') return;
    for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) if (node.userData.arenaActorId) return;
    const fixture = world.streetProps?.fixtureAt(hit.point);
    if (fixture) { damage.fixture(fixture.kind, fixture.index); return; }
    const normal = surfaceNormal(hit, direction);
    if (Math.abs(normal.y) < .7) damage.mark(hitSurface(hit, normal.y), hit.point);
  }
  function bloodSpatter(point: THREE.Vector3, direction: THREE.Vector3, energy: number) {
    splatRay.set(point, direction); splatRay.near = .05; splatRay.far = 2.4;
    const behind = visibleHits(splatRay, gameplayCandidates(), 8).find(next => !isWaterHit(next) && impactKind(next) === 'surface' && hitSurface(next) !== 'flesh');
    if (behind) {
      const reach = behind.distance / splatRay.far;
      effects.decal(behind.point, impactSurfaceNormal(behind, direction, splatNormal), 'blood', (.09 + reach * .14) * Math.min(1.4, Math.max(.5, energy)));
    }
  }
  const isWaterHit = (hit?: THREE.Intersection) => !!hit && isWaterObject(hit.object);
  /**
   * Water ends a shot's list of struck surfaces: a round that goes in breaks
   * up within a metre, and one that skims leaves along a new line that the
   * caller casts separately. Either way nothing behind the surface is reached.
   */
  function stopAtWater(hits: THREE.Intersection[]) {
    const index = hits.findIndex(hit => isWaterObject(hit.object));
    if (index >= 0) hits.length = index + 1;
    return hits;
  }
  /**
   * A round meets water: spray above the surface, a ripple in it where the
   * water can carry one, and the direction it skips off in if it came in
   * shallow enough to skip (see fps-splashes), or null if the water took it.
   */
  function meetWater(hit: THREE.Intersection, direction: THREE.Vector3, energy: number, weapon?: number, look?: ImpactProfile) {
    const normal = surfaceNormal(hit, direction);
    const skip = waterRicochet(direction, normal), profile = look ?? (weapon === undefined ? undefined : weaponStyles[weapon]?.impact);
    effects.splash(hit.point, direction, skip ? energy * .6 : energy, profile);
    impactSound(hit.point, 'water', skip ? energy * .6 : energy, profile);
    // A heavier round rocks the surface harder as well as throwing more spray.
    rippleWater(hit.object, hit.point.x, hit.point.z, waterImpactStrength(profile, skip ? energy * .6 : energy));
    if(getGraphicsSettings().lensEffects&&!vehicles.active){
      const eye=camera.getWorldPosition(new THREE.Vector3()),toward=hit.point.clone().sub(eye),distance=toward.length();
      const amount=waterSplashExposure(distance,toward.normalize().dot(camera.getWorldDirection(new THREE.Vector3())),Math.max(0,eye.y-hit.point.y));
      if(amount>.02){
        const start=hit.point.clone();start.y+=.12;const toEye=eye.clone().sub(start),range=toEye.length();toEye.normalize();
        if(facilityCover.distance(start,toEye,range)>=range-.12)lens.splash(Math.min(1,amount*energy*2.5),camera.aspect,getEnvironmentSettings().reducedEffects||!!motionPreference?.matches,hit.point.clone().project(camera).x*.5+.5);
      }
    }
    return skip;
  }
  /** A target is down: the chain, the callout and what it pays. */
  function targetDown(index: number) {
    const chain = registerElimination(killChain, hud.elapsed); killChain = chain; hud.chain = chain.count; if (chain.count >= 2 && !hud.muted) playTake('world-streak', .7);
    hud.callout = chain.label; calloutTime = hud.callout ? 2.4 : 0; hud.earnedXp += ELIMINATION_XP; hud.earned += ELIMINATION_CREDITS;
    options.onElimination?.(`${roundId}:kill:${hud.hits}`);
    comms.add('kills', pilotEnabled ? 'AI pilot' : 'You', `Target ${index + 1} eliminated${chain.label ? ' · ' + chain.label : ''}.`);
    announce(hud.callout, killChain.count);
  }
  /** People and pieces of thin cover a shot goes on through. */
  const pierceBudget = (weapon: number) => findTrait(specs[weapon].traits, 'penetration')?.surfaces ?? 0;
  /** Whoever a hit belongs to, however many meshes they are drawn with: a target, or somebody in a match. */
  const hitBody = (hit: THREE.Intersection): string | number | undefined => {
    for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) { if (typeof node.userData.fpsTarget === 'number') return node.userData.fpsTarget; if (node.userData.arenaActorId) return node.userData.arenaActorId; }
    return undefined;
  };
  const hullHit = (hit: THREE.Intersection) => { for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) if (node.userData.vehicleKind || node.userData.facilityId) return true; return !!vehicles.hitKind(hit.object); };
  const throughRay = new THREE.Raycaster();
  /** What a piercing round meets on this stretch, by the rule the match host goes by (round-through.ts). */
  function piercedPath(cast: THREE.Raycaster, passes: number, from: THREE.Object3D[], recursive: boolean, met?: Set<string | number>) {
    // Read before the next query, which reuses the list.
    const hits = visibleHits(cast, from, 40, false, false, recursive);
    return roundPath(hits, passes, hitBody, hit => {
      if (isWaterHit(hit) || hullHit(hit)) return null;
      throughRay.set(hit.point.clone().addScaledVector(cast.ray.direction, -.05), cast.ray.direction); throughRay.near = 0; throughRay.far = 2;
      return throughCover(roundIndex.query(throughRay), hit.point, cast.ray.direction, other => isVisibleHit(other) && hitBody(other) === undefined);
    }, met);
  }
  /** Raises a supply: the weapon goes down and `apply` runs at the commit point, unless the use is stopped first. */
  function beginSupply(name: string, id: string, profile: SupplyProfile, apply: () => boolean, fromBelt = false) {
    if (galloping() || weaponSwitch || swimming() || grenadeHeld || arenaConditionModifiers(conditions).frozen || supplyUse || hud.phase !== 'playing' || vehicles.active || hud.health <= 0 || hud.arenaSelf?.alive === false) return false;
    letGo(); stopInspect(); stopReload(); ads = false; touchAim = false; actualAim = false;
    supplyUse = { ...startSupplyUse(profile), name, id, fromBelt, apply };
    supplyGate = armReloadGate(trigger, sprintIntent); pullBuffer = 0;
    canvas.focus({ preventScroll: true }); publish();
    return true;
  }
  /** Stops a use. Before its commit point nothing was spent; after it, only the putting-away is skipped. */
  function endSupply() {
    if (!supplyUse) return;
    if (!supplyUse.committed) hud.message = `${supplyUse.name} put away.`;
    supplyUse = null; publish();
  }
  function stepSupply(dt: number) {
    if (!supplyUse) return;
    const use = supplyUse, before = supplyProgress(use), step = advanceSupplyUse(use, dt);
    // Plates have a sound for each beat of the job, with the seat on the commit point; the rest have the one.
    const cue = use.profile.style === 'plates' ? plateCue(before, supplyProgress(use)) : null;
    const heard = !!cue && handsSound(cue.group, cue.pan, cue.level);
    if (step.commit) { if (!heard) supplySound(use.profile.style); if (!use.apply()) { supplyUse = null; publish(); return; } }
    if (step.done) { supplyUse = null; publish(); }
  }
  function readyGrenade() {
    if (galloping() || weaponSwitch || swimming() || grenadeHeld || vehicles.active || hud.arenaSelf?.alive === false || performance.now() / 1000 - grenadeLastAt < .9) return;
    const item = grenadeChoice && supplies[grenadeChoice] > 0 ? itemById(grenadeChoice) : undefined;
    if (!item?.grenade) { hud.message = 'No throwable selected. Hold G to choose one.'; publish(); return; }
    if (!charges(item.id) || pendingUtility.has(item.id)) { hud.message = `${item.name} recharging. Hold G for another.`; publish(); return; }
    letGo(); stopInspect(); stopReload(); endSupply(); trigger = false; burstLeft = 0; pullBuffer = 0; ads = touchAim = false; beltSelected = 'grenade';
    grenadeHeld = { id: item.id, ready: 0, cooked: 0, pinned: false, swingAt: null, under: null, quick: false }; grenadeAfter = null; handsSound('hands-grenade-draw', .2); canvas.focus({ preventScroll: true }); publish();
  }
  /** One press takes the selected grenade out and throws it uncooked; one already in the hand goes too, unless fire is cooking it. */
  function quickThrow() {
    if (hud.mapExpanded || hud.proxyMenu) return;
    if (!grenadeHeld) useSelectedUtility('combat');
    if (grenadeHeld && !grenadeHeld.pinned) grenadeHeld.quick = true;
  }
  /** Letting go of fire starts the swing; the grenade leaves the hand at the end of it, still on the fuse clock. */
  function swingGrenade() {
    if (!grenadeHeld?.pinned || grenadeHeld.swingAt !== null) return;
    grenadeHeld.swingAt = Math.max(grenadeHeld.cooked, GRENADE_MIN_WINDUP); grenadeHeld.under = ads || touchAim;
    if (grenadeHeld.swingAt === grenadeHeld.cooked) handsSound('hands-grenade-throw', .25);
  }
  function releaseGrenade() {
    if (!grenadeHeld?.pinned) return;
    const held = grenadeHeld, spec = itemById(held.id)!.grenade!, cooked = Math.min(spec.fuse, held.cooked);
    const under = held.under ?? (ads || touchAim);
    const direction = playerGrenadeDirection(yaw, pitch, under);
    const input = { id: held.id, origin: { x: position.x, y: vertical + eyeHeight() - .15, z: position.z }, direction, under, cooked, ...(grenadeSet(held.id, equipment.grenadeSkin) ? { skin: equipment.grenadeSkin } : {}) };
    grenadeAfter = { id: held.id, elapsed: 0, thrown: true, under: grenadeUnder };
    // Run out of fuse or input mid-hold, the arm never swung until now.
    if (held.swingAt === null) handsSound('hands-grenade-throw', .25);
    if (grenadeHands.parts(held.id).spoon) handsSound('hands-grenade-spoon', .3);
    grenadeHeld = null; grenadeFireHeld = false; trigger = false; burstLeft = 0; pullBuffer = 0; ads = touchAim = false;
    const previousThrow = grenadeLastAt;
    grenadeLastAt = performance.now() / 1000;
    hud.message = 'Throwing grenade…'; publish();
    const throwRound = roundId;
    pendingUtility.add(held.id);
    const settled = (accepted: boolean) => {
      if (disposed || throwRound !== roundId) return;
      pendingUtility.delete(held.id);
      if (!accepted) { grenadeLastAt = previousThrow; hud.message = 'Grenade throw refused; item kept.'; publish(); return; }
      readyAt[held.id] = spendUtility(held.id, fullAt(held.id), hud.elapsed);
      hud.message = `${itemById(held.id)!.name} thrown.`; publish();
    };
    arenaRuntime?.throwGrenade(input, settled);
  }

  function chooseGrenade(id: string | null) {
    putKnifeAway();
    if (!id || !itemById(id)?.grenade || !supplies[id]) return;
    if (hud.phase !== 'playing' || grenadeHeld?.pinned) return;
    grenadeHeld = null; grenadeFireHeld = false;
    grenadeChoice = id; beltSelected = 'grenade'; grenadePicker = null; grenadeKeyAt = null; canvas.focus({ preventScroll: true }); publish();
  }
  function openGrenadePicker() {
    playMenuSound('hover');
    if (hud.phase !== 'playing' || hud.health <= 0 || hud.mapExpanded || hud.proxyMenu || pilotEnabled || wheel || recoveryPicker || grenadePicker || supplyUse || grenadeHeld?.pinned) return;
    const options = utilityOptions('combat', supplies); if (!options.length) { grenadeKeyAt = null; hud.message = 'No combat items carried.'; publish(); return; }
    recoveryKeyAt = null; grenadeKeyAt = null;
    grenadePicker = { x: 0, y: 0, slot: null, options }; trigger = false; burstLeft = 0; pullBuffer = 0; publish();
  }
  function closeGrenadePicker(pick = false) {
    if (!grenadePicker) return;
    const option = grenadePicker.slot === null ? undefined : grenadePicker.options[grenadePicker.slot]; grenadePicker = null;
    if (pick && option) chooseGrenade(option.id); else publish();
  }
  function pointGrenadePicker(dx: number, dy: number) {
    if (!grenadePicker) return;
    grenadePicker.x += dx; grenadePicker.y += dy;
    grenadePicker.slot = wheelSlot(grenadePicker.x, grenadePicker.y, grenadePicker.options.length); publish();
  }
  function releaseGrenadeKey() {
    const tapped = grenadeKeyAt !== null && performance.now() - grenadeKeyAt < UTILITY_HOLD_MS; grenadeKeyAt = null;
    if (grenadePicker) closeGrenadePicker(true); else if (tapped) useSelectedUtility('combat');
  }
  function activeGrenades(): readonly LiveGrenade[] { return hud.arena?.grenades ?? []; }
  function activeGrenadeEvents(): readonly GrenadeEvent[] { return hud.arena?.grenadeEvents ?? []; }
  function stepGrenadePlayer(dt: number) {
    if (grenadeKeyAt !== null && performance.now() - grenadeKeyAt >= UTILITY_HOLD_MS) { grenadeKeyAt = null; openGrenadePicker(); }
    if (grenadeHeld && hud.phase === 'playing') { grenadeHeld.ready += dt; if ((grenadeFireHeld || grenadeHeld.quick) && grenadeHeld.ready >= GRENADE_READY_SECONDS && !arenaConditionModifiers(conditions).frozen) { grenadeHeld.pinned = true; if (grenadeHeld.quick) swingGrenade(); } if (grenadeHeld.pinned) { const was = grenadeHeld.cooked; grenadeHeld.cooked += dt;
      if (was < GRENADE_PIN_OUT && grenadeHeld.cooked >= GRENADE_PIN_OUT && grenadeHands.parts(grenadeHeld.id).pin) handsSound('hands-grenade-pin', -.15);
      if (grenadeHeld.swingAt !== null && was < grenadeHeld.swingAt && grenadeHeld.cooked >= grenadeHeld.swingAt) handsSound('hands-grenade-throw', .25);
      if (grenadeHeld.cooked >= itemById(grenadeHeld.id)!.grenade!.fuse || grenadeHeld.swingAt !== null && grenadeHeld.cooked >= grenadeHeld.swingAt + GRENADE_SWING_SECONDS) releaseGrenade(); } }
    const snapshotTime = hud.arena?.elapsed ?? 0, now = Math.max(snapshotTime, eventClock);
    grenadeVisuals.update(activeGrenades(), activeGrenadeEvents(), now, snapshotTime); updateLiveProps(now);
    for (const bounce of grenadeBounces(activeGrenades(), grenadeMotion)) worldSound('combat-grenade-bounce', bounce.position, .5 + .5 * bounce.strength, 28);
    for (const event of activeGrenadeEvents()) {
      if (heardClouds.has(event.serial)) continue;
      heardClouds.add(event.serial);
      if (now - event.start < 1 && itemById(event.id)?.grenade?.effects.some(effect => effect.kind === 'cloud')) worldSound('combat-smoke-hiss', event.point, .9, 34);
    }
    hud.grenadeWarnings = activeGrenades().filter(g => { const d = Math.hypot(g.position.x - position.x, g.position.y - vertical - eyeHeight(), g.position.z - position.z); return !conditions.deafened && d <= grenadeDangerRadius(itemById(g.id)!.grenade!) + 2; }).map(g => ({ serial: g.serial, angle: Math.atan2(g.position.x - position.x, -(g.position.z - position.z)) + yaw, remaining: g.remaining }));
    for (const event of activeGrenadeEvents()) {
      const age = now - event.start;
      if (!seenGrenadeCues.has(event.serial)) {
        seenGrenadeCues.add(event.serial);
        const distance = Math.hypot(event.point.x - position.x, event.point.y - vertical - eyeHeight(), event.point.z - position.z);
        if (age < 1 && ['grenade-stun', 'grenade-whistle'].includes(event.id)) {
          const at = new THREE.Vector3(event.point.x, event.point.y, event.point.z); combatVisuals.blast(at, .2); combatAudio.boom(distance, .25);
          if (event.id === 'grenade-whistle' && distance < 14) {
            combatAudio.whistle(distance, .65);
            const address = options.encik?.() ?? encikAddress(fieldProfile), text = grenadeWhistleLine(address);
            hud.encikCallout = encik.announce(text, performance.now() / 1000, address.level >= 35 ? 'defers' : 'recruit');
            comms.add('radio', 'Encik', text);
          }
        }
      }
      for (const p of grenadePayloads(event)) {
        if (p.type === 'marker' && age <= p.until) hud.mapDangers.push({ id: `grenade-${event.serial}/${p.id}`, x: p.center.x, z: p.center.z, radius: p.radius, kind: 'ring' });
        if (p.type === 'cloud' && age <= p.until && Math.abs(vertical + eyeHeight() - event.point.y) < 6) {
          const effect = itemById(event.id)!.grenade!.effects.find(e => e.kind === 'cloud');
          const d = Math.hypot(position.x - p.center.x, position.z - p.center.z);
          if (d < p.radius && effect?.kind === 'cloud') {
            if (effect.blocksSight !== false) hud.cloudCover = { kind: p.dps ? 'gas' : 'smoke', amount: Math.min(1, (p.radius - d) / 2) };
          }
        }
      }
    }
    if (seenGrenadeCues.size > 2048) seenGrenadeCues.clear();
    if (conditions.deafened) hud.mapJammed = true;
    canvas.dataset.grenade = grenadeHeld ? `${grenadeHeld.id}:${grenadeHeld.pinned ? 'cooking' : 'ready'}:${grenadeHeld.cooked.toFixed(2)}` : '';
    canvas.dataset.grenades = String(activeGrenades().length); canvas.dataset.grenadeEvents = String(activeGrenadeEvents().length);
  }
  /** Programmatic quick recovery entry point; combat has its own selection. */
  function useQuickItem() { useSelectedUtility('recovery'); }
  function useSelectedUtility(group: UtilityGroup) {
    if (hud.phase !== 'playing' || pilotEnabled || hud.health <= 0 || wheel || recoveryPicker || grenadePicker || hud.mapExpanded || hud.proxyMenu) return;
    const id = group === 'recovery' ? recoveryChoice : grenadeChoice;
    const item = id ? itemById(id) : undefined;
    if (!item || !supplies[item.id]) { hud.message = `No ${group} utility selected. Hold ${group === 'recovery' ? 'F' : 'G'} to choose one.`; publish(); return; }
    if (group === 'recovery' && grenadeHeld && !grenadeHeld.pinned) { grenadeHeld = null; grenadeFireHeld = false; }
    useUtility(utilityKind(item)!, item.id);
  }
  function useUtility(kind: UtilityKind, selectedId?: string) {
    if(merlionOperating())return;
    if (hud.phase !== 'playing' || supplyUse || hud.health <= 0 || arenaConditionModifiers(conditions).frozen) return;
    putKnifeAway();
    if (kind === 'grenade') { readyGrenade(); return; }
    if (grenadeHeld) return;
    beltSelected = kind;
    const supply = selectedId ? itemById(selectedId) : pickUtility(kind, supplies, { health: hud.health, maxHealth: hud.maxHealth }, recoveryChoice);
    if (!supply?.effect) { hud.message = `No ${utilitySlot(kind)!.label.toLowerCase()} on the belt.`; publish(); return; }
    if (!charges(supply.id) || pendingUtility.has(supply.id)) { hud.message = `${supply.name} recharging. Hold F for another.`; publish(); return; }
    const { armor = 0, reserve = 0, ammoRefill } = supply.effect;
    // A meal with effects is worth eating at full health: the effects are why it was picked.
    const full = !ammoRefill && hud.health >= hud.maxHealth && (!armor || hud.armor >= equipment.armor) && (!reserve || !reserveRoom(loadout[hud.weapon])) && !(recoveryChoice && supply.foodEffects?.length);
    if (ammoRefill && !needsAmmoRefill(loadout[hud.weapon], specs[hud.weapon])) { hud.message = 'Weapon and rig ammunition already full.'; publish(); return; }
    if (reserve && !reserveRoom(loadout[hud.weapon])) { hud.message = 'Rig pouches full.'; publish(); return; }
    if (full) { hud.message = kind === 'food' ? 'Nothing to restore. Hold F to choose another recovery item.' : 'Nothing to restore right now.'; publish(); return; }
    if (!beginSupply(supply.name, supply.id, supplyProfile(supply), () => applyQuickItem(supply), true)) publish();
  }
  function applyQuickItem(supply: NonNullable<ResolvedLoadout['quickItem']>, onApplied?: () => void) {
    if (!supplies[supply.id] || !supply.effect || supply.effect.reserve && !reserveRoom(loadout[hud.weapon])) return false;
    const { health = 0, reserve = 0, ammoRefill } = supply.effect;
    if (ammoRefill && !needsAmmoRefill(loadout[hud.weapon], specs[hud.weapon])) return false;
    // In an arena the host heals, refills the inserts and starts the meal (it
    // owns health, and a guest's supplies); the reserve is this engine's own.
    if (!charges(supply.id) || pendingUtility.has(supply.id)) return false;
    const family = hud.weapon, useRound = roundId;
    const applied = (accepted: boolean) => {
      if (disposed || useRound !== roundId) return;
      pendingUtility.delete(supply.id);
      if (!accepted) { hud.message = 'Utility unavailable.'; publish(); return; }
      readyAt[supply.id] = spendUtility(supply.id, fullAt(supply.id), hud.elapsed);
      if (health) advanceSecondWind(hud, hud.maxHealth, 0);
      if (reserve || ammoRefill) ammoPlacementSource = 'pack';
      if (reserve) addReserveMagazines(loadout[family], 2);
      if (ammoRefill) refillAmmo(loadout[family], specs[family]);
      hud.message = `${supply.name} used.`;
      if (hud.weapon === family && hud.phase === 'playing' && hud.health > 0) onApplied?.();
      publish();
    };
    pendingUtility.add(supply.id);
    arenaRuntime?.useSupply(supply.id, applied);
    return true;
  }
  /** Stands the dummies as the host last said they are. */
  function updateRangeTargets(now = hud.elapsed) {
    const view = hud.arena?.range;
    if (!view) return;
    targets.forEach((target, i) => {
      const dummy = view.dummies[i]; if (!dummy) return;
      target.health = dummy.health; target.armor = dummy.armor; target.meter = dummy.meter; target.activation = dummy.activation; target.bar.update(dummy.health / target.maxHealth, target.tier.armor ? dummy.armor / target.tier.armor : 0); target.root.rotation.y = dummy.yaw;
      target.alive = dummy.phase === 'active' && !view.finished;
      const rise = rangeTargetRise(dummy, now), drop = rangeTargetDrop(dummy, now);
      // A field target a long way off is not drawn: there are dozens, and each is several draws.
      target.root.visible = (rise > 0 || drop !== null) && (i < laneTargets.length || Math.hypot(target.root.position.x - camera.position.x, target.root.position.z - camera.position.z) < 260);
      target.root.position.y = target.floor + (drop !== null ? .13 : .13 - (1 - rise) * 2.3);
      target.hinge.rotation.x = drop === null ? 0 : -Math.PI / 2 * (motionPreference?.matches ? 1 : drop);
      target.root.userData.fpsEffect = drop !== null;
      target.bar.mesh.visible = drop === null;
      target.collider.maxY = target.floor + rangeTargetHeight(dummy, hud.elapsed);
    });
  }
  /** What has happened to the range's dummies since the last frame: those put down, those shooting back, and the drill's end. */
  function syncRange(view: RangeView) {
    view.dummies.forEach((dummy, i) => {
      if (dummy.health > 0 || rangeFell.get(i) === dummy.activation) return;
      rangeFell.set(i, dummy.activation); hud.hits++; targetDown(i);
    });
    hud.incoming = !!view.fire?.aiming && hud.phase === 'playing';
    const shot = view.fire?.last;
    if (shot && view.fire!.shots !== rangeShots) {
      // Heard whether or not it finds you, and a near miss goes past the ear.
      const from = new THREE.Vector3(shot.from.x, shot.from.y, shot.from.z), direction = new THREE.Vector3(shot.aim.x, shot.aim.y, shot.aim.z).sub(from).normalize();
      otherShot(from, RANGE_FIRE.calibre, RANGE_FIRE.hull, 0, undefined, `target:${shot.i}`);
      const pass = new THREE.Raycaster(from, direction, .07, 100), stop = firstVisibleHit(pass, gameplayCandidates().filter(o => o !== targets[shot.i]?.root));
      bulletFlybys.pass(shot, from, stop?.point ?? pass.ray.at(100, new THREE.Vector3()), camera.position, 495, panTo, Math.max(0, camera.position.clone().sub(from).dot(direction)) / 495);
    }
    rangeShots = view.fire?.shots ?? 0;
    if (view.finished && hud.phase === 'playing' && hud.health > 0) finishRange(view.early);
  }
  function finishRange(early: boolean) {
    if (!practiceRange || hud.phase !== 'playing' && hud.phase !== 'paused' || hud.health <= 0) return;
    if (early) arenaRuntime?.endRangeDrill();
    if (drillMode === 'timed' && !early) hud.elapsed = RANGE_DURATION;
    hud.phase = 'complete'; hud.incoming = false; clearInput(); endSupply(); radioCall('complete'); if (!hud.muted) playTake('world-objective', .8);
    if (drillMode === 'classic' || drillMode === 'timed' && !early && hud.hits > 0) {
      // A classic drill is the lane: field targets cleared along the way are paid as they fall, and are not part of its count.
      const reward: ExerciseReward = { id: roundId, hits: drillMode === 'classic' ? laneTargets.length : hud.hits, shots: hud.shots, landed: Math.min(hud.landed, hud.shots), elapsed: hud.elapsed, combat: !!options.combat, drill: drillMode, targetCount: laneTargets.length };
      hud.earned += rewardAmount(reward); hud.earnedXp += completionXp(reward); options.onComplete?.(reward);
    }
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    publish();
  }
  function setRangeDrill(mode: RangeDrillId) {
    if (!practiceRange || !validRangeDrill(mode) || mode === drillMode || !['ready', 'complete', 'defeated'].includes(hud.phase)) return;
    drillMode = mode; if (rangeSetup) rangeSetup.drill = mode; arenaRuntime?.setRangeDrill(mode); reset();
  }
  function endDrill() { if (drillMode !== 'classic') finishRange(true); }
  function canResupply() {
    if (!rangeStation || hud.phase !== 'playing' || hud.health <= 0 || vehicles.active || grenadeHeld || supplyUse || Math.abs(vertical - rangeStation.root.position.y) > 1 || Math.hypot(position.x - rangeStation.point.x, position.z - rangeStation.point.z) > 3.2) return false;
    const from = { x: position.x, y: vertical + eyeHeight(), z: position.z }, to = rangeStation.root.position, dx = to.x - from.x, dz = to.z - from.z, dy = to.y + .7 - from.y, length = Math.hypot(dx, dy, dz);
    if (length < .1) return true;
    const ray = new THREE.Raycaster(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3(dx / length, dy / length, dz / length), .05, Math.max(.05, length - .15));
    return !firstVisibleHit(ray, world.scene.children.filter(o => o !== rangeStation.root && !o.userData.fpsEffect));
  }
  function resupplyRange() {
    if (!canResupply()) return;
    stopInspect(); endSupply();
    ammoPlacementSource = 'supply';
    const refill = resupplyEquipment(loadout, specs, equipment.carriedFamilies, supplies, rangeStock, carrierAccessible());
    if (refill.rounds || refill.items) pickupSound('combat-pickup-ammo');
    hud.message = refill.rounds || refill.items ? `Range resupply · +${refill.rounds} rounds in rig / reserve stock · +${refill.items} grenades / utilities. Free practice stock; reload to load ammunition.` : 'Range equipment already stocked. Reload to load ammunition.';
    arenaRuntime?.setFieldSupplies(supplies);
    comms.add('system', 'Range', hud.message); publish(); canvas.focus({ preventScroll: true });
  }
  /** The rack gun under the crosshair, its card, and what E would do with it. */
  function updateRackFocus() {
    if (!rangeArmory || !armoryProfile) return;
    const carried = carriedVariants(equipment);
    const able = hud.phase === 'playing' && hud.health > 0 && !vehicles.active && !grenadeHeld && !supplyUse;
    const next = able ? focusRack(rangeArmory.available(carried), { ...position, y: vertical }, camera.position, camera.getWorldDirection(rackLook)) : null;
    if (next !== focusedRack) rangeArmory.focus(next);
    focusedRack = next;
    if (!next) { hud.lootCard = null; hud.lootPrompt = ''; rackCardKey = ''; return; }
    const profile = armoryProfile(), family = next.item.family!;
    const key = `${next.id}|${hud.weapon}|${specs.map(spec => spec.equipment.variant).join()}|${equipment.carriedFamilies.join()}`;
    if (key !== rackCardKey || !rackCard) {
      rackCardKey = key;
      const guns = equipment.carriedFamilies.map(index => ({ family: index, spec: specs[index], reserve: loadout[index].reserve, magazines: spareMagazines(loadout[index]), room: availableMagazineSlots(loadout[index]).length }));
      const card = lootCard({ id: next.id, kind: 'weapon', name: next.item.name, tier: next.item.tier, x: next.x, z: next.z, y: next.y, catalogId: next.id, amount: 1 } as FieldLoot, {
        weapons: specs, belt: supplies, carried: guns, inHand: hud.weapon, armor: hud.armor,
        variantOf: index => specs[index]?.equipment.variant ?? '',
        replaces: index => rangeArmoryPutDown(profile, equipment, index, hud.weapon),
        variantSpec: () => takeRangeArmoryWeapon(profile, equipment, next.id, hud.weapon)?.weapons[family] ?? null,
      });
      rackCard = { ...card, note: 'Training only · comes with full spare magazines · does not change your saved loadout' };
    }
    hud.lootCard = rackCard;
    hud.lootPrompt = `E · ${rackCard.action} ${rackCard.name}`;
  }
  function takeRangeWeapon() {
    if (!rangeArmory || !armoryProfile || !focusedRack || weaponSwitch || hud.phase !== 'playing' || hud.health <= 0 || vehicles.active || grenadeHeld || supplyUse) return;
    const item = focusedRack.item, family = item.family!, previous = equipment.weapons[family].name;
    const next = takeRangeArmoryWeapon(armoryProfile(), equipment, item.id, hud.weapon); if (!next) return;
    stopInspect(); stopReload(); endSupply();
    const previousSpecs = specs, previousCarry = equipment.carriedFamilies, sameHand = family === hud.weapon;
    equipment = next; specs = next.weapons;
    loadout = replacePooledWeapon(loadout, previousSpecs, previousCarry, specs, equipment.carriedFamilies, family);
    ammoPlacementSource = 'supply';
    resupplyEquipment(loadout, specs, equipment.carriedFamilies, supplies, { ammunition: true, supplies: {} }, carrierAccessible());
    if (comesWithCargoKit(item.id)) supplyProxyMagazines(loadout, family);
    keepShadersLinked(); undress.splice(0).forEach(dispose => dispose());
    weapons.forEach((model, index) => { undress.push(dressCarriedWeapon(model, specs[index])); weaponStyles[index] = effectStyleForWeapon(specs[index]); });
    if (sameHand) {
      ads = false; touchAim = false; cantWanted = false; cant = 0; resetWeaponRecoil();
      effects.attachMuzzle(muzzleSocket(weapons[family], FPS_WEAPONS[family].id)); effects.setStyles(weaponStyles, family);
    } else switchWeapon(family);
    arenaRuntime?.wearRange(equipment, supplies);
    rangeArmory.setCarried(carriedVariants(equipment));
    options.onLoadout?.(equipment);
    pickupSound('combat-pickup-weapon');
    hud.message = previous === item.name ? `${item.name} taken from the rack.` : `${item.name} taken from the rack. ${previous} is back in its place.`;
    comms.add('system', 'Range', hud.message); canvas.focus({ preventScroll: true }); publish();
  }
  /** Host rounds already drawn here, by id. */
  const seenRounds = new Set<number>();
  const seenImpacts = new Set<number>();
  /** Each arena figure's shot count when last heard, by id. */
  const heardShots = new Map<string, number>();
  /** Strike looks for other people's guns, built on first sight from the bore and damage the host publishes. */
  const publishedStyles = new Map<string, EffectStyle>();
  function publishedStyle(view: Pick<PublishedRound, 'calibre' | 'power'>) {
    const id = `round:${view.calibre}:${Math.round(view.power)}`;
    if (!publishedStyles.has(id)) {
      publishedStyles.set(id, { ...resolveEffectStyle({ caliberMm: view.calibre, damage: Math.max(1, view.power) }), id });
      // Registering keeps the weapon in hand as the active look.
      effects.setStyles([...weaponStyles, ...publishedStyles.values()], hud.weapon);
    }
    return id;
  }
  /** The air each kind of round moves, by bore, speed and muzzle: worked out once. */
  const roundAirs = new Map<string, RoundAir>();
  /** A vehicle's or a raider's rounds carry nobody's colours. An instant round's streak passes at the speed of a fast one. */
  const PLAIN_STREAK = streakPaint(ISSUED_STYLE), INSTANT_STREAK = 900;
  function airOfRound(calibre: number, velocity: number, muzzle?: MuzzleDevice) {
    const key = `${calibre}/${velocity}/${muzzle ?? ''}`; let air = roundAirs.get(key);
    if (!air) roundAirs.set(key, air = roundAir(calibre, velocity, muzzle));
    return air;
  }
  /** What a round leaves in the air: from the muzzle it is seen to leave, in the colours of whoever fired it. */
  const roundStreak = (round: InFlightRound): StreakRound => ({ origin: round.origin, start: round.muzzle, velocity: round.ballistics.velocity, drop: round.ballistics.drop, calibre: roundCalibre(round),
    paint: round.paint ?? PLAIN_STREAK, own: round.skipVehicle ? round.skipVehicle === vehicles.active : !round.style });
  const roundCalibre = (round: InFlightRound) => round.calibre ?? specs[round.weapon].caliberMm;
  /** Someone else's gun, whose round has just been seen: its muzzle is about an arm's length down the shot from the eye behind it. */
  function otherGunBlast(from: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }, key: string, calibre: number, velocity: number, muzzle?: MuzzleDevice) {
    gunBlast(world.scene, key, { x: from.x + direction.x * .6, y: from.y + direction.y * .6 - .12, z: from.z + direction.z * .6 }, direction, airOfRound(calibre, velocity, muzzle));
  }
  // Both ordinary flight and initial snapshot catch-up use cover-clipped paths.
  const passRay = new THREE.Raycaster(), passFrom = new THREE.Vector3(), passDirection = new THREE.Vector3();
  function hearRoundPass(round: InFlightRound, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) {
    if (!round.audiblePass || (round.skipVehicle && round.skipVehicle === vehicles.active)) return;
    const profile = round.style ? publishedStyles.get(round.style)?.impact : undefined;
    bulletFlybys.pass(round, from, to, camera.position, round.ballistics.velocity, panTo, 0, profile);
  }
  function hearCaughtUpRound(round: InFlightRound) {
    if (!round.audiblePass || round.time <= 0) return;
    const candidates = round.skipVehicle ? vehicleCandidates(round.skipVehicle) : gameplayCandidates().filter(o => o.userData.arenaActorId !== round.skipActor);
    const replay = createRound(0, round.weapon, round.origin, round.direction, round.ballistics);
    const count = Math.min(32, Math.max(1, Math.ceil(round.time / .02)));
    for (let i = 0; i < count; i++) {
      const step = advanceRound(replay, round.time / count, round.travelled);
      if (step.distance < 1e-6) break;
      passFrom.set(step.from.x, step.from.y, step.from.z);
      passDirection.set(step.to.x, step.to.y, step.to.z).sub(passFrom).normalize();
      passRay.set(passFrom, passDirection); passRay.near = 0; passRay.far = step.distance;
      const stop = firstVisibleHit(passRay, candidates);
      hearRoundPass(round, step.from, stop?.point ?? step.to);
      if (stop) break;
    }
  }
  /**
   * Steps every round still in the air and resolves whatever it reaches first.
   * `drawn`: called straight after the world was drawn, whose own matrix pass
   * left every shown object's matrix current, so rounds meet the scene as it is
   * on screen without paying for a second pass.
   */
  function advanceRounds(dt: number, drawn = false) {
    if (!rounds.length) return;
    // Rounds only ever strike visible objects, so hidden ones can keep their matrices.
    if (!drawn) world.scene.updateMatrixWorld();
    roundIndex.refresh(); effects.streaks.follow(rounds, roundStreak);
    for (let i = rounds.length - 1; i >= 0; i--) {
      const round = rounds[i], step = advanceRound(round, dt, round.range ?? weaponRange(specs[round.weapon]));
      if (step.distance > 1e-6) {
        roundDirection.set(step.to.x - step.from.x, step.to.y - step.from.y, step.to.z - step.from.z).normalize();
        roundRay.set(roundOrigin.set(step.from.x, step.from.y, step.from.z), roundDirection);
        roundRay.near = 0; roundRay.far = step.distance;
        // The host stops rounds at its props, so this screen's copy stops there too, unless it meets something nearer.
        const prop = propSites.length ? meetLiveProp(propSites, propStates, Math.max(hud.arena?.elapsed ?? 0, eventClock), step.from, roundDirection, step.distance) : undefined;
        if (prop) roundRay.far = prop.distance;
        // A round never strikes whoever fired it: their own figure or their own vehicle.
        // The vehicle list is a handful of roots searched recursively; otherwise
        // the frame's index gives a flat list of just what lies near the ray.
        const recursive = !!round.skipVehicle, skipActor = round.skipActor;
        const from = round.skipVehicle ? vehicleCandidates(round.skipVehicle) : roundIndex.query(roundRay,
          skipActor ? root => !gameplayRoot(root) || (!!skipActor && root.userData.arenaActorId === skipActor) : undefined);
        // Still coming out of the cover it met on an earlier stretch.
        const flown = round.travelled - step.distance; if (round.clear) roundRay.near = Math.min(roundRay.far, Math.max(0, round.clear - flown));
        const path = round.pierced > 0 ? piercedPath(roundRay, round.pierced, from, recursive, round.met ??= new Set()) : undefined;
        const segmentHits = stopAtWater(path?.struck ?? visibleHits(roundRay, from, 1, false, false, recursive));
        if (path && path.clear > -Infinity) round.clear = flown + path.clear;
        const lastHit = segmentHits[segmentHits.length - 1];
        const stopped = path ? path.stopped : segmentHits.length > 0;
        const stop = stopped ? lastHit : undefined;
        for (const kind of world.streetProps?.shoot(step.from, stop?.point ?? step.to) ?? []) damage.knocked(kind);
        shotPassed(world.scene, round.id, step.from, stop?.point ?? step.to, round.ballistics.velocity, airOfRound(roundCalibre(round), round.ballistics.velocity));
        hearRoundPass(round, step.from, stop?.point ?? step.to);
        if (stop) effects.streaks.end(round.id, stop.point);
        if (segmentHits.length) {
          // The host has the real round: this one only shows where it went.
          const look = round.style ?? weaponStyles[round.weapon]?.id;
          for (const hit of segmentHits) if (isWaterHit(hit)) meetWater(hit, roundDirection, 1, round.weapon, round.style ? publishedStyles.get(round.style)?.impact : undefined); else { strike(hit, roundDirection, 1, look); countDamage(hit, roundDirection); }
          if (stopped) { rounds.splice(i, 1); continue; }
          round.pierced -= segmentHits.length;
        }
        if (prop) {
          const at = roundOrigin.clone().addScaledVector(roundDirection, prop.distance), site = propSites[prop.i];
          const met = propFinish(site, world.liveProps?.sites.findIndex(s => s.x === site.x && s.z === site.z) ?? 0, at.y), sound = SURFACE_LOOKS[met.finish].sound;
          effects.streaks.end(round.id, at);
          // No mark: it would hang in the air once the thing has moved.
          effects.impact(at, roundDirection.clone().negate(), 'surface', .7, weaponStyles[round.weapon]?.id, met.finish, 0, met.colour); impactSound(at, sound, .8, effects.style.impact);
          rounds.splice(i, 1); continue;
        }
      }
      if (step.expired) { effects.streaks.end(round.id, step.to); rounds.splice(i, 1); }
    }
    effects.streaks.follow(rounds, roundStreak);
  }
  const vehicleRay = new THREE.Raycaster();
  const vehicleAimPoint = new THREE.Vector3();
  let vehicleAimTimer = 0;
  function vehicleCandidates(kind: VehicleKind) {
    // Cast from the gun, not the chase camera: nearby walls still stop rounds.
    return [...gameplayCandidates().filter(o => o !== vehicles.root && !hud.arena?.actors.some(a => a.vehicle && a.id === o.userData.arenaActorId)), ...VEHICLE_KINDS.filter(other=>other!==kind&&!vehicles.states[other].despawned).map(other=>vehicles.models[other])];
  }
  function aimVehicle() {
    const kind = vehicles.active; if (!kind || isDragonBoat(kind)) return;
    world.scene.updateMatrixWorld(true); vehicleRay.setFromCamera(center, camera);
    vehicleRay.far = VEHICLE_COMBAT[kind].range;
    const hit = firstVisibleHit(vehicleRay, vehicleCandidates(kind));
    vehicleAimPoint.copy(hit?.point ?? vehicleRay.ray.at(vehicleRay.far, new THREE.Vector3()));
    if (vehicles.canFire) vehicles.aim(vehicleAimPoint);
    const { origin, direction } = vehicles.gunLine();
    vehicleRay.set(origin, direction);
    const actual = firstVisibleHit(vehicleRay, vehicleCandidates(kind));
    const projected = (actual?.point.clone() ?? vehicleRay.ray.at(vehicleRay.far, new THREE.Vector3())).project(camera);
    hud.vehicleAimX = (projected.x + 1) * 50; hud.vehicleAimY = (1 - projected.y) * 50;
    hud.vehicleAimVisible = projected.z >= -1 && projected.z <= 1 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
  }
  /** The muzzle in the world, moved to where it is seen: the gun is drawn with a lens of its own, which an aimed sight does not narrow. */
  function seenMuzzle(muzzle?: THREE.Object3D | null) {
    if (!muzzle || vehicles.active) return undefined;
    const at = muzzle.getWorldPosition(new THREE.Vector3()), from = viewCamera.projectionMatrix.elements, to = camera.projectionMatrix.elements;
    at.x *= from[0] / to[0]; at.y *= from[5] / to[5]; const { x, y, z } = camera.localToWorld(at); return { x, y, z };
  }
  function shoot() {
    if(galloping() || merlionOperating() || weaponSwitch)return;
    if(swimming() && !swimmingCanFire(hud.weapon,carry.length())) return;
    if (vehicles.active && !vehicles.canUseFirearm || !hud.arenaSelf?.alive) return;
    const state = loadout[hud.weapon], weapon = specs[hud.weapon];
    if (canDryFire(state, weapon, dryFireSpent)) {
      burstLeft = 0; dryFireSpent = true; triggerSpent = true; pullBuffer = 0;
      hud.emptyFires++; emptyFireAudio.play(weapon); publish();
      return;
    }
    if (!pilotEnabled && triggerSpent && (weapon.fireMode === 'semi' || weapon.fireMode === 'burst' && !burstLeft)) return;
    if (!fireWeapon(state, hud.weapon, specs)) return;
    if (weapon.fireMode === 'burst') burstLeft = state.magazine > 0 ? (burstLeft || 3) - 1 : 0;
    hud.shots++; shotSound(specs[hud.weapon]); feel('fire', fireStrength(specs[hud.weapon].recoil)); loudUntil = performance.now() / 1000 + .45;
    if (!vehicles.active && !pendingBrass) pendingBrass = performance.now() / 1000 + .42 + Math.random() * .12;
    const recoilDamage = unsupportedRecoilDamage(specs[hud.weapon], prone, grounded(), stance() === 'crouch' && !slide.active);
    if (recoilDamage) {
      hud.message = `Unsupported .50 recoil: ${recoilDamage} damage before armor. Z / Prone to deploy the mount.`;
    }
    world.scene.updateMatrixWorld(true); ray.setFromCamera(center, camera);
    // A lit laser marks where the muzzle points, which sway, recoil and a turn can carry off the crosshair.
    // From the hip the round goes to the dot; the spread below is still thrown around it.
    const beam = laserLive && !vehicles.active ? railEmitters(weapons[hud.weapon], weapon).laser : undefined;
    if (beam) laserShotLine(ray.ray.direction, railDeviceAim(beam, camera, shotLaser, shotZero), smoothStep(aimProgress));
    const rangeLimit = weaponRange(specs[hud.weapon]);
    ray.near = 0; ray.far = rangeLimit;
    if (vehicles.mounted && vehicles.canUseFirearm) {
      const aimRay = ray.ray.clone();
      const hit = firstVisibleHit(ray, vehicleCandidates(vehicles.active!));
      const target = hit?.point ?? aimRay.at(rangeLimit, new THREE.Vector3());
      // Authority validates the seat, not a chase camera several metres away.
      const eye = seatPoint(vehicles.mounted, vehicles.seat!);
      ray.ray.origin.set(eye.x, eye.y, eye.z); ray.ray.direction.copy(target).sub(ray.ray.origin).normalize();
    }
    const shotOrigin = ray.ray.origin.clone();
    const shotCandidates = vehicles.active ? vehicleCandidates(vehicles.active) : gameplayCandidates();
    const dispersion = sampleShotSpread(spreadAngle);
    shotRight.set(1, 0, 0).applyQuaternion(camera.quaternion); shotUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    ray.ray.direction.addScaledVector(shotRight, dispersion.x).addScaledVector(shotUp, dispersion.y).normalize();
    ambientSky.startle(shotOrigin, .45, ray.ray.direction);
    triggerSpent = true; pullBuffer = 0;
    recordBloomShot(bloom[hud.weapon], hud.weapon);
    const muzzle = muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id);
    if (muzzle) { muzzle.getWorldPosition(muzzlePoint); camera.localToWorld(muzzlePoint); }
    else muzzlePoint.copy(camera.position);
    if (vehicles.active) muzzlePoint.copy(shotOrigin);
    const supportMultiplier = bipodRecoilMultiplier(specs[hud.weapon].bipod, handling[hud.weapon]?.bipodDeployment ?? 0, prone, grounded(), carry.length());
    const steadyScope = weapon.handling?.steadyBraced && (handling[hud.weapon]?.bipodDeployment ?? 0) >= .95 && prone && grounded() && carry.length() < .15;
    const recoilMultiplier = stanceRecoilMultiplier(slide.active ? 'stand' : stance(), grounded(), bodyMotion.eye) * supportMultiplier * (steadyScope ? .08 : 1) * recoilScale(foodEffects) * arenaConditionModifiers(conditions).recoil;
    recordRecoilShot(kick, specs[hud.weapon], hud.weapon, Math.random, recoilMultiplier);
    firearmShake.shot(specs[hud.weapon].recoil, recoilMultiplier); { const recoil = specs[hud.weapon].recoil; if (recoil > 0 && recoilMultiplier > 0) scopeJolt = Math.min(1.5, scopeJolt + Math.min(1.2, Math.sqrt(recoil / .018)) * Math.min(1, recoilMultiplier)); }
    shoulderMotion.shot(specs[hud.weapon], recoilMultiplier);
    canvas.dataset.recoilMultiplier = recoilMultiplier.toFixed(3);
    effects.fire({ recoil: specs[hud.weapon].recoil, eject: specs[hud.weapon].action === 'bolt' ? null : weapons[hud.weapon].getObjectByName(`${FPS_WEAPONS[hud.weapon].id}__socket_eject`), camera, carry });
    // The lower the gun is held the more of its blast the grass takes, and a bigger round has more of it.
    gunBlast(world.scene, 'self', muzzlePoint, ray.ray.direction, airOfRound(specs[hud.weapon].caliberMm, specs[hud.weapon].ballistics.velocity, specs[hud.weapon].accessories?.muzzle));
    if (isLauncherMode(hud.weapon)) {
      arenaRuntime?.shoot(shotOrigin, ray.ray.direction, hud.weapon, rangeLimit, prone);
      publish(); return;
    }
    // Every carried gun's round flies. In the arena the host flies the real one
    // and decides what it hit; this side flies a copy along the same arc to draw.
    if (needsFlight(specs[hud.weapon].ballistics)) {
      arenaRuntime?.shoot(shotOrigin, ray.ray.direction, hud.weapon, rangeLimit, prone);
      if (rounds.length < MAX_ROUNDS_IN_FLIGHT && !vehicles.active)
        rounds.push(Object.assign(createRound(++roundSerial, hud.weapon, shotOrigin, ray.ray.direction.clone(), specs[hud.weapon].ballistics, pierceBudget(hud.weapon)), { range: rangeLimit, muzzle: seenMuzzle(muzzle), paint: weaponStyles[hud.weapon] && streakPaint(weaponStyles[hud.weapon]) }));
      publish(); return;
    }
    // The host resolves the shot, so it only needs the nearest surface.
    const struck = stopAtWater(visibleHits(ray, shotCandidates, 1))[0];
    const hitActor = !!struck && hitBody(struck) !== undefined;
    arenaRuntime?.shoot(shotOrigin, ray.ray.direction, hud.weapon, struck ? Math.min(rangeLimit, struck.distance + (hitActor ? 0.7 : 0)) : rangeLimit, prone);
    const end = struck?.point ?? ray.ray.at(rangeLimit, new THREE.Vector3());
    { const shot = Object.assign(createRound(++roundSerial, hud.weapon, shotOrigin, ray.ray.direction.clone(), { velocity: INSTANT_STREAK, drop: 0 }), { muzzle: seenMuzzle(muzzle), paint: weaponStyles[hud.weapon] && streakPaint(weaponStyles[hud.weapon]) }); effects.streaks.follow([...rounds, shot], roundStreak); effects.streaks.end(shot.id, end); }
    // A skip off the water is spray only here.
    if (isWaterHit(struck)) meetWater(struck, ray.ray.direction, 1, hud.weapon);
    else if (struck) strike(struck, ray.ray.direction, 1, weaponStyles[hud.weapon]?.id);
    publish();
  }

  function sharedVehicleControls(): VehicleControls {
    const keys = drivingKeys();
    return { forward: Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown')),
      steer: Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft')),
      lift: Number(keys.has(' ')) - Number(keys.has('c') || keys.has('control')), brake: keys.has(' '), boost: keys.has('shift'),
      fire: (trigger || pullBuffer > 0) && hud.phase === 'playing' && vehicles.canFire,
      aim: { x: vehicleAimPoint.x, y: vehicleAimPoint.y, z: vehicleAimPoint.z } };
  }
  /** Figures nearer than this (divided by the sight's magnification) are posed every frame; further, every other frame. */
  const FIGURE_FULL_POSE_DISTANCE = 50;
  /** Generous enough that a figure's limbs and shadow are posed before they reach the edge of the view. */
  const FIGURE_VIEW_MARGIN = 2.5;
  const figureFrustum = new THREE.Frustum(), figureView = new THREE.Matrix4(), figureSphere = new THREE.Sphere(new THREE.Vector3(), FIGURE_VIEW_MARGIN);
  /** Past this, at no magnification, what the light gun leaves out is smaller than a pixel. */
  const FIGURE_GUN_DISTANCE = 14;
  let figureFullPose = FIGURE_FULL_POSE_DISTANCE ** 2, figureGunNear = FIGURE_GUN_DISTANCE ** 2;
  /** Reads the camera as last drawn: the margin covers a frame's turn. */
  function aimFigureDetail() {
    figureFrustum.setFromProjectionMatrix(figureView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const sight = weapons[hud.weapon] && cant <= .5 ? getWeaponSight(weapons[hud.weapon]) : undefined;
    const zoom = 1 + Math.max(0, (sight?.magnification ?? 1) - 1) * aimProgress;
    figureFullPose = (FIGURE_FULL_POSE_DISTANCE / zoom) ** 2; figureGunNear = (FIGURE_GUN_DISTANCE / zoom) ** 2;
  }
  const shotAt = new THREE.Vector3(), muzzleRight = new THREE.Vector3(), muzzleUp = new THREE.Vector3(), muzzleAhead = new THREE.Vector3(), STILL = { x: 0, y: 0, z: 0 }, othersStyles = new Map<string, EffectStyle>();
  /** Where each figure's muzzle was when it last fired, by id. */
  const firedFrom = new Map<string, THREE.Vector3>();
  /** The look of another person's gun, for its flash and its rounds. */
  function styleOfActor(actor: ArenaActor) {
    const variant = actor.variant ?? DEFAULT_VARIANTS[actor.weapon], key = `${variant}|${actor.skin ?? ''}`;
    let style = othersStyles.get(key); if (!style) { style = resolveEffectStyle({ variant, skin: actor.skin }); othersStyles.set(key, style); if (audio) void festiveShots.load(audio, actor.skin); }
    return style;
  }
  /** Somebody else's shot: fewer pieces the further off it is, and larger ones, so that it can still be seen down a street. */
  function drawOthersShot(muzzle: THREE.Object3D, actor: ArenaActor) {
    muzzle.updateWorldMatrix(true, false); muzzle.matrixWorld.extractBasis(muzzleRight, muzzleUp, muzzleAhead); muzzleAhead.negate(); shotAt.setFromMatrixPosition(muzzle.matrixWorld);
    const away = camera.position.distanceTo(shotAt), style = styleOfActor(actor); firedFrom.set(actor.id, (firedFrom.get(actor.id) ?? new THREE.Vector3()).copy(shotAt));
    if (away > 220 || figureDetail(shotAt) === FIGURE_POSE.none) return true;
    othersShots.emit({ at: shotAt, right: muzzleRight, up: muzzleUp, ahead: muzzleAhead, carry: STILL, power: 1.1, size: style.flare.size, shape: away < 45 ? style.flare.shape : undefined, aimed: 0,
      reduced: !!getEnvironmentSettings().reducedEffects, tint: othersShots.tint(style), share: away < 12 ? .7 : away < 40 ? .45 : .25, swell: Math.min(2.6, Math.max(1, away / 32)) });
    return true;
  }
  /** Vehicles whose guns have fired since the last frame. */
  const mountedShots: VehicleKind[] = [];
  /** A gun on a vehicle fires: a bigger flash than anything carried, and for those aboard the shake, the case and the light. */
  function drawMountedShot(kind: VehicleKind) {
    const muzzle = vehicles.muzzle(kind), v = vehicles.viewStates.find(state => state.kind === kind)!, aboard = kind === vehicles.active, heavy = VEHICLE_COMBAT[kind].caliberMm >= 12;
    muzzle.updateWorldMatrix(true, false); muzzle.matrixWorld.extractBasis(muzzleRight, muzzleUp, muzzleAhead); muzzleAhead.negate(); shotAt.setFromMatrixPosition(muzzle.matrixWorld);
    const away = camera.position.distanceTo(shotAt); if (away > 260) return;
    const carry = { x: -Math.sin(v.yaw) * v.speed, y: v.climb, z: -Math.cos(v.yaw) * v.speed }, behind = aboard && firstPersonVehicle() && vehicles.canFire;
    // Thrown wide, so that it is seen round the gun from behind the car as well.
    const wide = behind ? 1.15 : 2.1; muzzleRight.multiplyScalar(wide); muzzleUp.multiplyScalar(wide);
    // Straight behind the gun, less of the fire stands in front of what is being shot at.
    othersShots.emit({ at: shotAt, right: muzzleRight, up: muzzleUp, ahead: muzzleAhead, carry, power: 2, size: 1.3, aimed: behind ? .45 : 0, reduced: !!getEnvironmentSettings().reducedEffects,
      tint: othersShots.tint(ISSUED_STYLE), share: away < 25 ? 1 : away < 70 ? .6 : .35, swell: Math.max(behind ? 1.15 : heavy ? 2.1 : 1.7, Math.min(3.2, away / 28)) });
    if (away < 45) effects.mounted(muzzle, heavy ? 1.7 : 1.35, aboard ? { gun: vehicles.turret(kind), calibre: VEHICLE_COMBAT[kind].caliberMm, carry } : undefined);
    if (!aboard) return;
    firearmShake.shot(.036, vehicles.canFire ? 1 : .5);
    if (vehicles.canFire) feel('fire', fireStrength(.03));
  }
  function figureDetail(at: THREE.Vector3): FigurePose {
    figureSphere.center.set(at.x, at.y + 1, at.z);
    if (!figureFrustum.intersectsSphere(figureSphere)) return FIGURE_POSE.none;
    return camera.position.distanceToSquared(figureSphere.center) > figureFullPose ? FIGURE_POSE.half : FIGURE_POSE.full;
  }
  /** Whoever stopped the last step, told to the host so that a teammate knows to move over. */
  let leaningOn: string | undefined;
  function solidPeople() {
    const self = hud.arenaSelf, actors = hud.arena?.actors;
    const things: { x: number; y: number; z: number; id?: string; gap?: number; top?: number }[] = [];
    propSites.forEach((site, i) => { if (Math.abs(site.x - position.x) < 3 && Math.abs(site.z - position.z) < 3) { const b = livePropBody(site, propStates.get(i)); if (b) things.push(b); } });
    if (onRange) for (const t of targets) if (t.alive && Math.abs(t.root.position.x - position.x) < 3 && Math.abs(t.root.position.z - position.z) < 3)
      things.push({ x: t.root.position.x, y: t.floor + 1.75, z: t.root.position.z, gap: .7, top: t.collider.maxY });
    if (!self || !actors || vehicles.active || mountedHorse() || swimming() || prone || !bodySolid(self)) return things;
    for (const a of actors) if (a.id !== self.id && Math.abs(a.x - position.x) < 3 && Math.abs(a.z - position.z) < 3 && bodySolid(a)) things.push(a);
    return things;
  }
  /** The street props this match's host keeps, and what has become of them. */
  const propSites = options.arena?.environment?.liveProps ?? [], propHeard = new Set<string>();
  let propStates = new Map<number, LivePropState>();
  /** Sounds of a prop that come a moment after it starts to move, by the match's clock. */
  let later: { at: number; run(): void }[] = [];
  const damage = createDamageCount();
  // Dust is drawn unlit, so it is told how bright the sky and the sun or moon are here: their strength and how pale they are.
  const dustTint = new THREE.Color(), paleness = (hex: string) => { dustTint.set(hex); return dustTint.r * .21 + dustTint.g * .72 + dustTint.b * .07; };
  function skyLight() {
    const { key, ambient, lighting } = atmosphere.light;
    return Math.max(.02, ambient / .58 * paleness(lighting.skyFill) * .6 + key / 1.12 * paleness(lighting.keyColor) * .5);
  }
  world.liveProps?.lightBy(at => Math.min(1, skyLight() + nightLights.lightAt(at) * .4));
  /** The loudest running hydrant from here. */
  function hydrantNear() {
    let near = 0, pan = 0;
    for (const s of propStates.values()) { const site = propSites[s.i]; if (site?.kind !== 'hydrant' || s.phase !== 'leak') continue; const at = { x: site.x, y: site.y + 1, z: site.z }, close = 1 - camera.position.distanceTo(new THREE.Vector3(at.x, at.y, at.z)) / 32; if (close > near) { near = close; pan = panTo(at); } }
    return near > 0 ? { near, pan } : null;
  }
  /** Every car whose alarm is going, as loud as it is from here. */
  function hearAlarms(now: number) {
    const heard = [];
    for (const s of propStates.values()) { const site = propSites[s.i]; if (site?.kind !== 'car' || now >= (s.until ?? 0)) continue; const at = { x: site.x, y: site.y + 1, z: site.z }; heard.push({ key: `${s.i}/${s.at}`, style: s.i, level: Math.max(0, 1 - camera.position.distanceTo(new THREE.Vector3(at.x, at.y, at.z)) / 75) * (conditions.deafened ? .15 : 1), pan: panTo(at) }); }
    carAlarms.update(heard, hud.muted || hud.phase !== 'playing');
  }
  function updateLiveProps(now: number) {
    if (!propSites.length || !world.liveProps) return;
    const before = propStates; propStates = new Map((hud.arena?.props ?? []).map(s => [s.i, s]));
    world.liveProps.update(propSites, propStates, now); hearAlarms(now);
    const after = (delay: number, run: () => void) => later.push({ at: now + delay, run }); if (later.length) { const due = later.filter(l => l.at <= now); later = later.filter(l => l.at > now); for (const l of due) l.run(); }
    for (const s of propStates.values()) {
      const site = propSites[s.i], key = `${s.i}/${s.phase}/${s.at}`, broken = site?.kind === 'shutter' ? s.phase === 'gone' || s.tear ? 0 : undefined : site?.kind === 'hydrant' || site?.kind === 'car' || site?.kind === 'vending' ? s.holes?.[0]?.[2] : s.phase === 'gone' ? s.at : undefined;
      if (site && broken !== undefined) damage.live(site.kind, s.i, broken);
      // A can that is no longer there has been drunk, by whoever is standing over it.
      const had = before.get(s.i)?.cans ?? 0, gone = had & ~(s.cans ?? 0);
      for (let n = 0; gone && n < LIVE_PROP.cans; n++) if (gone & 1 << n) {
        const can = canPoint(site, n), mine = Math.hypot(can.x - position.x, can.z - position.z) < LIVE_PROP.grab + .4 && Math.abs(can.y - vertical) < 1.3 && hud.arenaSelf?.alive;
        worldSound('combat-pickup-food', { ...can, y: can.y + 1 }, mine ? 1 : .7, 16); if (mine) hud.message = `Cold drink · +${LIVE_PROP.drink} health`;
      }
      if (site?.kind === 'shutter') {
        const old = before.get(s.i), last = s.holes?.[s.holes.length - 1]?.[2] ?? -1, mid = { ...site, y: site.y + 1.2 };
        if (last > (old?.holes?.[old.holes.length - 1]?.[2] ?? -1) && now - last < 1) worldSound('impact-metal', mid, .9, 45);
        if (s.tear && !old?.tear && old || s.phase === 'gone' && old?.phase === 'leak') worldSound('world-vehicle-crash', mid, .7, 50);
        // The clatter all the way down or up, and the bang as it lands.
        if (!propHeard.has(key) && now - s.at < 1 && s.phase === 'leak') for (let n = 0; n < (s.shut ? 6 : 8); n++) after(n * (s.shut ? LIVE_PROP.fall / 6 : LIVE_PROP.lift / 8), () => worldSound('impact-metal', mid, s.shut ? .5 : .32, 40));
        if (!propHeard.has(key) && now - s.at < 1 && s.shut) after(LIVE_PROP.fall, () => worldSound('world-vehicle-door', { ...site, y: site.y + .2 }, 1, 45));
      }
      if (!site || propHeard.has(key)) continue; propHeard.add(key);
      // A cylinder hisses from the first hole; clouds make their own sound as they burst.
      if (site.kind === 'gas' && s.phase === 'leak' && now - s.at < 1) worldSound('combat-smoke-hiss', livePropPoint(site, s, now), 1, 40);
      const wounds = s.holes?.length ?? 0, fresh = wounds > (before.get(s.i)?.holes?.length ?? 0) && now - s.holes![wounds - 1][2] < 1;
      if (fresh && (site.kind === 'car' || site.kind === 'vending')) worldSound(wounds === 1 || site.kind === 'vending' ? 'impact-glass' : 'impact-metal', { ...site, y: site.y + 1 }, .9, 45);
      if (fresh && site.kind === 'hydrant') worldSound('impact-metal', { ...site, y: site.y + .7 }, 1, 45);
      if (fresh && site.kind === 'durian') worldSound('impact-wood', { ...site, y: site.y + 1.2 }, 1, 40);
      if (site.kind === 'durian' && s.phase === 'gone' && now - s.at < 1) { worldSound('world-dive-land', { ...site, y: site.y + .4 }, 1, 45); worldSound('impact-dirt', { ...site, y: site.y + .2 }, 1, 40); }
    }
    if (propHeard.size > 512) propHeard.clear();
  }
  function updateArena(dt: number) {
    if (!arenaRuntime) return;
    arenaRuntime.setConditions(atmosphere.light.lighting.shift, atmosphere.conditions.weather);
    aimFigureDetail();
    const oldLiftTime=hud.elapsed;
    let localLift=liftPassenger(getBuildingLifts(world.scene),{...position,y:vertical},oldLiftTime);
    const relativeFeet=localLift?vertical-liftSample(localLift,oldLiftTime).y:0;
    const frame = arenaRuntime.update(dt, {
      x: position.x, y: eyeHeight() + vertical, z: position.z, yaw, pitch,
      ...(horse && horse.zone === region && equipment.mobilityAid === WHITE_HORSE ? { horse: { x: horse.mounted ? position.x : horse.x, y: horse.mounted ? vertical : horse.y, z: horse.mounted ? position.z : horse.z, yaw: horse.mounted ? yaw : horse.yaw, mounted: horse.mounted, gallop: galloping() } } : {}),
      ...(localLift?{liftOffset:Math.max(.55,Math.min(2.65,relativeFeet+eyeHeight()))}:{}),
      waterFire: merlionOperating() && trigger && hud.phase==='playing',
      ...(leaningOn ? { against: leaningOn } : {}),
      ...(actualAim && swimming() ? { aiming: true } : {}),
      ...(vehicles.active ? { vehicleControls: sharedVehicleControls() } : {}),
      prone, weapon: hud.weapon, playing: hud.phase === 'playing', reloading: loadout[hud.weapon].reloadRemaining > 0,
      ...(supplyUse ? { supply: supplyProgress(supplyUse) } : {}), ...(knifeOut ? { knife: true } : {}), ...(lettingGo > 0 ? { letGo: true as const } : {}),
    });
    const previousSelf = hud.arenaSelf;
    if(frame.self?.alive && frame.snapshot)for(const l of getBuildingLifts(world.scene)){
      const threshold=liftDeparture(l,oldLiftTime,frame.snapshot.elapsed,{...position,y:vertical});
      if(threshold){position={x:threshold.x,z:threshold.z};if(threshold.board)localLift=l;}
    }
    if(frame.self?.alive && localLift && frame.snapshot) {
      vertical+=liftSample(localLift,frame.snapshot.elapsed).y-liftSample(localLift,oldLiftTime).y;
    }
    const wasOperating=merlionOperating();
    const nowOperating=!!frame.self?.alive && frame.snapshot?.merlion?.operator===frame.self?.id;
    if(wasOperating!==nowOperating){
      clearInput();velocityY=0;prone=false;keyboardCrouch.clear();
      if(frame.self){position={x:frame.self.x,z:frame.self.z};vertical=feetAt(frame.self, 1.75);}
      if(nowOperating&&frame.snapshot?.merlion){yaw=frame.snapshot.merlion.yaw;pitch=frame.snapshot.merlion.pitch;}
    }
    const receipt=frame.self?.merlionSupply;
    if(receipt && receipt.serial>(previousSelf?.merlionSupply?.serial??0)){
      const gun=specs[receipt.family],ammo=loadout[receipt.family];
      if(gun&&ammo)addReserveMagazines(ammo,1);
      hud.message='Merlion cache · field dressing applied (+25 health) · one spare magazine if a pouch is free.';
    }
    merlionRenderState=merlionPresentation.update(frame.snapshot?.merlion,dt,frame.snapshot?.tick??0,
      nowOperating&&hud.phase==='playing'&&frame.self?{id:frame.self.id,yaw,pitch}:undefined);
    merlionVisuals.update(merlionRenderState,dt);
    const previousMatch = hud.arena;
    // Hosts already reset synchronously in reset(); only guests adopt a remote rematch.
    const newRound = options.arena?.session.role === 'guest' && previousMatch && frame.snapshot && (frame.snapshot.tick < previousMatch.tick || (previousMatch.finished && !frame.snapshot.finished));
    if (newRound) {
      roundId = randomRoundId(); readyAt = {}; clearedHostTimers = {}; pendingUtility.clear(); grenadeLastAt = -Infinity;
      deploymentIntro.reset(); briefing.clear(); overviewZoom = 1; overviewPan = { x: 0, z: 0 };
      damage.reset(); hud.damage = undefined;
      hud.phase = 'ready'; hud.shots = hud.landed = hud.earned = hud.earnedXp = hud.chain = 0;
      hud.callout = ''; hud.message = ''; calloutTime = 0; killChain = { count: 0, lastAt: -Infinity };
      clearInput(); vehicles.reset(); stopVoice(); encik.reset(); matchAnnouncer.reset(); matchCalls.clear(); comms.clear(); hud.encikCallout = null; loadout = createPooledLoadout(specs, equipment.carriedFamilies);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    }
    const oldVehicle = vehicles.active, oldSeat = vehicles.seat;
    if (frame.snapshot?.vehicles && options.arena) {
      // Their rounds arrive with the snapshot's own and are drawn in flight; the shot itself is heard.
      for (const shot of vehicles.adoptShared(frame.snapshot.vehicles, options.arena.session.id, { elapsed: frame.snapshot.elapsed, delay: arenaRuntime.controlDelay })) {
        const gun = VEHICLE_COMBAT[shot.kind];
        if (shot.kind === vehicles.active) shotSound({ ...gun, mounted: true }, shot.origin); else otherShot(shot.origin, gun.caliberMm, gun.damage, 0, undefined, `vehicle:${shot.kind}`, undefined, undefined, true);
        mountedShots.push(shot.kind);
      }
      if (oldVehicle !== vehicles.active || oldSeat !== vehicles.seat) {
        if (vehicles.mounted && !restoreVehicleLook) {
          yaw = vehicles.mounted.yaw + seatFacing(vehicles.mounted.kind, vehicles.seat ?? 0); pitch = -.06;
        }
        // Arriving in the seat one crossed in is not boarding: what is held stays held.
        const boarding = !(restoreVehicleLook && vehicles.mounted); if (vehicles.mounted) restoreVehicleLook = false;
        velocityY = 0;
        vertical = !vehicles.active && frame.self ? feetAt(frame.self, 1.75) : 0;
        if (frame.self) position = { x: frame.self.x, z: frame.self.z };
        if (boarding) clearInput();
      }
      if (vehicles.mounted) position = { x: vehicles.mounted.x, z: vehicles.mounted.z };
    }
    if (frame.vehicleNotice) vehicles.setNotice(frame.vehicleNotice);
    facilityVisuals?.update(frame.snapshot?.facilities);
    if('controlStations' in world)(world as ReturnType<typeof buildHardpointWorld>).controlStations.update(frame.snapshot?.hardpoint);
    stores?.update(frame.snapshot?.stockTake);
    proxyVisuals.update(frame.snapshot?.proxies);
    if (matchDrops) {
      const drops = frame.snapshot?.weaponDrops ?? [], armor = frame.snapshot?.armorDrops ?? [], ids = new Set([...drops, ...armor].map(d => d.id));
      for (const id of renderedDrops) if (!ids.has(id)) { markers?.remove(id); renderedDrops.delete(id); }
      hud.fieldLoot = [...drops.map(drop => matchDropLoot(drop, region)), ...armor.map(drop => matchArmorLoot(drop, region))];
      for (const item of hud.fieldLoot) if (!renderedDrops.has(item.id)) { markers?.addDrop(item); renderedDrops.add(item.id); }
      const central = drops.find(drop => isCentralDrop(drop.id));
      if (central && frame.snapshot) markers?.updateCrateClaim(central, frame.snapshot.elapsed, dt);
      if (!frame.self?.weaponPickup) pickupSeen = 0;
      if (!frame.self?.armorPickup) armorPickupSeen = 0;
    }
    hud.arena = frame.snapshot; hud.arenaSelf = frame.self; hud.arenaConnected = frame.connected; hud.arenaStarted = frame.started;
    if (frame.started && !wasStarted && hud.phase === 'playing' && !hud.muted) playTake('world-match-start', .7);
    wasStarted = frame.started;
    for (const site of frame.snapshot?.facilities?.sites ?? []) {
      const before = siteOwners.get(site.id);
      if (siteOwners.has(site.id) && before !== site.owner && site.owner === frame.self?.faction && hud.phase === 'playing' && !hud.muted) playTake('world-objective', .8);
      siteOwners.set(site.id, site.owner);
    }
    const parachuting = !!frame.self?.parachuting;
    if (parachuting && !wasParachuting && !hud.muted) playTake('world-chute-open', .9);
    wasParachuting = parachuting;
    const myLift = frame.self?.lift ? getBuildingLifts(world.scene).find(lift => lift.id === frame.self!.lift) : undefined, liftMoving = !!myLift && frame.snapshot ? liftSample(myLift, frame.snapshot.elapsed).moving : false;
    if (wasInMovingLift && !liftMoving && myLift && !hud.muted) playTake('world-lift-ding', .8);
    wasInMovingLift = liftMoving;
    if (frame.self?.alive && frame.self.bailoutAt !== undefined && frame.self.bailoutAt !== previousSelf?.bailoutAt) {
      bailoutAge = Math.max(0, (frame.snapshot?.elapsed ?? frame.self.bailoutAt) - frame.self.bailoutAt);
      hud.message = 'Bailed out at speed · landing roll';
    }
    // The host's meals, copied: it runs the timers and the healing, and spent Ah Ma's save if she stepped in.
    if (frame.self?.conditions?.deafened && !conditions.deafened) stopVoice();
    conditions = structuredClone(frame.self?.conditions ?? {});
    foodEffects = Object.fromEntries(Object.entries(frame.self?.food ?? {}).map(([kind, effect]) => [kind, { ...effect! }]));
    const ahMaSaves = frame.self?.ahMaSaves ?? 0;
    if (ahMaSaves > ahMaSavesSeen) { hud.message = ahMaLine(frame.self!.health); comms.add('system', 'Ah Ma', hud.message); }
    ahMaSavesSeen = ahMaSaves;
    if (options.arena) {
      const adopted = adoptPublishedRounds(frame.snapshot?.rounds ?? [], seenRounds,
        { self: options.arena.session.id, viewer: camera.position, range: REMOTE_TRACER_RANGE, room: MAX_ROUNDS_IN_FLIGHT - rounds.length, nextId: () => ++roundSerial, styleFor: publishedStyle });
      adopted.forEach(hearCaughtUpRound); rounds.push(...adopted);
      for (const round of adopted) {
        const key = round.skipVehicle ? `vehicle:${round.skipVehicle}` : `actor:${round.skipActor ?? 'raid'}`, shooter = round.skipVehicle ? undefined : frame.snapshot?.actors.find(a => a.id === round.skipActor), fired = shooter && firedFrom.get(shooter.id);
        otherGunBlast(round.origin, round.direction, key, roundCalibre(round), round.ballistics.velocity, shooter?.muzzle);
        if (shooter) { round.paint = streakPaint(styleOfActor(shooter)); if (fired && fired.distanceTo(soundPoint.set(round.origin.x, round.origin.y, round.origin.z)) < 1.8) round.muzzle = { x: fired.x, y: fired.y, z: fired.z }; }
      }
    }
    if (options.arena && frame.snapshot) for (const shot of gunfireReports(frame.snapshot.actors, heardShots, options.arena.session.id, camera.position)) otherShot(shot.from, shot.calibre, shot.power, shot.after, shot.muzzle, shot.emitter, shot.weaponId, shot.skin);
    if (frame.snapshot && frame.self?.alive && hud.phase === 'playing' && !conditions.deafened && !vehicles.active) {
      const clock = performance.now() / 1000;
      for (const step of actorSteps.advance(frame.snapshot.actors, frame.self, { x: position.x, y: frame.self.y, z: position.z }, frame.snapshot.elapsed)) {
        const running = step.speed >= 5, ducked = clock < loudUntil ? .4 : 1;
        // Through a wall it is heard, but muffled: the direction stays honest and it stops reading as in the open.
        occlusionRay.set(camera.position, soundPoint.set(step.x, step.y - .6, step.z).sub(camera.position).normalize()); occlusionRay.near = 0; occlusionRay.far = Math.max(0, step.distance - .6);
        const blocked = !!firstVisibleHit(occlusionRay, birdSurfaces(), true);
        if (playTake(stepGroup(surfaceUnder(step.x, step.y - 1.75, step.z), running), step.gain * .3 * ducked * (blocked ? .6 : 1), { pan: panTo(step), cutoff: blocked ? 900 : 2400 + 9000 * step.gain })) enemyStepsHeard++;
        canvas.dataset.enemySteps = String(enemyStepsHeard);
      }
    }
    if (frame.snapshot) {
      if (frame.snapshot.elapsed < hud.elapsed) readyAt = {};
      hud.elapsed = frame.snapshot.elapsed;
    }
    if (frame.snapshot) dropFallenKit(frame.snapshot.actors, frame.feed);
    const deathFrame = { elapsed: frame.snapshot?.elapsed ?? hud.elapsed, earned: hud.earned, actors: frame.snapshot?.actors ?? [], hit: frame.hit, feed: frame.feed };
    if (frame.self) deathTracker.observe(frame.self, previousSelf, deathFrame);
    // Each gun's own record. As with pay, bots that cannot shoot back do not count, nor does a game with cheats.
    if (frame.self && !sparring && !onRange && options.keepsRecords?.() !== false) {
      recordGunFrame({ self: frame.self, previous: previousSelf, gun: specs[frame.self.weapon]?.equipment.variant, actors: deathFrame.actors, hit: frame.hit, feed: frame.feed });
      if (previousSelf?.alive && !frame.self.alive || frame.snapshot?.finished) saveGunRecords();
    }
    if (frame.self) {
      if (vehicles.active) hud.shots = frame.self.shots;
      if (!onRange) hud.hits = frame.self.kills; hud.health = frame.self.health; hud.secondWind = frame.self.secondWind; hud.armor = frame.self.armor;
      if (previousSelf && frame.self.health < previousSelf.health) hurtTime = .4;
      const struck = frame.self.hurtFrom;
      if (previousSelf?.alive) hurtSound(previousSelf, frame.self, struck && struck.serial !== hurtSerial ? struck : undefined);
      if (struck && struck.serial !== hurtSerial) {
        const lost = previousSelf ? previousSelf.health + previousSelf.armor - frame.self.health - frame.self.armor : 0;
        if (hurtSerial >= 0 && lost > 0) { feelDamage(lost, struck.blast, frame.self.alive); showHitDirection(struck, hitStrength(lost, hud.maxHealth), struck.blast ? 'blast' : 'shot'); if (frame.self.alive) flinchFrom(lost, struck, struck.blast); }
        // Struck for nothing: the host glanced the round off a lucky insert.
        else if (hurtSerial >= 0 && !struck.blast && equipment.insert.deflect > 0) { playTake('combat-hurt-deflect', .7, { pan: panTo({ x: struck.x, y: camera.position.y, z: struck.z }) * .5 }); comms.add('system', 'Inserts', DEFLECT_LINE); }
        hurtSerial = struck.serial;
      } else if (!struck) hurtSerial = 0;
      // A round from your own side: the aim jumps and there is a thud, with no arc or alarm, since nothing was lost.
      const jolt = frame.self.jolt;
      if (jolt && joltSerial >= 0 && jolt.serial !== joltSerial && frame.self.alive && !vehicles.active && hud.phase === 'playing') {
        flinch.hit(jolt.strength, hitBearing(viewer(), jolt));
        playTake('combat-hurt-armor', .4, { pan: panTo({ x: jolt.x, y: camera.position.y, z: jolt.z }) * .5 });
      }
      joltSerial = jolt?.serial ?? 0;
      if (expedition && !frame.self.alive && document.pointerLockElement === canvas) document.exitPointerLock();
      if (frame.self.alive && deathScene) endDeathScene();
      if (onRange && !frame.self.alive && previousSelf?.alive) {
        // The exercise ends here: nobody gets up again until it is started afresh.
        supplyUse = null; radioCall('death'); clearInput(); ads = touchAim = false; hud.incoming = false; hud.phase = 'defeated';
        if (document.pointerLockElement === canvas) document.exitPointerLock();
      } else if (!frame.self.alive && previousSelf?.alive) {
        supplyUse = null; radioCall('death'); clearInput(); killChain = { count: 0, lastAt: -Infinity }; hud.chain = 0; hud.callout = ''; calloutTime = 0;
        ads = touchAim = false;
        briefing.clear();
        if (respawnDescent) { respawnDescent = false; deploymentIntro.skip(); hud.phase = 'playing'; }
        const recap = deathTracker.die(frame.self, deathFrame), body = { x: frame.self.x, z: frame.self.z }, feet = arenaRuntime.ownCorpseFeet() ?? feetAt(frame.self, 1.75);
        const killer = recap.killer && frame.snapshot?.actors.find(actor => actor.id === recap.killer!.id);
        const killerAt = killer ? { x: killer.x, y: killer.y, z: killer.z } : null;
        deathScene = { recap, age: 0, feet, body, look: null, killerAt,
          cam: createDeathCam({ eye: camera.position.clone(), yaw, pitch, feet, body, source: killerAt ?? deathTracker.lastSource(), reduced: !!motionPreference?.matches }) };
        if (expedition) {
          // Fallen-kit drops above still see this life's pickups. Prepare the
          // authority now so either manual or automatic respawn uses issued armor.
          fieldProfile = respawnEquipment(fieldProfile, respawnProfile);
          equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true }); specs = equipment.weapons;
          vehicles.setSkins(equipment.vehicleSkins);
          supplies = withLooted(equipment.supplies);
          arenaRuntime.updateLoadout(fieldProfile, supplies);
          weaponSwitch = null; reloadAudio.clear(); stopInspect(); grenadeHeld = null; grenadePicker = null;
          hud.weapon = equipment.carriedFamilies[0];
          loadout = createPooledLoadout(specs, equipment.carriedFamilies);
          keepShadersLinked(); undress.splice(0).forEach(dispose => dispose());
          weapons.forEach((weapon, index) => { undress.push(dressCarriedWeapon(weapon, specs[index])); weapon.visible = index === hud.weapon; });
          effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id));
          effects.setStyles(weaponStyles, hud.weapon);
          expedition.onEquipment(copyProfile(fieldProfile));
        }
      }
      if (frame.spawn) {
        weaponSwitch = null;
        const newLife = previousSelf && (!previousSelf.alive || frame.self.deaths > previousSelf.deaths);
        if (newLife && frame.self.alive && !checkpointPending) clearHorse();
        if (!onRange && previousSelf && (newLife || matchDrops && !frame.self.weaponPickup) && !checkpointPending) {
          fieldProfile = respawnEquipment(fieldProfile, respawnProfile);
          equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true }); specs = equipment.weapons;
          supplies = withLooted(equipment.supplies);
          wearEquipment();
          expedition?.onEquipment(copyProfile(fieldProfile)); options.onLoadout?.(equipment);
        }
        if (!onRange && previousSelf && !previousSelf.alive) radioCall('respawn');
        pilot.reset(); strategicPlanner?.reset();
        position = { x: frame.self.x, z: frame.self.z }; vertical = feetAt(frame.self, 1.75); velocityY = 0;
        yaw = frame.self.yaw; pitch = frame.self.pitch; loadout = createPooledLoadout(specs, equipment.carriedFamilies); supplyUse = null;
        // Told late by a simulation on a worker, an arrival still in play keeps the keys held across the border.
        if (!checkpointPending || hud.phase !== 'playing') clearInput();
        if (checkpointPending) {
          maidArrivalSeconds = checkpointPending.maidTravelSeconds ?? 0;
          loadout = createPooledLoadout(specs, equipment.carriedFamilies, checkpointPending);
          hud.weapon = equipment.carriedFamilies.includes(checkpointPending.weapon) ? checkpointPending.weapon : equipment.carriedFamilies[0]; checkpointPending = undefined;
          weapons.forEach((weapon, index) => weapon.visible = index === hud.weapon);
          effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id));
          effects.setStyles(weaponStyles, hud.weapon);
        }
        resetWeaponRecoil(); effects.reset(); hitTime = 0; bloom.forEach(state => { state.amount = 0; state.delay = 0; });
        if (expedition && previousSelf && !previousSelf.alive && !pilotEnabled && hud.phase === 'playing') beginRespawnDescent();
        updateCameras(0, false, false);
      } else if (frame.correction && !vehicles.active) {
        position = { x: frame.correction.x, z: frame.correction.z };
        if(!localLift || !insideLift(localLift,position))vertical = feetAt(frame.correction, eyeHeight());
        if (frame.hardCorrection) { velocityY = 0; resetMovementMotion(bodyMotion, eyeHeight()); carry.set(0, 0, 0); }
        updateCameras(0, false, false);
      }
      if (matchDrops && frame.self.alive && frame.self.weaponPickup && frame.self.weaponPickup.serial !== pickupSeen) applyMatchPickup(frame.self.weaponPickup);
      if (matchDrops && frame.self.alive && frame.self.armorPickup && frame.self.armorPickup.serial !== armorPickupSeen) applyMatchArmor(frame.self.armorPickup);
      rig.visible = frame.self.alive && (!vehicles.active || vehicles.canUseFirearm && firstPersonVehicle());
    }
    if (newRound) seenImpacts.clear();
    for (const impact of takeConfirmedImpacts(frame.snapshot?.impacts ?? [], seenImpacts, frame.snapshot?.elapsed ?? 0)) {
      if (impact.victim === options.arena?.session.id) continue;
      const point = new THREE.Vector3(impact.point.x, impact.point.y, impact.point.z);
      if (point.distanceTo(camera.position) > REMOTE_TRACER_RANGE) continue;
      const direction = new THREE.Vector3(impact.direction.x, impact.direction.y, impact.direction.z);
      const style = publishedStyle({ calibre: impact.calibre, power: impact.power });
      effects.impact(point, direction.clone().negate(), 'surface', 1, style, 'flesh');
      impactSound(point, 'flesh', 1, publishedStyles.get(style)?.impact);
      bloodSpatter(point, direction, 1);
    }
    if (frame.hit?.hitId && frame.hit.damage > 0) { hud.landed++; hud.lastDamage = onRange ? Number(frame.hit.damage.toFixed(1)) : frame.hit.damage; hitTime = .2; hud.hitKind = frame.hit.killed ? 'kill' : 'hit'; confirmHit(hud.hitKind, frame.hit.headshot); }
    if (frame.snapshot?.range) syncRange(frame.snapshot.range);
    for (const said of frame.barks) if (frame.snapshot) hearBark(said, frame.snapshot.actors);
    if (wheel) hud.orderStatus = orderStatus();
    for (const event of frame.feed) {
      comms.add('kills', 'Arena', event.text);
      const reward = combatFeedReward(event);
      if (event.killerId !== options.arena!.session.id || !reward) continue;
      const chain = registerElimination(killChain, hud.elapsed); killChain = chain; hud.chain = chain.count; if (chain.count >= 2 && !hud.muted) playTake('world-streak', .7);
      hud.callout = event.bounty ? `BOUNTY +${reward.credits} CR · +${reward.xp} XP` : chain.label || 'ELIMINATION'; calloutTime = 2.4; announce(hud.callout, chain.count);
      // Feed ids restart with each session, so the round id keeps a kill from matching one already paid.
      const killId = `${roundId}:kill:${event.id}`;
      // Bots that cannot shoot back are not paid for.
      if (!sparring && !onRange) { hud.earned += reward.credits; hud.earnedXp += reward.xp; options.onElimination?.(killId, event.bounty); }
      if (expedition) {
        // The wallet on screen and the profile the next district starts from both read the field copy.
        fieldProfile = claimElimination(fieldProfile, killId, event.bounty); hud.credits = fieldProfile.credits;
        expedition.onEquipment(copyProfile(fieldProfile));
      }
    }
    // Read every snapshot so the announcer's picture stays current; it speaks only while playing.
    const matchEvents = matchAnnouncer.update(frame.snapshot, options.arena!.session.id);
    // Bounded matches only: the open world's bots have no names of their own.
    const tally = frame.snapshot && arenaMatchIn(frame.snapshot) ? botRecorder.observe(frame.snapshot) : undefined;
    // Everybody keeps their own count; only whoever ran the match adds it to the shared one, so it is counted once.
    if (frame.snapshot) observeBotHabits(frame.snapshot, options.arena!.session.id);
    if (tally) { saveBotMatch(tally.local); saveMatchMemory(frame.snapshot!, options.arena!.session.id); if (options.arena!.session.role !== 'guest') reportBotMatch(tally.shared); }
    // The same matches move the player's own rating, once each, by who they were against.
    if (frame.snapshot && arenaMatchIn(frame.snapshot)) {
      if (!frame.snapshot.finished) hud.ratingChange = null;
      const change = ratingRecorder.observe(frame.snapshot, getPlayerRating());
      if (change) { savePlayerRating(applyRatingChange(getPlayerRating(), change)); hud.ratingChange = change; }
    }
    if (hud.phase === 'playing') matchCalls.push(matchEvents, performance.now() / 1000);
    if (!frame.connected && options.arena!.session.role === 'guest' && hud.phase !== 'loading') {
      hud.message = 'The host disconnected. Return to the lobby to join another match.';
      if (hud.phase === 'playing') pause();
    }
    if (frame.snapshot?.finished && hud.phase !== 'complete') {
      hud.phase = 'complete'; clearInput(); hud.incoming = false; matchCalls.clear();
      for (const d of frame.snapshot.levolution?.events ?? []) {
        const event = options.arena!.environment?.levolution?.events.find(e => e.binding.id === d.binding);
        if (event && frame.snapshot.elapsed - d.start >= event.warning) damage.event(d.id, event.binding.archetype, event.binding.name);
      }
      hud.damage = damage.items();
      const result = matchResultEvent(frame.snapshot, options.arena!.session.id);
      if (result) matchCall(result); else radioCall('complete');
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      publish();
    }
  }

  /**
   * On an expedition a fallen soldier leaves their kit where they fell: an
   * enemy their weapon, a friendly the issued rifle or Ultimax and a pouch of
   * rounds, and either side whatever dressings and plates their rank carried
   * (expedition-loot's FALLEN_KIT). A bot is seen alive and then not, which
   * covers every cause of death, including artillery; the feed only says
   * whether the kill was the player's.
   */
  function dropFallenKit(actors: readonly ArenaActor[], feed: readonly { killerId?: string; victimId?: string }[]) {
    for (const actor of actors) {
      if (!actor.bot || actor.proxyOperation) continue;
      const was = botsAlive.get(actor.id); botsAlive.set(actor.id, actor.alive);
      if (!expedition || !markers || was !== true || actor.alive) continue;
      const side = getArenaFaction(factionIdOf(actor))?.side ?? 'opposition';
      const fell = expedition.loot.fallen(expedition.zone, { key: `${actor.id}:${actor.deaths}`, side, rank: actor.rank, grenade: actor.grenade, variant: actor.variant, family: actor.weapon },
        { x: actor.x, z: actor.z, y: actor.ground ?? feetAt(actor, actor.prone ? PRONE_EYE_HEIGHT : 1.75) }, lootGround);
      if (!fell.loot.length) continue;
      for (const id of fell.evicted) markers.remove(id);
      for (const item of fell.loot) markers.addDrop(item);
      hud.fieldLoot = expedition.loot.remaining(expedition.zone);
      const names = fell.loot.map(item => item.name), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
      const take = fell.loot.length > 1 ? 'E to take them.' : 'E to take it.';
      if (side === 'forces') {
        // A friendly's kit is worth knowing about wherever they fell, if it is near enough to reach.
        if (Math.hypot(actor.x - position.x, actor.z - position.z) <= FRIENDLY_KIT_CALL_RANGE) comms.add('system', 'Field', `${actor.name} is down, ${whereFrom(actor)}. Left ${list}. ${take}`);
      } else if (feed.some(event => event.victimId === actor.id && event.killerId === options.arena?.session.id))
        comms.add('system', 'Field', `${list} dropped by ${actor.name}. ${take}`);
    }
  }
  /**
   * The callout wheel (player-callouts). Held open with Y, it points with the
   * mouse from the centre; a touchscreen or an unlocked pointer taps its
   * buttons instead. `x`/`y` are the mouse travel since it opened.
   */
  let wheel: { page: number; x: number; y: number; slot: number | null } | null = null, wheelPage = 0, lastCalloutAt = -Infinity, chatterSerial = 0;
  const pingRay = new THREE.Raycaster(), pingForward = new THREE.Vector3(), pingAt = new THREE.Vector3();
  const syncWheel = () => { hud.calloutWheel = wheel ? { page: wheel.page, slot: wheel.slot } : null; hud.orderStatus = wheel ? orderStatus() : null; publish(); };
  /** What the Orders page needs to say: who would hear an order now, and when HQ will next send help. */
  function orderStatus(): FpsHud['orderStatus'] {
    const self = hud.arenaSelf;
    if (!arenaRuntime || !self) return { allies: 0, reinforce: 'none' };
    const allies = (hud.arena?.actors ?? []).filter(a => a.bot && a.alive && a.faction===PLAYER_FACTION && !hostile(self, a) && Math.hypot(a.x - position.x, a.z - position.z) <= ORDER_TUNING.range).length;
    return { allies, reinforce: options.arena?.environment?.reinforcements ? self.reinforceIn ?? 'ready' : 'none' };
  }
  /** F opens every carried recovery item; selecting never consumes it. */
  function openRecoveryPicker() {
    playMenuSound('hover');
    if (hud.phase !== 'playing' || hud.health <= 0 || hud.mapExpanded || hud.proxyMenu || pilotEnabled || wheel || recoveryPicker || grenadePicker || supplyUse || grenadeHeld?.pinned) return;
    const options = utilityOptions('recovery', supplies);
    if (!options.length) { recoveryKeyAt = null; hud.message = 'No recovery items carried.'; publish(); return; }
    recoveryKeyAt = null; grenadeKeyAt = null;
    recoveryPicker = { x: 0, y: 0, slot: null, options }; trigger = false; burstLeft = 0; pullBuffer = 0; syncRecoveryPicker();
  }
  function syncRecoveryPicker() { hud.recoveryPicker = recoveryPicker ? { options: recoveryPicker.options.map(charged), slot: recoveryPicker.slot } : null; publish(); }
  function pointRecoveryPicker(dx: number, dy: number) {
    if (!recoveryPicker) return;
    recoveryPicker.x += dx; recoveryPicker.y += dy;
    const reach = Math.hypot(recoveryPicker.x, recoveryPicker.y);
    if (reach > 140) { recoveryPicker.x *= 140 / reach; recoveryPicker.y *= 140 / reach; }
    const slot = wheelSlot(recoveryPicker.x, recoveryPicker.y, recoveryPicker.options.length);
    if (slot !== recoveryPicker.slot) { recoveryPicker.slot = slot; syncRecoveryPicker(); }
  }
  /** Puts the picker away; with `pick`, the food it points at becomes the slot's. */
  function closeRecoveryPicker(pick = false) {
    if (!recoveryPicker) return;
    const option = recoveryPicker.slot === null ? undefined : recoveryPicker.options[recoveryPicker.slot];
    recoveryPicker = null; hud.recoveryPicker = null;
    if (pick && option) chooseRecovery(option.id); else publish();
  }
  /** Select exactly one recovery item without using it. */
  function chooseRecovery(id: string | null) {
    if (hud.phase !== 'playing' || grenadeHeld?.pinned) return;
    const item = id ? itemById(id) : undefined;
    if (!id || utilityGroup(item) !== 'recovery' || !supplies[id]) return;
    grenadeHeld = null; grenadeFireHeld = false;
    recoveryChoice = id; beltSelected = utilityKind(item)!; recoveryPicker = null; recoveryKeyAt = null; hud.recoveryPicker = null;
    hud.message = `${item!.name} selected. Tap F to use.`;
    if (hud.phase === 'playing') canvas.focus({ preventScroll: true });
    publish();
  }
  /** Release F: a tap activates, a hold only selects. */
  function releaseRecoveryKey() {
    const tapped = recoveryKeyAt !== null && performance.now() - recoveryKeyAt < UTILITY_HOLD_MS; recoveryKeyAt = null;
    if (recoveryPicker) closeRecoveryPicker(true);
    else if (tapped && hud.phase === 'playing') useSelectedUtility('recovery');
  }
  /** The recovery picker's hold. The host steps the meals themselves, and the copy arrives with each frame. */
  function stepFood() {
    if (recoveryKeyAt !== null && performance.now() - recoveryKeyAt >= UTILITY_HOLD_MS) { recoveryKeyAt = null; openRecoveryPicker(); }
  }
  function openCalloutWheel() {
    playMenuSound('hover');
    if (hud.phase !== 'playing' || hud.health <= 0 || hud.mapExpanded || hud.proxyMenu || pilotEnabled || wheel || recoveryPicker || grenadePicker || supplyUse || grenadeHeld?.pinned) return;
    recoveryKeyAt = grenadeKeyAt = null;
    wheel = { page: wheelPage, x: 0, y: 0, slot: null }; trigger = false; burstLeft = 0; pullBuffer = 0; syncWheel();
  }
  /** Puts the wheel away; with `say`, says the slot it points at, if any. */
  function closeCalloutWheel(say = false) {
    if (!wheel) return;
    const callout = wheel.slot === null ? undefined : CALLOUT_PAGES[wheel.page].callouts[wheel.slot];
    wheel = null; hud.calloutWheel = null;
    if (say && callout) sendCallout(callout.id); else publish();
  }
  function setCalloutPage(page: number) {
    if (!wheel) return;
    wheel.page = wheelPage = ((Math.round(page) % CALLOUT_PAGES.length) + CALLOUT_PAGES.length) % CALLOUT_PAGES.length; syncWheel();
  }
  function pointCalloutWheel(dx: number, dy: number) {
    if (!wheel) return;
    wheel.x += dx; wheel.y += dy;
    const reach = Math.hypot(wheel.x, wheel.y);
    if (reach > 140) { wheel.x *= 140 / reach; wheel.y *= 140 / reach; }
    const slot = wheelSlot(wheel.x, wheel.y, CALLOUT_PAGES[wheel.page].callouts.length);
    if (slot !== wheel.slot) { wheel.slot = slot; syncWheel(); }
  }
  /** Where the crosshair rests on the world, for a callout that points. */
  function pingPoint() {
    camera.getWorldDirection(pingForward); pingRay.set(camera.position, pingForward); pingRay.near = .3; pingRay.far = 150;
    const hit = firstVisibleHit(pingRay, gameplayCandidates());
    const point = hit?.point ?? pingRay.ray.at(60, pingAt);
    return { x: point.x, y: point.y, z: point.z };
  }
  /** Rewards marked from a distance, on an enemy or on ground in view, rather than set down at the feet. */
  const designated = (kind: StreakId | null): kind is 'strike' | 'barrage' => kind === 'strike' || kind === 'barrage';
  function cancelStreak() { hud.streakPlacement = null; hud.streakNotice = ''; streakVisuals.preview(null, null, false); }
  function placementPoint() {
    camera.getWorldDirection(pingForward); pingRay.set(camera.position, pingForward); pingRay.near = .3; const designating = designated(hud.streakPlacement); pingRay.far = designating ? PRECISION_STRIKE.range : 8;
    const hit = firstVisibleHit(pingRay, gameplayCandidates().filter(o => !designating || !o.userData.arenaActorId));
    if (designating) {
      // Use the same body volumes as combat: skinned meshes and hidden LOD
      // parts must not make an otherwise visible enemy impossible to designate.
      let nearest = hit?.distance ?? PRECISION_STRIKE.range, target: ArenaActor | undefined;
      for (const actor of hud.arena?.actors ?? []) {
        if (!actor.alive || actor.id === hud.arenaSelf?.id) continue;
        const distance = actorRayDistance(camera.position, pingForward, actor);
        if (distance < nearest) { nearest = distance; target = actor; }
      }
      if (target) {
        const floor = footMovement.supportHeight(target.x, target.z, target.y, .15, .2);
        return floor === null ? null : new THREE.Vector3(target.x, floor, target.z);
      }
    }
    if (!hit || !hit.face || hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y < .65) return null;
    return hit.point;
  }
  function useStreak(slot: number) {
    if (hud.phase !== 'playing' || !hud.arenaSelf?.alive || expedition || !arenaRuntime || wheel || grenadeHeld || recoveryPicker || grenadePicker) return;
    const p = hud.arena?.streaks?.players[hud.arenaSelf.id], kind = p?.loadout[slot];
    if (!kind || !p?.ready.includes(kind)) return;
    trigger = false; burstLeft = 0; pullBuffer = 0; stopInspect();
    if (kind === 'recon' || kind === 'hunter' || kind === 'blackout' || kind === 'gunship') {
      cancelStreak(); arenaRuntime.activateStreak(kind, undefined, ok => { hud.message = ok ? `${STREAKS[kind].name} deployed` : enemyBlackout() ? 'Enemy Blackout: rewards cannot be deployed until it ends. Charge retained.' : kind === 'gunship' ? 'The gunship needs open sky above you, and only one can fly for your team. Charge retained.' : 'Streak unavailable here or already active. Charge retained.'; publish(); });
    } else {
      const next = hud.streakPlacement === kind ? null : kind;
      cancelStreak(); hud.streakPlacement = next;
    }
    publish();
  }
  const enemyBlackout = () => !!hud.arena?.streaks?.effects.some(e => e.kind === 'blackout' && !streakFriendly(hud.arena?.actors.find(a => a.id === e.owner), hud.arenaSelf));
  function guardianPreview(target: THREE.Vector3 | null) {
    const self = hud.arenaSelf!;
    const area = teamArea;
    const result = guardianPlacement(camera.position, target, {
      movement: footMovement, wallDistance: facilityCover.distance,
      enemySpawns: ffa?.spawns ?? (area && self.team ? area.spawns[self.team === 'alpha' ? 'bravo' : 'alpha'] : []),
      protectedEnemies: hud.arena?.actors.filter(a => a.alive && a.shield && !streakFriendly(a, self)) ?? [],
    });
    if (hud.arena?.streaks?.effects.some(e => e.kind === 'interceptor' && streakFriendly(hud.arena?.actors.find(a => a.id === e.owner), self)))
      return { at: null, reason: 'Your team already has an active Guardian.' };
    return result;
  }
  function strikePreview(target: THREE.Vector3 | null, kind: 'strike' | 'barrage' = 'strike') {
    const self = hud.arenaSelf!;
    const area = teamArea;
    const result = precisionStrikePlacement(camera.position, target, {
      movement: footMovement, wallDistance: facilityCover.distance,
      spawns: ffa?.spawns ?? (area ? Object.values(area.spawns).flat() : []),
      protectedEnemies: hud.arena?.actors.filter(a => a.alive && a.shield && !streakFriendly(a, self)) ?? [],
    });
    if (hud.arena?.streaks?.effects.some(e => e.kind === kind && streakFriendly(hud.arena?.actors.find(a => a.id === e.owner), self)))
      return { at: null, reason: `Your team already has an active ${STREAKS[kind].name}.` };
    return result;
  }
  function confirmStreak() {
    const kind = hud.streakPlacement;
    if (!kind || hud.phase !== 'playing' || !hud.arenaSelf?.alive) return;
    const at = placementPoint();
    if (kind === 'interceptor' || designated(kind)) {
      const placement = designated(kind) ? strikePreview(at, kind) : guardianPreview(at);
      if (!placement.at) { hud.streakNotice = hud.message = `${placement.reason} Charge retained.`; publish(); return; }
    }
    if (!at || at.distanceTo(camera.position) > (designated(kind) ? PRECISION_STRIKE.range : 8)) { hud.streakNotice = hud.message = `Look down at clear ground within ${designated(kind) ? PRECISION_STRIKE.range : 8}m, then deploy. Charge retained.`; publish(); return; }
    arenaRuntime?.activateStreak(kind, { x: at.x, y: at.y, z: at.z }, ok => {
      hud.streakNotice = hud.message = ok ? `${STREAKS[kind].name} deployed` : enemyBlackout() ? 'Enemy Blackout: rewards cannot be deployed until it ends. Charge retained.' : kind === 'interceptor' ? 'Placement changed or a teammate deployed a Guardian. Try another clear spot. Charge retained.' : 'Placement blocked. Move away from spawn areas and obstacles, then retry. Charge retained.';
      if (ok) cancelStreak(); publish();
    });
  }
  /** Says a callout. In a match the host says it and it comes back in the frame's barks; on the range it is only heard here. */
  function sendCallout(id: string) {
    const spoken = getPlayerCallout(id);
    if (wheel) { wheel = null; hud.calloutWheel = null; }
    const now = performance.now() / 1000;
    if (!spoken || hud.phase !== 'playing' || now - lastCalloutAt < CALLOUT_COOLDOWN) { publish(); return false; }
    lastCalloutAt = now;
    const at = spoken.ping && hud.arenaSelf?.alive ? pingPoint() : undefined;
    if (spoken.gesture && !beginGesture(spoken.gesture)) { publish(); return false; }
    arenaRuntime?.callout(id, at);
    publish(); return true;
  }
  function hear(source: string, text: string, tone: ChatterLine['tone'], channel: 'chatter' | 'system' | 'chat' = 'chatter') {
    comms.add(channel, source, text);
    const now = performance.now() / 1000;
    hud.chatter = [...hud.chatter.filter(line => line.until > now).slice(-(CHATTER_LINES - 1)), { id: ++chatterSerial, source, text, tone, until: now + CHATTER_SECONDS }];
  }
  /**
   * What reaches the player of something said: their own callouts and other
   * players' always (the team net), a friendly bot's over the radio within
   * range, an enemy's only when near enough to overhear.
   */
  function hearBark(said: ArenaBark, actors: readonly ArenaActor[]) {
    // The match chat is read, not heard: it reaches everybody wherever they are, and a team line only that team.
    if (said.kind === 'chat' || said.kind === 'team-chat') {
      const typist = actors.find(actor => actor.id === said.actor), mode = options.arena?.botChat ?? getBotChatMode(); if (!typist || mode === 'off' || mode === 'clean' && isCrudeChat(said.text)) return;
      const team = said.kind === 'team-chat';
      if (team && hostile(hud.arenaSelf ?? { bot: false, faction: PLAYER_FACTION }, typist)) return;
      hear(`${team ? '[TEAM]' : '[ALL]'} ${typist.name}`, said.text, team ? 'chat-team' : 'chat-all', 'chat'); return;
    }
    if (conditions.deafened) return;
    const speaker = actors.find(actor => actor.id === said.actor); if (!speaker) return;
    const own = speaker.id === options.arena?.session.id, enemy = !own && hostile(hud.arenaSelf ?? { bot: false, faction: PLAYER_FACTION }, speaker);
    const range = own || !speaker.bot ? Infinity : enemy ? heardFrom(speaker, said.text, BARK_RANGE.overheard) : BARK_RANGE.radio;
    const away = Math.hypot(speaker.x - position.x, speaker.z - position.z);
    if (away > range) return;
    if (isCall(speaker, said.text)) combatAudio.birdcall(away, Math.max(-1, Math.min(1, (Math.cos(yaw) * (speaker.x - position.x) - Math.sin(yaw) * (speaker.z - position.z)) / Math.max(1, away))));
    // An order says how many took it; one that went nowhere says why.
    const order = said.order, took = order?.allies ? ` · ${order.allies} ${order.allies === 1 ? 'ally' : 'allies'}` : '';
    const text = said.text + (said.at ? ` · ${whereFrom(said.at)}` : '') + took;
    hear(own ? 'You' : enemy && speaker.bot ? `${speaker.name} · overheard` : speaker.name, text, order ? 'order' : own ? 'self' : !speaker.bot ? 'player' : enemy ? 'enemy' : 'friend');
    if (order?.note) hear(own ? 'Orders' : `Orders · ${speaker.name}`, order.note, 'order', 'system');
  }
  /** Where a point lies from the player, in words: "60 m ahead", "120 m to your left". */
  function whereFrom(target: { x: number; z: number }) {
    const dx = target.x - position.x, dz = target.z - position.z, distance = Math.hypot(dx, dz);
    if (distance < 8) return 'on you';
    const ahead = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / distance, right = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / distance;
    const side = ahead > .7 ? 'ahead' : ahead < -.7 ? 'behind you' : right > 0 ? 'to your right' : 'to your left';
    return `${Math.round(distance / 5) * 5} m ${side}`;
  }
  const commanderScene = createCommanderScene();
  /** Where the alert on screen is about, while it is about anywhere. */
  let alertAt: LookPoint | null = null;
  /** Where the commander was last seen in the air. Once he is down it is there the look key turns to, not after him through the walls. */
  let landingAt: LookPoint | null = null;
  /**
   * Runs the event clock between snapshots, plays what lands this frame —
   * blasts, spotting smoke, whistles, mortar thumps, door-gun fire — and keeps
   * the HUD banner on whichever event most concerns the player, the map's
   * danger rings and jamming, and the smoke or gas you are standing in.
   */
  function updateCombatEvents(dt: number) {
    const snapshot = hud.arena, events: readonly CombatEventDescriptor[] = snapshot?.events ?? [], raiders = snapshot?.raiders ?? [];
    if (!snapshot) { combatAudio.loop('jet', ambientJet); hud.combatBanner = null; hud.commanderCard = null; hud.canLookAt = false; alertAt = landingAt = null; hud.mapDangers = []; hud.mapJammed = false; hud.cloudCover = null; return; }
    // Snapshots arrive at 10–20 Hz; between them the clock runs on, easing toward
    // the authority's time and never stepping backwards.
    const previous = eventClock < 0 || Math.abs(snapshot.elapsed - eventClock) > .5 ? snapshot.elapsed : eventClock;
    eventClock = Math.max(previous, previous + dt + (snapshot.elapsed - previous - dt) * Math.min(1, dt * 4));
    if (stageView) {
      if (stageView.sync(snapshot.levolution?.events ?? [], eventClock)) restagePlayer();
      for (const { at, size } of stageView.update(eventClock)) {
        const distance = at.distanceTo(camera.position); at.y = Math.max(0, at.y - 1.3);
        combatVisuals.spot(at, '#a39d90'); combatAudio.boom(distance, size); ambientSky.startle(at, size);
        shake = Math.min(1, shake + Math.max(0, 1 - distance / (65 * size)) * .85 * Math.min(1.2, size));
      }
      // Events begun / parts no longer as built, for the smoke.
      const staged = `${snapshot.levolution?.events.length ?? 0}/${stageView.staged}`; if (staged !== canvas.dataset.levolution) canvas.dataset.levolution = staged;
    }
    streakVisuals.update(snapshot.streaks, snapshot.actors, hud.arenaSelf, snapshot.elapsed);
    if (hud.streakPlacement && (!hud.arenaSelf?.alive || snapshot.finished)) cancelStreak();
    if (hud.streakPlacement) {
      const at = placementPoint();
      if (hud.streakPlacement === 'interceptor' || designated(hud.streakPlacement)) {
        const placement = designated(hud.streakPlacement) ? strikePreview(at, hud.streakPlacement) : guardianPreview(at);
        streakVisuals.preview(placement.at ? { ...placement.at, y: placement.at.y - (designated(hud.streakPlacement) ? .4 : .7) } : at, hud.streakPlacement, !!placement.at, camera.rotation.y);
        hud.streakNotice = placement.reason;
      } else streakVisuals.preview(at, hud.streakPlacement, !!at && at.distanceTo(camera.position) <= 8);
    } else streakVisuals.preview(null, null, false);
    const eventThreatens = (event: CombatEventDescriptor, plugin: NonNullable<ReturnType<typeof getCombatEvent>>) => {
      const reward = snapshot.streaks?.effects.find(e => e.event === event.id);
      return reward ? !streakFriendly(snapshot.actors.find(a => a.id === reward.owner), hud.arenaSelf) : threatens(event, plugin);
    };
    const listener = camera.position, flat = (p: { x: number; z: number }) => Math.hypot(p.x - listener.x, p.z - listener.z);
    for (const cue of combatCues(events, previous, eventClock)) {
      if (cue.kind === 'launch') { combatAudio.thunk(flat(cue.payload.launch!)); continue; }
      const at = combatVisuals.landingOf(cue.event, cue.payload), distance = at.distanceTo(listener);
      if (cue.kind === 'whistle') { combatAudio.whistle(distance, Math.min(WHISTLE_LEAD, cue.payload.flight)); continue; }
      if (cue.payload.blast) {
        const size = cue.payload.kind === 'bomb' ? 1.5 : cue.payload.kind === 'mortar' ? .8 : 1;
        combatVisuals.blast(at, size); combatAudio.boom(distance, size); ambientSky.startle(at, size);
        shake = Math.min(1, shake + Math.max(0, 1 - distance / (70 * size)) * .9 * Math.min(1.2, size));
      } else { combatVisuals.spot(at, cue.payload.smoke ?? '#d8463a'); combatAudio.boom(distance, cue.payload.kind === 'canister' ? .12 : .3); }
    }
    for (const event of events) {
      if (seenEvents.has(event.id)) continue;
      seenEvents.add(event.id);
      const plugin = getCombatEvent(event.kind);
      if (!plugin || !['warning', 'active'].includes(combatPhase(event, eventClock))) continue;
      // Something happening across the district is news; only one near you is an alarm.
      const near = Math.hypot(event.target.x - position.x, event.target.z - position.z) < COMBAT_NEAR, threat = eventThreatens(event, plugin);
      const named = `${!threat ? 'FRIENDLY ' : ''}${plugin.name.toUpperCase()}`;
      const coast = event.landing ? SENTOSA_LANDING_SITES.find(s => s.id === event.landing)?.name : undefined;
      comms.add('system', threat && near ? 'Fire control' : 'Intel', near ? `${bannerOf(event, plugin).warning} · ${whereFrom(event.target)}` : `${named} · ${whereFrom(event.target)}`);
      if (event.kind === 'paratroopers') comms.add('system', 'Air control', `${whereFrom(event.target)} · Drop in ${Math.max(0, Math.ceil(event.start + 12 - eventClock))}s`);
      if (coast) comms.add('system', 'Naval control', `${coast} · ETA ${Math.max(0, Math.ceil(event.start + NAVAL_LANDING.approach + NAVAL_LANDING.rampSeconds - eventClock))}s`);
      if (threat && near) combatAudio.alert();
    }
    if (seenEvents.size > 200) { seenEvents.clear(); events.forEach(e => seenEvents.add(e.id)); }
    // A crate this player opened is theirs: the host only says who got there first.
    for (const event of events) if (event.kind === 'supply-drop' && event.outcome === 'claimed' && !openedSupplies.has(event.id)) {
      openedSupplies.add(event.id); if (event.claimedBy === options.arena?.session.id) openSupply(event);
    }
    let banner: FpsHud['combatBanner'] = null, rank = 0, engine: { mode: 'land' | 'air' | 'sea' | null; distance: number; effort: number } = { mode: null, distance: Infinity, effort: 0 };
    // Higher rank wins: a drone diving at you beats a barrage you stand in, which beats news.
    // `at` is where to look for it, on whichever alert wins.
    let at: LookPoint | null = null;
    const offer = (text: string, tone: 'hazard' | 'notice', priority: number, where: LookPoint | null = null) => { if (priority > rank) { rank = priority; banner = { text, tone }; at = where; } };
    let jet = Infinity, raid = Infinity, drone = Infinity, siren = false, jammed = false, cloud: FpsHud['cloudCover'] = null, lockedOn = false;
    const dangers: FpsHud['mapDangers'] = [];
    for (const event of events) {
      const plugin = getCombatEvent(event.kind); if (!plugin) continue;
      const phase = combatPhase(event, eventClock), age = eventClock - event.start, live = phase === 'warning' || phase === 'active';
      const far = Math.hypot(event.target.x - position.x, event.target.z - position.z) >= COMBAT_NEAR, threat = eventThreatens(event, plugin);
      if (far && live && threat) offer(`${plugin.name.toUpperCase()} · ${whereFrom(event.target)}`, 'notice', 1, { ...event.target, up: 12 });
      const countdown = `${Math.max(1, Math.ceil(event.start + plugin.warning - eventClock))}s`;
      if (event.kind === 'air-raid' && live) siren = true;
      for (const payload of combatTimeline(event)) {
        if (payload.type === 'transport') {
          const active = snapshot?.transports?.find(t => t.event === event.id);
          const pose = active ? { ...active, effort: active.health <= 0 || !active.driverAlive ? 0 : active.state === 'stopped' || active.mode === 'sea' && !['inbound', 'leaving'].includes(active.state) ? .2 : .85 } : transportPose(payload, age);
          const distance = Math.hypot(pose.x - listener.x, pose.y - listener.y, pose.z - listener.z);
          if (pose.visible && distance < engine.distance) engine = { mode: payload.mode, distance, effort: pose.effort };
          if (payload.mode === 'sea' && active?.visible) {
            const coast = SENTOSA_LANDING_SITES.find(s => s.id === event.landing)?.name ?? 'Coast';
            if (!far && active.state === 'inbound') offer(`${bannerOf(event, plugin).warning} · ${coast} · ${Math.max(0, Math.ceil(event.start + NAVAL_LANDING.approach + NAVAL_LANDING.rampSeconds - eventClock))}s`, 'notice', 2, active);
          }
          if (active?.state === 'landing' || active?.state === 'stopped') offer(`TRANSPORT ${active.driverAlive ? 'CRITICAL' : 'DRIVER DOWN'} · TROOPS EVACUATING · ${whereFrom(active)}`, 'notice', 2, active);
          else if (active && (active.state === 'down' || active.state === 'wreck')) offer(`TRANSPORT DESTROYED · ${whereFrom(active)}`, 'notice', 1, active);
          else if (!plugin.hazard && age < payload.depart) offer(`${age < payload.arrive ? bannerOf(event, plugin).warning : bannerOf(event, plugin).active} · ${whereFrom(payload.drop)}`, 'notice', 1, pose.visible ? { x: pose.x, y: pose.y + 1.5, z: pose.z } : payload.drop);
        } else if (payload.type === 'flyer') {
          const pose = flyerPose(payload, age); if (pose.visible) jet = Math.min(jet, Math.hypot(pose.x - listener.x, pose.y, pose.z - listener.z));
        } else if (payload.type === 'marker' && age >= payload.from && age <= payload.until) {
          if (event.kind !== 'paratroopers') dangers.push({ id: `${event.id}/${payload.id}`, x: payload.center.x, z: payload.center.z, radius: payload.radius, kind: plugin.hazard ? 'ring' : 'crate' });
          if (event.kind === 'paratroopers' && !far) offer(`${age < plugin.warning ? bannerOf(event, plugin).warning + ' · ' + countdown : bannerOf(event, plugin).active} · ${whereFrom(event.target)}`, 'notice', 2, { ...event.target, up: 35 });
          if (!plugin.hazard || far) continue;
          const inside = Math.hypot(position.x - payload.center.x, position.z - payload.center.z) < payload.radius + 12;
          const crew = event.kind === 'mortar' && event.origin && event.ended === undefined ? ` · crew ${whereFrom(event.origin)}` : '';
          // A hazard outranks news; a barrage you are standing in outranks one you are not.
          if (phase === 'warning') offer(`${plugin.banner.warning} · ${countdown} · ${whereFrom(payload.center)}${crew}`, 'hazard', 3, payload.center);
          else if (phase === 'active' && inside) offer(`${plugin.banner.active}${crew}`, 'hazard', 4);
          else if (phase === 'active' && crew) offer(`MORTAR FIRE${crew}`, 'hazard', 2, event.origin);
        } else if (payload.type === 'cloud' && age >= payload.from && age <= payload.until) {
          const amount = Math.max(0, 1 - Math.hypot(position.x - payload.center.x, position.z - payload.center.z) / payload.radius);
          if (amount > (cloud?.amount ?? 0) && vertical < 6) cloud = { kind: payload.dps > 0 ? 'gas' : 'smoke', amount };
          if (!plugin.hazard) offer(`${plugin.banner.active} · ${whereFrom(payload.center)}`, 'notice', 1, payload.center);
        } else if (payload.type === 'jam' && age >= payload.from && age <= payload.until) {
          jammed = true;
          offer(atmosphere.light.lighting.shift > .5 ? 'BLACKOUT · MAP AND RADIO DOWN' : plugin.banner.active, 'notice', 1);
        } else if (payload.type === 'crate' && event.ended === undefined) {
          const pose = cratePose(payload, age);
          if (pose.visible) offer(`${pose.landed ? plugin.banner.active : plugin.banner.warning} · ${whereFrom(payload.at)}`, 'notice', 1, { x: pose.x, z: pose.z, up: pose.y + 1 });
        }
      }
      if (!live || !['helicopter-raid', 'drone', 'sniper'].includes(event.kind)) continue;
      const raider = raiders.find(r => r.event === event.id), hunter = raider ?? (event.origin ? { x: event.origin.x, z: event.origin.z } : event.target);
      // A hunter busy across the district is news until it comes your way.
      if (Math.hypot(hunter.x - position.x, hunter.z - position.z) >= COMBAT_NEAR) continue;
      // One on your side is news, not an alarm: it is not looking for you.
      if (!threat) { offer(`${phase === 'warning' ? bannerOf(event, plugin).warning : bannerOf(event, plugin).active} · ${whereFrom(hunter)}`, 'notice', 1, raider ?? { x: hunter.x, z: hunter.z, up: 12 }); continue; }
      // Hunters: their warning is a countdown; once here, where they are is what matters.
      if (phase === 'warning' && !snapshot.streaks?.effects.some(e => e.event === event.id)) { offer(`${plugin.banner.warning} · ${countdown}`, 'hazard', 3); continue; }
      if (event.kind === 'sniper') { if (event.ended === undefined && event.origin) offer(`${plugin.banner.active} · ${whereFrom(event.origin)}`, 'hazard', 2, { ...event.origin, y: event.altitude }); continue; }
      if (!raider || ['down', 'wreck', 'exploded', 'landing', 'landed'].includes(raider.state)) continue;
      const onMe = !!raider.aim && Math.hypot(raider.aim.x - position.x, raider.aim.z - position.z) < 2.5;
      if (event.kind === 'drone' && onMe && (raider.state === 'lock' || raider.state === 'dive')) { lockedOn = true; offer('DRONE LOCKED ON · BREAK LINE OF SIGHT OR SHOOT IT', 'hazard', 5, raider); }
      else offer(`${plugin.banner.active} · ${whereFrom(raider)}`, 'hazard', event.kind === 'helicopter-raid' ? 3 : 2, raider);
    }
    // An enemy sniper who has fired or shown a glint has given their position away.
    for (const actor of snapshot.actors) if (actor.role === 'overwatch' && actor.alive && (actor.aiming || actor.shots > 0) && hostile({ bot: false }, actor)) dangers.push({ id: `sniper-${actor.id}`, x: actor.x, z: actor.z, radius: 0, kind: 'raider' });
    for (const r of raiders) {
      if (['wreck', 'exploded', 'landed'].includes(r.state)) continue;
      const distance = Math.hypot(r.x - listener.x, r.y - listener.y, r.z - listener.z);
      if (r.kind === 'gunship') raid = Math.min(raid, distance); else drone = Math.min(drone, distance);
      const owner = events.find(e => e.id === r.event);
      if (r.state !== 'down' && (!owner || eventThreatens(owner, getCombatEvent(owner.kind)!))) dangers.push({ id: `raider-${r.event}`, x: r.x, z: r.z, radius: 0, kind: 'raider' });
    }
    lockBeep -= dt;
    if (lockedOn && lockBeep <= 0) { combatAudio.beep(); lockBeep = .22; }
    for (const e of snapshot.streaks?.effects ?? []) {
      const friendly = streakFriendly(snapshot.actors.find(a => a.id === e.owner), hud.arenaSelf);
      if (e.kind === 'strike') {
        dangers.push({ id: e.id, x: e.x, z: e.z, radius: PRECISION_STRIKE.radius, kind: 'ring' });
        if (!friendly && flat(e) < PRECISION_STRIKE.radius + 7) offer(`PRECISION STRIKE · ${Math.max(1, Math.ceil(e.until - snapshot.elapsed))}s · LEAVE THE MARKED ZONE`, 'hazard', 10);
      }
      if (e.kind === 'barrage') for (const zone of barragePoints(e).slice(e.shots)) {
        dangers.push({ id: `${e.id}-${zone.x.toFixed(1)}-${zone.z.toFixed(1)}`, x: zone.x, z: zone.z, radius: BARRAGE.radius, kind: 'ring' });
        if (!friendly && Math.hypot(zone.x - listener.x, zone.z - listener.z) < BARRAGE.radius + 7) offer('ROLLING BARRAGE · MOVE OFF THE LINE OR GET UNDER A ROOF', 'hazard', 10);
      }
      if (e.kind === 'gunship' && !friendly && flat(e) < GUNSHIP.range) offer('ENEMY GUNSHIP OVERHEAD · GET UNDER A ROOF OR SHOOT IT DOWN', 'hazard', 8, e);
      if (e.kind === 'gunship') drone = Math.min(drone, listener.distanceTo(new THREE.Vector3(e.x, e.y, e.z)) * 1.5);
      if (e.kind === 'jammer' || e.kind === 'recon') drone = Math.min(drone, listener.distanceTo(new THREE.Vector3(e.x, e.y, e.z)) * 4);
    }
    for (const descriptor of snapshot.levolution?.events ?? []) {
      const event = stageEvents.find(e => e.binding.id === descriptor.binding); if (!event) continue;
      const left = descriptor.start + event.warning - eventClock;
      if (!seenEvents.has(descriptor.id)) { seenEvents.add(descriptor.id); if (left > 0) combatAudio.alert(); }
      for (const marker of levolutionMarkers([event], [descriptor], eventClock)) {
        dangers.push({ id: `stage-${descriptor.id}`, x: marker.center.x, z: marker.center.z, radius: marker.radius, kind: 'ring' });
        const near = Math.hypot(marker.center.x - position.x, marker.center.z - position.z) < marker.radius + 6;
        if (left > 0) offer(`${event.binding.name.toUpperCase()} · ${event.banner} · ${Math.max(1, Math.ceil(left))}s`, near ? 'hazard' : 'notice', near ? 9 : 2, { ...marker.center, up: 6 });
      }
    }
    // Black Kite's commander: his coming is an event, and he is news after that.
    const scene = commanderScene.update(arenaMatchIn(snapshot) && !snapshot.finished ? snapshot.commander : undefined, eventClock, options.arena?.session.id, whereFrom, commanderWorth(snapshot));
    // On his way he is wherever he is under the canopy, and before that the sky over where he will land. Once he is in the fight he is to be found the usual way.
    const boss = snapshot.commander, chief = boss && snapshot.actors.find(a => a.id === boss.actor);
    const sight = chief?.alive && chief.parachuting ? landingAt = { x: chief.x, y: chief.y, z: chief.z } : scene.card ? landingAt : boss?.phase === 'inbound' && boss.at ? { ...boss.at, up: 14 } : null;
    if (scene.banner) offer(scene.banner.text, scene.banner.tone, scene.banner.priority, sight);
    if (scene.card?.name !== hud.commanderCard?.name) hud.commanderCard = scene.card;
    if (scene.moment && hud.phase === 'playing') {
      if (scene.moment === 'hunted') combatAudio.alert(); else combatAudio.commander(scene.moment);
      const man = snapshot.actors.find(a => a.id === snapshot.commander!.actor);
      if (scene.moment === 'landed' && man) {
        const away = Math.hypot(man.x - listener.x, man.z - listener.z);
        combatAudio.boom(away, .35); shake = Math.min(1, shake + Math.max(0, 1 - away / 40) * .5);
        hear(`${snapshot.commander!.name} · overheard`, scene.card?.line ?? '', 'enemy');
      }
    }
    hud.combatBanner = banner; alertAt = scene.card ? sight : at;
    hud.canLookAt = !!alertAt && canTurnToAlert() && Math.hypot(alertAt.x - position.x, alertAt.z - position.z) > LOOK_AT.closest;
    hud.mapJammed = jammed; hud.mapDangers = jammed ? [] : dangers; hud.cloudCover = cloud;
    // A jammed map or a Levolution substation: either puts the city's lights out.
    blackout += (Math.max(jammed ? 1 : 0, stageDarkness(stageEvents, snapshot.levolution?.events ?? [], eventClock)) - blackout) * Math.min(1, dt * 1.5);
    transportNear = engine.mode ? { mode: engine.mode, gain: distanceGain(engine.distance), effort: engine.effort } : null;
    combatAudio.transport(worldLoops.playing('transport') ? null : engine.mode, engine.distance, engine.effort);
    combatAudio.loop('jet', Math.min(jet, ambientJet)); combatAudio.loop('raid', raid); combatAudio.loop('drone', drone); combatAudio.loop('siren', siren ? 0 : Infinity);
  }
  /** Local grenades need their particles stepped even when there is no arena snapshot. */
  function updateCombatVisuals(dt: number) {
    const snapshot = hud.arena, events = snapshot?.events ?? [], listener = camera.position;
    const happened = combatVisuals.update(dt, events, eventClock, camera, snapshot?.raiders ?? [], snapshot?.transports ?? []);
    for (const { at, drift, size } of vehicles.takeHullBlasts()) {
      const distance = at.distanceTo(listener); combatVisuals.hullBlast(at, size, drift); combatAudio.boom(distance, size); ambientSky.startle(at, size);
      shake = Math.min(1, shake + Math.max(0, 1 - distance / (70 * size)) * .9 * Math.min(1.2, size));
    }
    for (const { at, size, heat } of vehicles.takeHullBurns()) combatVisuals.hullBurn(at, size, heat);
    // The raid helicopter's pilot-controlled chin mount; rifle passengers use regular actor shots.
    happened.shots.slice(0, 2).forEach(at => otherShot(at, 7.62, 60));
    for (const { at, size } of happened.blasts) {
      const distance = at.distanceTo(listener); combatAudio.boom(distance, size);
      shake = Math.min(1, shake + Math.max(0, 1 - distance / (60 * size)) * .8);
    }
    const live = combatVisuals.counts, census = `${events.length}/${live.fire}/${live.smoke}/${live.craters}/${live.transports}/${live.flyers}/${live.raiders}/${live.pits}/${live.crates}/${live.puffs}/${live.debris}/${live.sparks}`;
    if (census !== canvas.dataset.combatEvents) canvas.dataset.combatEvents = census;
  }
  /** A supply crate this player reached first: field loot round it on an expedition, a top-up anywhere else. */
  function openSupply(event: CombatEventDescriptor) {
    pickupSound('combat-pickup-crate');
    if (expedition && markers) {
      const items = expedition.loot.supply(expedition.zone, event.id, { x: event.target.x, z: event.target.z, y: vertical }, lootGround);
      for (const item of items) markers.addDrop(item);
      hud.fieldLoot = expedition.loot.remaining(expedition.zone);
      hud.lootNotice = `Supply drop open: ${items.map(item => item.name).join(', ')}. E to take.`; lootNoticeTime = 5;
    } else {
      ammoPlacementSource = 'supply';
      resupplyEquipment(loadout, specs, equipment.carriedFamilies, supplies, { ammunition: true, supplies: {} }, carrierAccessible());
      delete hud.secondWind; hud.health = hud.maxHealth; hud.armor = equipment.armor; arenaRuntime?.setVitals({ health: hud.health, armor: hud.armor });
      hud.lootNotice = 'Supply drop open: ammunition topped up, health and plates restored.'; lootNoticeTime = 5;
    }
    comms.add('system', 'Supplies', hud.lootNotice); radioCall('pickup');
  }
  /**
   * The sky beyond the district. Its jets share the combat events' roar; it
   * keeps its jets and rockets back while a real air raid is on, so nothing of
   * it reads as part of the raid.
   */
  function updateAmbientSky(dt: number) {
    const raid = (hud.arena?.events ?? []).some(e => e.kind === 'air-raid' && combatPhase(e, eventClock) !== 'done');
    // The district's set pieces (a train's door chime, a liner's horn) on the same clock that moves them.
    if (hud.elapsed < cueClock) cueClock = hud.elapsed;
    for (const cue of world.cues?.(cueClock, hud.elapsed) ?? []) ambientSky.cue(cue.kind, cue.at);
    cueClock = hud.elapsed;
    const sky = ambientSky.update(dt, { camera, listener: camera.position, bounds: world.bounds, night: nightLevel(atmosphere.light.lighting.elevation), quiet: raid });
    ambientJet = sky.jet; nightLights.shine(sky.lights, camera.position);
    const census = ambientSky.census; if (census !== canvas.dataset.ambientSky) canvas.dataset.ambientSky = census;
  }
  /** Debug: put one of the sky's set pieces up ahead of you now, whatever the hour. */
  function triggerAmbient(kind: AmbientKind) { if (!disposed) ambientSky.trigger(kind, yaw); }
  /**
   * Debug: call an event in now. Area events land ahead of you (artillery 35 m,
   * smoke 25 m, a supply drop 30 m, a blackout on you); hunters come for you;
   * a transport plans its own drop.
   */
  /** Debug, solo only: start one of this map's Levolution events now. */
  function triggerLevolution(binding: string) {
    if (!arenaRuntime || disposed) return;
    const refused = () => { hud.message = 'That has already happened this match. Restart the match to see it again.'; publish(); };
    if (!arenaRuntime.triggerLevolution(binding, refused)) refused();
  }
  function triggerCombatEvent(kind: string) {
    if (!arenaRuntime || !hud.combatEventsAvailable || disposed) return;
    if (kind==='proxy-cargo' && expedition) { if(!arenaRuntime.triggerProxyOperation())hud.message='No clear recovery approaches nearby, or an operation is already active.'; publish(); return; }
    const plugin = getCombatEvent(kind), transport = kind.startsWith('transport-'); if (!plugin) return;
    const reach = transport || plugin.targeting?.policy === 'player' ? null : ({ 'smoke-screen': 25, 'supply-drop': 30, blackout: 0 } as Record<string, number>)[kind] ?? 35;
    const ahead = reach === null ? undefined : { x: position.x - Math.sin(yaw) * reach, z: position.z - Math.cos(yaw) * reach };
    const refused = () => {
      hud.message = transport ? 'No clear drop for that transport right now.' : !hud.arenaSelf?.alive && reach === null ? 'That event comes for you: call it once you are back on your feet.'
        : kind === 'mortar' || kind === 'sniper' ? 'Nowhere for that team to set up here right now.' : 'Fire control is busy. Try again when the current events finish.';
      publish();
    };
    if (!arenaRuntime.triggerEvent(kind, ahead, refused)) refused();
  }

  const resize = () => {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    if (engaged) renderer.setSize(width, height);
    occlusion.setSize(); camera.aspect = viewCamera.aspect = width / height;
    camera.updateProjectionMatrix(); viewCamera.updateProjectionMatrix();
  };
  // Render scale applies at once: a surface kept from the last district may predate a change.
  let pixelRatio = fpsPixelRatio();
  if (engaged) renderer.setPixelRatio(pixelRatio);
  const unsubscribeGraphics = subscribeGraphics(() => {
    const next = fpsPixelRatio();
    if (disposed || next === pixelRatio) return;
    pixelRatio = next; if (engaged) renderer.setPixelRatio(pixelRatio); resize();
  });
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  running.push(() => { unsubscribeGraphics(); observer.disconnect(); });
  // A frame skipped under the cap runs nothing; the next one takes the whole time step.
  const frameLimiter = createFrameLimiter();
  let captureCanvas: HTMLCanvasElement | undefined, pendingCapture: (() => void) | undefined;
  function captureFrame(maxWidth = 640): Promise<string | null> {
    if (disposed || pendingCapture) return Promise.resolve(null);
    return new Promise(resolve => {
      const timer = setTimeout(() => { pendingCapture = undefined; resolve(null); }, 800);
      pendingCapture = () => {
        clearTimeout(timer); pendingCapture = undefined;
        if (disposed) { resolve(null); return; }
        try {
          captureCanvas ??= document.createElement('canvas');
          captureCanvas.width = Math.min(canvas.width, Math.max(1, Math.min(640,maxWidth)));
          captureCanvas.height = Math.max(1, Math.round(canvas.height * captureCanvas.width / canvas.width));
          const ctx = captureCanvas.getContext('2d');
          if (!ctx) { resolve(null); return; }
          ctx.drawImage(canvas,0,0,captureCanvas.width,captureCanvas.height);
          const data = captureCanvas.toDataURL('image/jpeg',0.6).split(',')[1];
          resolve(data && data.length <= 273064 ? data : null);
        } catch { resolve(null); }
      };
    });
  }
  const animate = (now: number) => {
    if (disposed || !engaged) return;
    if (!frameLimiter(now, getGraphicsSettings().frameCap)) { frame = requestAnimationFrame(renderFrame); return; }
    beginProfiledFrame(now, renderer);
    options.beforeFrame?.();
    const realDt = Math.max((now - lastTime) / 1000, 0), dt = Math.min(realDt, 0.05); lastTime = now;
    if (hud.phase === 'playing' && hud.arenaSelf?.alive !== false && !document.hidden) {
      const spent = Math.min(realDt, .25) * 1000;
      rentalTimeSpent += spent;
      fieldProfile = spendRentalTime(fieldProfile, spent, { deferRentalExpiry: true }); respawnProfile = spendRentalTime(respawnProfile, spent);
      equipment = tickLoadoutRentals({ ...equipment, weapons: specs }, spent); specs = equipment.weapons;
      options.onRentalTime?.(spent);
    }
    if (hud.phase === 'complete' || hud.phase === 'defeated' || hud.arenaSelf?.alive === false) settleEquipmentRentals();
    // Stop controls even if a browser/VM delays or drops pointerlockchange.
    if (['playing', 'deploying'].includes(hud.phase) && !respawnDescent && !hud.mapExpanded && !consoleHeld && !hud.proxyMenu && (!expedition || hud.arenaSelf?.alive !== false) && !pilotEnabled && inputMode === 'mouse' && document.pointerLockElement !== canvas && performance.now() >= mapCaptureUntil) pause();

    if (pilotEnabled && ['complete', 'defeated', 'error'].includes(hud.phase)) { pilotEnabled = false; pilot.reset(); strategicPlanner?.reset(); }
    if (hud.phase === 'deploying' || hud.phase === 'playing') briefing.advance(realDt);
    if (hud.phase === 'deploying') {
      deploymentIntro.advance(realDt);
      if (!deploymentIntro.active) finishDeployment();
    }
    if (pilotEnabled && hud.phase === 'playing' && now >= nextPilotAt) { nextPilotAt = now + PILOT_INTERVAL * 1000; updatePilot(now / 1000); }
    recoverSimulation();
    if (disposed || travelPending) return;
    const previousHull = vehicles.mounted ? { ...vehicles.mounted } : null;
    const previousVehicle = vehicles.active, previousHeading = vehicles.viewMounted?.yaw;
    if (expedition && markers) {
      const { expired, fading } = expedition.loot.step(realDt);
      for (const id of expired) markers.remove(id);
      for (const { id, opacity } of fading) markers.fade(id, opacity);
      if (expired.length) hud.fieldLoot = expedition.loot.remaining(expedition.zone);
    }
    updateArena(realDt);
    // The host answers a reset after the call, so the setup screen stands the dummies up again when it does.
    if (hud.phase === 'ready') updateRangeTargets();
    if (arenaRuntime) {
      vehicles.sharedStep(realDt, vehicles.active && hud.phase === 'playing' && !arenaConditionModifiers(conditions).frozen ? sharedVehicleControls() : undefined);
      arenaRuntime.presentVehicleRiders(vehicles.viewStates);
      if (previousVehicle === vehicles.active && previousHeading !== undefined && vehicles.viewMounted)
        yaw += carChase.turn(Math.atan2(Math.sin(vehicles.viewMounted.yaw - previousHeading), Math.cos(vehicles.viewMounted.yaw - previousHeading)), realDt, vehicles.active !== 'car' || firstPersonVehicle() || !!motionPreference?.matches);
      if (vehicles.active !== 'car' || firstPersonVehicle()) carChase.reset();
    }
    let moving = false, sprinting = false, fireReady = true;
    // Let the final dummy settle behind the results without advancing the drill timer.
    if (practiceRange && hud.phase === 'complete' && rangeCompletionAge < RANGE_DESPAWN_SECONDS) {
      rangeCompletionAge += realDt;
      updateRangeTargets(hud.elapsed + rangeCompletionAge);
    }
    // The arena keeps running behind pause menus, including magazine reloads.
    // A range waits with its player, so a reload does too.
    if (options.arena && (!onRange || hud.phase === 'playing')) loadout.forEach((state, i) => advanceWeapon(state, i, realDt, specs, gunRates()));
    if (hud.chatter.length && hud.chatter[0].until <= now / 1000) hud.chatter = hud.chatter.filter(line => line.until > now / 1000);
    if (hud.phase === 'playing' && hud.arenaSelf?.alive) {
      if (arenaConditionModifiers(conditions).frozen) { keys.clear(); moveStick = null; trigger = false; burstLeft = 0; pullBuffer = 0; bodyMotion.x = bodyMotion.z = 0; endSlide(slide); mantle.active = false; endDive(dive); }
      if (vehicles.mounted || merlionOperating()) { endSlide(slide); mantle.active = false; endDive(dive); }
      bloom.forEach((state, i) => advanceBloom(state, dt * (i === hud.weapon && !trigger ? specs[i].handling?.releaseRecovery ?? 1 : 1)));
      calloutTime = Math.max(0, calloutTime - realDt); if (!calloutTime) hud.callout = '';
      updateRangeTargets(Math.max(hud.elapsed, eventClock)); tendMotorPools(realDt);
      if(merlionOperating()) {
        carry.set(0,0,0);velocityY=0;bodyMotion.x=bodyMotion.z=0;
        if(hud.arenaSelf)position={x:hud.arenaSelf.x,z:hud.arenaSelf.z};
      } else if (vehicles.mounted) {
        if (vehicles.mounted) position = { x: vehicles.mounted.x, z: vehicles.mounted.z };
        carry.set(0, 0, 0);
        if (heldCrossing) { if (vehicles.mounted) commitTravel(heldCrossing, true); else heldCrossing = null; if (travelPending) return; }
        if ((expedition || rangeTravel) && previousHull && vehicles.mounted && !heldCrossing) {
          const crossing = resolveVehicleCrossing(region, previousHull, vehicles.mounted, { yaw, pitch });
          if (crossing) {
            const room = (expedition ?? rangeTravel)?.arrivalClear?.(crossing.transition.to, crossing.state);
            // Held for the crew's answer, the game goes on: only a crossing that is made ends this frame here.
            if (room) { commitTravel(crossing.transition, true); if (travelPending) return; }
            else if (room === false) vehicles.setNotice('Crossing blocked: reverse and realign with the vehicle lane.');
            else { const destination = buildDistrictWorld(crossing.transition.to); try {
              const flight = [...sceneFlightObstacles(destination.scene), ...getTraversalObstacles(destination.scene)].map(o => ({ ...o, minY: o.minY ?? 0, maxY: o.maxY ?? Infinity }));
              if (vehicleArrivalClear(crossing.state, destination.obstacles, flight, destination.bounds)) { commitTravel(crossing.transition, true); if (travelPending) return; }
              else vehicles.setNotice('Crossing blocked: reverse and realign with the vehicle lane.');
            } finally { destination.dispose(); } }
          }
        }
      } else {
      for (const dt of movementFrameSteps(realDt)) {
        const move = resolveMovement(keys, moveStick, stickRunning), stickRan = stickRunning;
        stickRunning = !!moveStick && move.sprint;
        // The thumb entering the sprint zone is touch's fresh sprint key: it asks a crouch or a prone body to stand.
        if (inputMode === 'touch' && stickRunning !== stickRan) sprintStands = stickRunning && moveStick?.sprint === true && (crouchRequested() || prone);
        const forward = move.forward, side = move.side;
        const onGround = grounded(), burden = movement(), wade = stageEvents.length && hud.arena?.levolution ? stageWade(stageEvents, hud.arena.levolution.events, eventClock, position.x, position.z, vertical - (world.bounds.groundHeight?.(position.x, position.z) ?? 0)) : null, footScale = footSpeedScale(foodEffects) * (wade?.pace ?? 1);
        wadeDepth = wade?.depth ?? 0;
        // A car driven onto whoever is standing here leaves them beside it, not inside it.
        if (!mantle.active && !swimming()) {
          const aside = vehicles.pushedAside(position, vertical, dt, (x, z) => footMovement.canOccupy(x, Math.max(vertical, world.bounds.groundHeight?.(x, z) ?? 0), z, .38, prone ? .6 : 1.8, liftCollision()));
          if (aside) position = { ...position, ...aside };
        }
        coolSlide(slide, dt);
        tickDive(dive, dt);
        if (onGround) { lastGroundY = vertical; if (dive.flying) { landDive(dive, bodyMotion.x, bodyMotion.z); if (dive.thump === 0) feel('land', 1); } }
        // Stood or crouched up, or in the water, the belly slide is over.
        if (dive.belly && (!prone || swimming())) { bodyMotion.x = dive.x * dive.speed; bodyMotion.z = dive.z * dive.speed; dive.belly = false; }
        if (mantle.active) {
          // The climb follows its planned path; nothing else moves the body until it is over.
          const at = advanceMantle(mantle, dt);
          carry.set((at.x - position.x) / Math.max(dt, 1e-4), 0, (at.z - position.z) / Math.max(dt, 1e-4));
          position = { ...position, x: at.x, z: at.z }; vertical = at.y; velocityY = 0;
          moving = true; sprinting = wasSprinting = false; fireReady = false;
          if (!mantle.active) {
            // It comes off the top at a walk, in the direction it climbed.
            const pace = Math.min(INFANTRY_SPEED.walk * footScale * burden.movement, 3.6);
            bodyMotion.x = mantle.dirX * pace; bodyMotion.z = mantle.dirZ * pace;
            if (!mantle.vault) { landMovement(bodyMotion, 2.4); movementSound(.4, true); }
          }
          continue;
        }
        const shutterCollision = () => propStates.size ? shutterSolids(propSites, propStates, hud.arena?.elapsed ?? 0, position, .38) : [];
        const dynamicCover = () => [...vehicles.footObstacles().slice(world.obstacles.length), ...liftCollision(), ...shutterCollision()];
        const beginMantle = (plan: MantlePlan) => {
          endSlide(slide); keyboardCrouch.clear(); keys.delete('c');
          startMantle(mantle, { x: position.x, y: vertical, z: position.z }, plan, .7 + .3 * burden.movement);
          bodyMotion.x = bodyMotion.z = 0; velocityY = 0; bodyMotion.compressionVelocity -= .5;
          handsSound('world-cloth-up', 0); wasSprinting = false;
        };
        const facing = movementInput(1, 0, yaw, 1, 1);
        // Sprint out of a crouch or from prone: stand as soon as there is headroom, and the run follows.
        if (sprintStandsUp(sprintStands, keyboardCrouch.holding, slide.active, diving(dive) || prone && !onGround, forward) && footMovement.canOccupy(position.x, vertical, position.z, .38, 1.8, liftCollision())) { sprintStands = false; prone = false; keyboardCrouch.clear(); keys.delete('c'); }
        // Crouch mid-sprint is a slide. Sprinting needs a standing body, so last frame's run is the proof.
        if (!mountedHorse() && wasSprinting && crouchRequested() && !prone && onGround && !swimming() && wadeDepth < WADE.noSprint) startSlide(slide, bodyMotion.x, bodyMotion.z, INFANTRY_SPEED.sprint * footScale * burden.movement, INFANTRY_SPEED.crouch * footScale * burden.movement);
        if (slide.active && (prone || swimming() || wadeDepth >= WADE.noSprint)) endSlide(slide);
        const poseStance = stance();
        const wantsSprint = !swimming() && wadeDepth < WADE.noSprint && move.sprint && forward > .5 && poseStance === 'stand' && !armsFull(), pulled = trigger || burstLeft > 0 || pullBuffer > 0;
        sprintIntent = wantsSprint && keys.has('shift');
        // Fire beats sprint: a held trigger drops the run to a jog, and it picks back up on its own.
        // Aim beats it too, and the sights wait out the same raise. A toggled aim gives way to a fresh sprint key.
        const sprintKey = keys.has('shift');
        if (!pilotEnabled && sprintDropsToggledAim(touchAim, ads, sprintKey, sprintKeyWas, wantsSprint)) { touchAim = false; publish(); }
        sprintKeyWas = sprintKey;
        const aimHeld = (ads || touchAim) && !grenadeHeld && !grenadeAfter;
        airAim = aimHeld && !onGround && !swimming();
        // Sights already up have nothing to raise: a landing or a shot from an aimed jump does not wait.
        ({ sprint: sprinting, fire: fireReady } = advanceSprintBreak(sprintBreak, wantsSprint, pulled || aimHeld && onGround, wasSprinting && !actualAim, dt, burden.sprintOut * (specs[hud.weapon].handling?.sprintOut ?? 1)));
        sightsReady = sprintBreak.raise === 0;
        // A fresh trigger pull or sprint key stops a reload; one already held when
        // it began does not, and a held sprint drops to a run until the reload ends.
        if (loadout[hud.weapon].reloadRemaining > 0) {
          if (reloadInterrupt(reloadGate, pulled, sprintIntent, roundReady(loadout[hud.weapon], specs[hud.weapon]))) stopReload();
          else sprinting = false;
        }
        // A fresh trigger pull or sprint key puts a supply away; one already held walks.
        if (supplyUse) { if (reloadInterrupt(supplyGate, pulled, sprintIntent, true)) endSupply(); else sprinting = false; }
        const riding = mountedHorse();
        const mountGait = riding ? horseGait(forward, side, move.sprint && !grenadeHeld && !supplyUse, ads || touchAim) : undefined;
        gait = mountGait?.name ?? 'Walk';
        const crawl = mobilityBenefits(equipment.mobilityAid).crawl;
        const crawlBonus = crawl && poseStance === 'prone' && onGround && onHardGround() ? crawl : 0;
        const speed = swimming()?SWIMMING.speed : (poseStance === 'prone' ? INFANTRY_SPEED.prone * (1 + crawlBonus) : poseStance === 'crouch' ? INFANTRY_SPEED.crouch : sprinting ? INFANTRY_SPEED.sprint : (ads || touchAim) ? Math.min(INFANTRY_SPEED.walk, INFANTRY_SPEED.aim * burden.aimMove) : INFANTRY_SPEED.walk) * (armsFull() ? STOCK_RULES.heavyPace : 1) * (supplyUse ? SUPPLY_MOVE_SCALE : 1) * footScale;
        // A dive is committed: the stick does nothing until it lands.
        const target = diving(dive) ? { x: 0, z: 0 } : movementInput(forward, mountGait ? side * .35 : side, yaw, mountGait ? mountGait.speed * (arenaConditionModifiers(conditions).frozen ? 0 : 1) : speed * burden.movement, 1);
        const canStandUp = () => footMovement.canOccupy(position.x, vertical, position.z, .38, 1.8, liftCollision());
        if (!riding && consumeJump(bodyMotion, onGround, poseStance === 'stand' && bodyMotion.eye > 1.6 || slide.active && canStandUp(), dt)) {
          // Pressed into cover too tall to hop, the jump climbs it or goes over instead.
          const plan = forward > .3 && !swimming() && !armsFull() ? planMantle(footMovement, { x: position.x, y: vertical, z: position.z }, facing.x, facing.z,
            { minLift: MANTLE_GROUND_MIN, reach: MANTLE_REACH, vault: true, extra: dynamicCover() }) : null;
          if (plan) { beginMantle(plan); continue; }
          // Waist-deep, there is no jumping: only the climb out, above.
          velocityY = wadeDepth >= WADE.noCrouch ? 0 : INFANTRY_JUMP_SPEED * burden.jumpVelocity;
          // Jumping out of a slide stands up and keeps what the slide was carrying.
          if (slide.active) { endSlide(slide); keyboardCrouch.clear(); keys.delete('c'); }
        } else if (!riding && !onGround && !swimming() && !prone && !slide.active && velocityY < 1 && forward > .5 && !armsFull()) {
          // A jump that falls short of a ledge catches it. The reach is measured from where
          // the jump left the ground, so a hop never climbs higher than a standing mantle.
          const plan = planMantle(footMovement, { x: position.x, y: vertical, z: position.z }, facing.x, facing.z,
            { minLift: MANTLE_AIR_MIN, reach: Math.min(MANTLE_AIR_REACH, lastGroundY + MANTLE_REACH - vertical), vault: false, extra: dynamicCover() });
          if (plan) { beginMantle(plan); continue; }
        }
        const slideWasActive = slide.active, bellyWasActive = dive.belly;
        const grade = !onGround ? 0 : slide.active ? gradeAlong(slide.x, slide.z) : dive.belly ? gradeAlong(dive.x, dive.z) : 0;
        const foldingSupport = specs[hud.weapon].requiresMount && !prone && (handling[hud.weapon]?.bipodDeployment ?? 0) > .25;
        const own = slide.active ? advanceSlide(slide, target.x, target.z, onGround, dt, grade) : dive.belly ? advanceBelly(dive, dt, grade) : advanceGroundMotion(bodyMotion, target.x, target.z, (onGround || swimming()) && velocityY <= 0, burden.movement, poseStance, braced() || !!foldingSupport, dt);
        // A burst hydrant carries whoever stands in its water along with it.
        const flow = propStates.size && !riding && !swimming() ? waterPush(propSites, propStates, hud.arena?.elapsed ?? 0, { x: position.x, y: vertical + 1.75, z: position.z }) : undefined;
        const delta = flow ? { x: own.x + flow.x * dt, z: own.z + flow.z * dt } : own;
        // Keep enough clearance for the head while lowering into a crawl.
        const clearance = Math.max(eyeHeight(), bodyMotion.eye) + .05;
        const height = footMovement.canOccupy(position.x, vertical, position.z, .38, clearance,liftCollision()) ? clearance : eyeHeight() + .05;
        const reachWater = riding && playerMovement.isWater(position.x + delta.x, position.z + delta.z);
        // People are solid: stopped head on, sliding past at an angle. Not while a lift carries the body.
        const past = stepPastBodies({ x: position.x, y: vertical + 1.75, z: position.z }, delta.x, delta.z, solidPeople());
        leaningOn = past.by && Math.hypot(past.dx, past.dz) < Math.hypot(delta.x, delta.z) * .5 ? past.by.id : undefined;
        // A dive up a slope clears the ground it leaves and lands on the ground that rises to it, instead of stopping against it.
        const rise = dive.flying ? meetRise(footSupport, position.x, vertical, position.z, past.dx, past.dz, velocityY, dt) : null;
        if (rise) { vertical = rise.feet; if (rise.impact !== undefined) velocityY = 0; }
        const next = playerMovement.move({ ...position, y: vertical, velocityY }, reachWater ? 0 : past.dx, reachWater ? 0 : past.dz, dt, riding ? HORSE_RADIUS : .38, riding ? HORSE_HEIGHT : height,
          dynamicCover(), INFANTRY_GRAVITY);
        moving ||= Math.hypot(next.x - position.x, next.z - position.z) > .0001;
        carry.set((next.x - position.x) / Math.max(dt, 1e-4), 0, (next.z - position.z) / Math.max(dt, 1e-4));
        // A blocked axis loses momentum instead of storing a burst against the wall.
        if (Math.abs(next.x - position.x - delta.x) > .001) bodyMotion.x = carry.x;
        if (Math.abs(next.z - position.z - delta.z) > .001) bodyMotion.z = carry.z;
        if (slideWasActive) {
          resolveSlideContact(slide, delta.x, delta.z, next.x - position.x, next.z - position.z);
          // Walking takes over from wherever the slide got to, so its end has no jolt.
          bodyMotion.x = slide.x * slide.speed; bodyMotion.z = slide.z * slide.speed;
          // Still asking to run when it ends, a slide comes up into the run; otherwise it stays down.
          if (!slide.active && move.sprint && forward > .5 && !keyboardCrouch.holding && canStandUp()) { keyboardCrouch.clear(); keys.delete('c'); }
        }
        if (bellyWasActive) {
          resolveBellyContact(dive, delta.x, delta.z, next.x - position.x, next.z - position.z);
          // The crawl takes over from wherever the belly got to.
          bodyMotion.x = dive.x * dive.speed; bodyMotion.z = dive.z * dive.speed;
        }
        const impactSpeed = Math.max(next.impactSpeed, rise?.impact ?? 0);
        if (impactSpeed > 1.5) {
          landMovement(bodyMotion, impactSpeed);
          // A dive comes down on the chest and its kit, not the boots: soft ground muffles it.
          if (dive.flying) { const ground = surfaceUnder(next.x, next.y, next.z); handsSound(ground === 'foliage' || ground === 'dirt' ? 'world-dive-land-soft' : 'world-dive-land', 0, Math.min(1.2, .55 + impactSpeed / 10)); }
          else movementSound(Math.min(1, impactSpeed / 9), true);
          feel('land', impactSpeed / 9);
        }
        wasSprinting = sprinting;
        const previousPosition = position;
        position = next;
        vertical = next.y; velocityY = next.velocityY;
        if(swimming()){prone=false;keyboardCrouch.clear();if(!swimmingCanFire(hud.weapon,carry.length()))touchAim=actualAim=false;if(supplyUse)endSupply();if(grenadeHeld){grenadeHeld=null;grenadeFireHeld=false;grenadePicker=null;}}
        if ((expedition || rangeTravel) && !vehicles.active && onTheGround() && velocityY <= 0) {
          const crossing = resolveWorldBorderCrossing(region, previousPosition, position, { yaw, pitch });
          if (crossing) { commitTravel(crossing, true); return; }
        }
      }
      }
      // Recoil and the effect pools run on wall-clock time, as the weapon
      // cooldowns already do: on a renderer slow enough that `dt` is clamped,
      // rounds still leave at their real rate, so anything the shot throws off
      // has to settle at its real rate too or it piles up.
      firearmShake.advance(realDt); flinch.advance(realDt); shoulderMotion.advance(realDt);
      advanceRecoil(kick, realDt * (!trigger ? specs[hud.weapon].handling?.releaseRecovery ?? 1 : 1)); applyAimPush();
      stepCarrier(realDt);
      updateCameras(Math.min(realDt, .25), moving, sprinting);
      turnToAlert(realDt); refreshAimAssist(realDt); trackAimAssist(realDt);
      vehicleAimTimer -= realDt;
      if (vehicles.active && vehicleAimTimer <= 0) { aimVehicle(); vehicleAimTimer = .05; }
      if (supplyUse && (vehicles.active || hud.health <= 0)) endSupply();
      stepSupply(realDt);
      stepFood();
      wasSprinting = sprinting;
      stepCarrying(realDt); stepGesture(realDt); stepKnife(realDt); hud.knife = knifeAllowed() ? knifeOut : null;
      if ((trigger || burstLeft > 0 || pullBuffer > 0) && fireReady && !knifeBusy() && !onlyKnife() && !gestureBusy() && !carryBusy() && !supplyUse && !reserveTransferProgress && !grenadeHeld && !grenadeAfter && !arenaConditionModifiers(conditions).frozen && hud.phase === 'playing') { if (!vehicles.active || vehicles.canUseFirearm) shoot(); }
      pullBuffer = Math.max(0, pullBuffer - realDt);
    } else { endSlide(slide); advanceRecoil(kick, realDt); applyAimPush(); carry.set(0, 0, 0); updateCameras(dt, false, false); }
    updateAmbientSky(realDt);
    updateCombatEvents(realDt);
    stepGrenadePlayer(realDt);
    updateCombatVisuals(realDt);
    // A step takes as long as it takes: the gun it is climbed with never runs dry.
    if (ladder && hud.phase === 'playing' && loadout[hud.weapon].reserve <= 0) resupplyEquipment(loadout, specs, equipment.carriedFamilies, supplies, { ammunition: true, supplies: {} }, carrierAccessible());
    if (expedition || matchDrops) { updateExpeditionPrompts(); lootNoticeTime = Math.max(0, lootNoticeTime - realDt); if (!lootNoticeTime) hud.lootNotice = ''; }
    hurtTime = Math.max(0, hurtTime - dt); hud.hurt = hurtTime > 0;
    if (deathScene) { deathScene.age += realDt; if (expedition && deathScene.age >= DEATH_WINDOW_SECONDS) endDeathScene(); }
    hitDirections.advance(realDt);
    hitOverlay.render(viewer(), hitDirections.list, hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false);
    hitTime = Math.max(0, hitTime - dt);
    // Drawn, the rounds fly once the frame is on screen (below); what they strike shows next frame.
    const roundsAfterDraw = drawWorld;
    if (!roundsAfterDraw) advanceRounds(realDt);
    floorCheck -= realDt;
    if (floorCheck <= 0 && hud.phase === 'playing' && !vehicles.mounted) {
      floorCheck = .75; brassSurfaces.clear();
      floorRay.ray.origin.copy(camera.position);
      const ground = firstVisibleHit(floorRay, gameplayCandidates());
      brassFloor = ground ? ground.point.y : 0;
    }
    // From a vehicle they fall to the ground under it.
    if (vehicles.mounted) brassFloor = vehicles.active === 'car' ? vehicles.mounted.y - .13 : world.bounds.groundHeight?.(vehicles.mounted.x, vehicles.mounted.z) ?? 0;
    // A hair proud of the deck, so a case lies on it rather than in it.
    othersShots.update(dt, camera);
    // After the rest have aged, so that each is on screen from its first instant.
    if (mountedShots.length) { mountedShots.forEach(drawMountedShot); mountedShots.length = 0; othersShots.update(.004, camera); }
    effects.streaks.light(skyLight());
    effects.update(realDt, camera, brassFloor + .004, particleFloor);
    for (const landing of effects.landings) casingAudio.land(landing, landing.speed, camera.position.distanceTo(landing), panTo(landing), brassSurface(landing));
    impactAudio.update(); bulletFlybys.update(); casingAudio.update();
    gunshots.update(); emptyFireAudio.update();
    reloadAudio.update();
    // One string, written only when it changes, so a browser smoke can watch
    // the pools without the frame paying for four attribute writes.
    const live = effects.counts, census = `${live.casings}/${live.impacts}/${live.sparks}/${live.scorches}`;
    if (census !== canvas.dataset.fxCensus) canvas.dataset.fxCensus = census;
    if (String(live.streaks) !== canvas.dataset.fxStreaks) canvas.dataset.fxStreaks = String(live.streaks);
    const water = `${live.splashes}/${live.droplets}`;
    if (water !== canvas.dataset.fxSplash) canvas.dataset.fxSplash = water;
    const kicked = kick.pitch.toFixed(4);
    if (kicked !== canvas.dataset.fxRecoil) canvas.dataset.fxRecoil = kicked;
    // The aim the weapon is currently holding, which is the half a smoke can
    // tell apart from decoration.
    const climb = kick.climb.toFixed(4);
    if (climb !== canvas.dataset.fxClimb) canvas.dataset.fxClimb = climb;
    if (effects.style.id !== canvas.dataset.fxStyle) canvas.dataset.fxStyle = effects.style.id;
    const mountedSpeed = Math.abs(vehicles.felt?.speed || 0), clockNow = performance.now() / 1000;
    worldLoops.update(worldLoopTargets({ ...carNoise(realDt), playing: hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false || hud.phase === 'playing' && !!hud.arenaSelf?.parachuting, deafened: !!conditions.deafened,
      vehicle: vehicles.active ?? null, speed: mountedSpeed, rain: atmosphere.air.rain, wind: atmosphere.air.wind * atmosphere.air.gust, sheltered: atmosphere.air.sheltered, underground: underground(), coastal: !!COASTAL_SEA[region ?? ''],
      hydrant: hydrantNear(), merlionFiring: merlionOperating() && trigger, inMovingLift: wasInMovingLift, parachuting: wasParachuting, transport: transportNear }), hud.muted);
    if (hud.phase === 'playing' && !hud.muted) {
      if ((vehicles.active ?? null) !== lastVehicle && (vehicles.active || lastVehicle)) boarding = { cues: boardingCues((vehicles.active ?? lastVehicle)!, !!vehicles.active), elapsed: 0 };
      else if (vehicles.active && vehicles.seat !== lastSeat && lastSeat !== null) handsSound('world-seat', 0);
      if (lastVehicleSpeed - mountedSpeed > CRASH_SPEED_LOSS && vehicles.active && lastVehicle === vehicles.active && clockNow - lastCrash > .6) { playTake('world-vehicle-crash', .8); lastCrash = clockNow; }
      // Anything lighter than a crash, a wall brushed or somebody hit, is a duller knock.
      const knock = vehicles.active === 'car' ? vehicles.felt?.impact : undefined;
      if (knock && knock.serial !== lastKnock) { if (lastKnock >= 0 && knock.speed > 2.5 && clockNow - lastCrash > .35) { playTake('world-vehicle-crash', Math.min(.5, .12 + knock.speed * .05), { rate: .72 }); lastCrash = clockNow; } }
      lastKnock = vehicles.active === 'car' ? knock?.serial ?? 0 : -1;
      if (boarding) {
        const was = boarding.elapsed; boarding.elapsed += realDt;
        for (const cue of boardingCuesBetween(boarding.cues, was, boarding.elapsed)) playTake(cue.group, cue.level * HANDS_MIX, { pan: cue.pan, rate: cue.rate });
        if (boarding.elapsed >= boarding.cues[boarding.cues.length - 1].at) boarding = null;
      }
      const stroke = dragonBoatStroke(vehicles.active ?? null, mountedSpeed);
      if (stroke && clockNow >= nextStrokeBeat) { playTake('world-dragon-drum', .9); playTake('world-paddle', .7, { pan: Math.random() < .5 ? -.3 : .3 }); nextStrokeBeat = clockNow + stroke; }
      if (pendingBrass && clockNow >= pendingBrass) { if (clockNow - lastBrass > .2) { playTake('world-brass', .55, { pan: .25 }); lastBrass = clockNow; } pendingBrass = 0; }
      const stormNow = atmosphere.air.clock;
      // Thunder follows its bolt by the distance to the cell, and is quieter from further off.
      if (atmosphere.air.storm && stormClock >= 0 && crossedLightning(stormClock, stormNow)) { thunderFrom = lightningStrike(strikeClock(stormNow).index).distance; thunderAt = clockNow + thunderFrom / 343; }
      stormClock = stormNow;
      if (thunderAt && clockNow >= thunderAt) { playTake('world-thunder', (underground() ? .3 : 1) * (1 - .45 * Math.min(1, thunderFrom / 2000)), { pan: Math.random() * .8 - .4 }); thunderAt = 0; }
    }
    lastVehicle = vehicles.active ?? null; lastSeat = vehicles.seat ?? null; lastVehicleSpeed = mountedSpeed;
    if (motor && motorGain && audio) {
      const active = hud.phase === 'playing' && vehicles.mounted && !isDragonBoat(vehicles.mounted.kind) && !hud.muted && !worldLoops.playing('vehicle');
      motorGain.gain.setTargetAtTime(active ? .035 : 0, audio.currentTime, .08);
      motor.frequency.setTargetAtTime(vehicles.active === 'helicopter' ? 54 + Math.sin(hud.elapsed * 24) * 8 : 35 + mountedSpeed * 4, audio.currentTime, .05);
    }
    earRing.update(hud.phase === 'playing' ? conditions.deafened : undefined);
    // One read per slide: the surface raycast is not free.
    slideSurface = slide.active || dive.belly ? slideSurface ?? surfaceUnder(position.x, vertical, position.z) : null;
    slideScrape.update((slide.active || dive.belly) && hud.phase === 'playing' && !conditions.deafened ? (slide.active ? slide.speed : dive.speed) / 8 : 0, slideSurface ?? 'concrete');
    if (hud.phase === 'playing' && hud.arenaSelf?.alive !== false) {
      const pulse = lowHealthPulse(hud.health, hud.maxHealth), clock = audio?.currentTime ?? 0;
      if (!pulse) nextHeartbeat = nextBreath = 0;
      else if (audio?.state === 'running' && !hud.muted) {
        if (clock >= nextHeartbeat) { playTake('combat-heartbeat', pulse.level * .75); nextHeartbeat = clock + pulse.beat; }
        if (pulse.breath && clock >= nextBreath) { if (nextBreath) playTake('combat-breath', .6); nextBreath = clock + pulse.breath; }
      }
    }
    if (hud.phase === 'playing' && hud.health > 0 && hud.arenaSelf?.alive !== false) {
      if (hud.health < hud.maxHealth * .3) radioCall('medical');
      else if (hurtTime > 0) radioCall('hurt');
      else if (hud.incoming) radioCall('contact');
      else if (spareMagazines(loadout[hud.weapon]) < 1) radioCall('lowAmmo');
    }
    matchCalls.step(now / 1000);
    hud.encikCallout = encik.current(now / 1000);
    objectiveBeacons?.update(hud.arena?.facilities?.sites ?? [], hud.objectiveHints && hud.phase === 'playing' && hud.arenaSelf?.alive !== false && !hud.mapExpanded);
    setWaterSwimmer(world.scene, position.x, position.z, hud.phase === 'playing' && hud.health > 0 && swimming());
    // Grass parts round whoever is in it: the player on foot, and the car and helicopter wherever they stand.
    grassBodies.length = 0;
    if (!vehicles.active && hud.health > 0) grassBodies.push(grassBody(0, position.x, vertical, position.z, prone ? 1.5 : 1));
    for (const kind of ['car', 'helicopter'] as const) {
      const v = vehicles.states[kind];
      if (v && !v.despawned && Math.hypot(v.x - position.x, v.z - position.z) < 60) grassBodies.push(grassBody(grassBodies.length, v.x, v.y, v.z, kind === 'car' ? 2.8 : 4.5));
    }
    setFoliageBodies(world.scene, grassBodies);
    // Every rotor turning here, and whatever is driving, whoever or whatever has the controls, moves the air (airflow.ts).
    turningRotors.length = movingBodies.length = 0;
    if (vehicles.rotorTurning) { const at = vehicles.models.helicopter.position; turningRotors.push({ id: 'falcon', x: at.x, y: at.y + FALCON_ROTOR.hub, z: at.z, radius: FALCON_ROTOR.radius, power: 1 }); }
    { const car = vehicles.models.car; if (car.visible) movingBodies.push({ id: 'humvee', x: car.position.x, y: car.position.y, z: car.position.z, ...CAR_BODY }); }
    turningRotors.push(...combatVisuals.rotors, ...streakVisuals.rotors); movingBodies.push(...combatVisuals.bodies);
    setAirSources(world.scene, turningRotors, movingBodies);
    world.animate(hud.elapsed);
    markers?.update(realDt, camera.position);
    rangeFigures?.update(realDt, camera.position);
    // Shadows move the sun's target first; the atmosphere then places the sun from it.
    lightView(realDt);
    // From overhead the grass is laid out where the view will land, not under the camera.
    atmosphere.update(dt, camera, undefined, overviewActive() || deploymentIntro.active ? position : undefined);
    if (debugDatasets) canvas.dataset.rain = JSON.stringify(atmosphere.root.userData.rain);
    // The overview's altitude must not turn a ground-level weather preset into
    // an opaque sheet. Restore the exact world fog after this presentation pass.
    const aerialFog = (overviewActive() || deploymentIntro.active) && world.scene.fog instanceof THREE.Fog ? world.scene.fog : null;
    const fogNear = aerialFog?.near ?? 0, fogFar = aerialFog?.far ?? 0;
    if (aerialFog) { const lift = Math.max(0, camera.position.y - 100); aerialFog.near += lift; aerialFog.far += lift; }
    // Blast shake, two-axis and quickly settling; none at all with reduced motion.
    if (shake > .001) {
      const amount = motionPreference?.matches ? 0 : shake * shake * .035;
      camera.rotation.x += (Math.random() - .5) * amount; camera.rotation.y += (Math.random() - .5) * amount; camera.updateMatrixWorld(true);
      shake *= Math.exp(-realDt * 5);
    }
    const primarySight = weapons[hud.weapon] ? getWeaponSight(weapons[hud.weapon]) : undefined;
    const selectedZoom = scopeZoom.read(specs[hud.weapon]);
    if (primarySight?.scopeFocus && selectedZoom) {
      primarySight.magnification = THREE.MathUtils.damp(primarySight.magnification, selectedZoom.value, 14, realDt);
      if (Math.abs(primarySight.magnification - selectedZoom.value) < .005) primarySight.magnification = selectedZoom.value;
    }
    canvas.dataset.scopeMagnification = String(primarySight?.magnification ?? 1);
    const sightMagnification = cant > .5 || !weapons[hud.weapon] ? 1 : getWeaponSight(weapons[hud.weapon])?.magnification ?? 1;
    const firingShake = firearmShake.sample(aimProgress, sightMagnification, !!motionPreference?.matches || hud.phase !== 'playing');
    const flinchView = flinch.sample(sightMagnification, !!motionPreference?.matches || hud.phase !== 'playing');
    const firingVibration = addPoses(firingShake, flinchView);
    if (debugDatasets) canvas.dataset.firearmShake = JSON.stringify(firingShake);
    if (debugDatasets) canvas.dataset.flinch = JSON.stringify(flinchView);
    const shoulderPose = shoulderMotion.sample(aimProgress, sightMagnification, handling[hud.weapon]?.bipodDeployment ?? 0,
      !!motionPreference?.matches || hud.phase !== 'playing' || !rig.visible || loadout[hud.weapon].reloadRemaining > 0 || inspectElapsed !== null || weaponSwitch !== null);
    if (debugDatasets) canvas.dataset.shoulderMotion = JSON.stringify(shoulderPose);
    if (drawWorld) shoulderMotion.render(rig, shoulderPose, () => firearmShake.render(camera, viewCamera, firingVibration, () => {
      // Prepare tube gain or thermal materials before rendering the scene.
      const visionSpec = equipment.vision?.spec;
      const visionWasOn = visionState.on;
      advanceVision(visionState, visionSpec, realDt, !!motionPreference?.matches, visionOverload(visionSpec, atmosphere.light.lighting.shift, blackout));
      // Too much light: the tube's bright-source protection switched it off.
      if (visionWasOn && !visionState.on && visionSpec) { visionSound('off', visionSpec); publish(); }
      const look = visionSpec?.kind === 'nvg' && hud.phase === 'playing' && !motionPreference?.matches && !overviewActive()
        ? { yaw, pitch } : undefined;
      renderer.toneMappingExposure = vision.begin(visionSpec, visionState, { dt: realDt, lighting: atmosphere.light.lighting, blackout, exposure: renderer.toneMappingExposure, look });
      const opticActive = rig.visible && (!vehicles.active || vehicles.canUseFirearm) && hud.phase === 'playing';
      const nvgAiming = nvgAimingActive(visionSpec, visionState);
      updateRail(opticActive, nvgAiming);
      // Canted past halfway, the offset dot is the sight in use and the prism's magnified image switches off.
      const mountedSight = weapons[hud.weapon] ? getWeaponSight(weapons[hud.weapon]) : undefined;
      setSightNightVision(mountedSight, nvgAiming);
      // Over the top on the open sights there is no glass in use at all: the scope goes back to how it looks at the hip.
      const onIrons = !!mountedSight?.irons && cant > .5;
      const sight = onIrons ? undefined : mountedSight?.offset && cant > .5 ? mountedSight.offset : mountedSight;
      if (onIrons) {
        mountedSight.lens.visible = false;
        if (mountedSight.reflection) mountedSight.reflection.uniforms.aiming.value = 0;
      }
      if (mountedSight?.offset) {
        const unused = sight === mountedSight ? mountedSight.offset : mountedSight;
        unused.lens.visible = false;
        if (unused.reflection) unused.reflection.uniforms.aiming.value = 0;
      }
      canvas.dataset.cant = cant.toFixed(2);
      const graphics = getGraphicsSettings();
      const normalWorldView = !vision.thermal && !nvgAiming && !overviewActive();
      const focusStrength = normalWorldView && opticActive && graphics.depthOfField && occlusion.supported
        ? THREE.MathUtils.smoothstep(aimProgress, .2, 1) : 0;
      const scopeWeight = magnifiedSightWeight(sight);
      // Thermal looks through smoke, and the view from overhead keeps the plain puffs. Through a tube there is smoke but no beams.
      const volumetrics = vision.thermal || overviewActive() || !occlusion.supported ? 'off' : nvgAiming && graphics.volumetrics === 'full' ? 'smoke' : graphics.volumetrics;
      hud.cloudDrawn = volumetrics !== 'off';
      const scopeActive = scopeRenderer.render(world.scene, camera, viewCamera, sight, opticActive, aimProgress, { relief: scopeRelief, focusStrength, through: volumetrics === 'off' ? undefined : occlusion.throughSmoke });
      if (debugDatasets) { canvas.dataset.scopeShadow = JSON.stringify(sight?.scopeEye?.value.toArray() ?? null); canvas.dataset.scopeBox = JSON.stringify(sight?.scopeBox?.value.toArray() ?? null); }
      // Without live capture the glass keeps its tint, coating and clearcoat highlights but shows no scenery.
      const reflectionsOn = getGraphicsSettings().sightReflections;
      const idlePrism = sight && sight !== mountedSight ? mountedSight?.reflection : undefined;
      const reflectionCaptured = opticReflections.render(world.scene, camera, viewCamera, (sight ?? mountedSight)?.reflection, opticActive && reflectionsOn, now / 1000, idlePrism);
      canvas.dataset.scopeActive = String(scopeActive);
      canvas.dataset.reflexPowered = String(!!sight && sight.magnification <= 1.01 && sight.lens.visible);
      canvas.dataset.opticReflection = String(!!sight?.reflection?.uniforms.reflectionReady.value && opticActive);
      canvas.dataset.reflexReflection = String(sight?.magnification === 1 && canvas.dataset.opticReflection === 'true');
      if (reflectionCaptured) canvas.dataset.reflexCaptures = String(Number(canvas.dataset.reflexCaptures || 0) + 1);
      const peripheralStrength = scopeActive ? focusStrength * scopeWeight : 0;
      canvas.dataset.occlusion = String(occlusion.render(!overviewActive() && atmosphere.light.occlusion && !vision.thermal,
        graphics.bloom && !vision.thermal && !nvgAiming,
        normalWorldView && graphics.rainReflections, normalWorldView && graphics.waterReflections,
        normalWorldView ? graphics.godRays : 'off', normalWorldView, sunBlocker,
        focusStrength, volumetrics));
      canvas.dataset.volumetrics = `${occlusion.volumetrics.smoke}:${occlusion.volumetrics.light}`;
      canvas.dataset.depthOfField = String(occlusion.depthOfFieldEnabled);
      if (debugDatasets) canvas.dataset.scopePeripheralBlur = String(peripheralStrength > 0);
      canvas.dataset.godRays = String(occlusion.godRaysEnabled);
      canvas.dataset.smaa = String(occlusion.smaaEnabled);
      canvas.dataset.bloom = String(occlusion.bloomEnabled);
      canvas.dataset.waterReflections = String(occlusion.waterReflectionsEnabled);
      canvas.dataset.waterRefraction = String(occlusion.waterRefractionEnabled);
      if (debugDatasets) canvas.dataset.waterWaves = JSON.stringify(occlusion.waterWaves.stats);
      canvas.dataset.rainReflections = String(occlusion.rainReflectionsEnabled);
      // Over the finished world and under the gun. A thermal sight sees no air, and from overhead there is none to see.
      const airBent = !vision.thermal && !overviewActive() && effects.streaks.bend(renderer, camera, occlusion.solid);
      if (debugDatasets) canvas.dataset.bulletAir = String(airBent);
      const descent = hud.phase === 'deploying' ? deploymentIntro.frame(eyeHeight() + vertical, pitch, deploymentRoof) : null;
      const blurAmount = descent && !motionPreference?.matches && !getEnvironmentSettings().reducedEffects ? descent.blur : 0;
      if (peripheralStrength === 0) frameBlur.presentDeployment(blurAmount);
      canvas.dataset.deploymentBlur = blurAmount.toFixed(4);
      // The gun and hands get their own occlusion, on the same setting and under the same vision limits as the world's.
      canvas.dataset.viewOcclusion = String(viewOcclusion.prepare(rig.visible && !overviewActive() && atmosphere.light.occlusion && !vision.thermal && !nvgAiming));
      if (nvgAiming && rig.visible) vision.captureWorld(viewCamera, sight);
      renderer.clearDepth(); renderer.render(viewScene, viewCamera);
      if (peripheralStrength > 0 && sight) frameBlur.presentScope(peripheralStrength, viewCamera, sight.lens, sight.radius);
      const { lighting } = atmosphere.light, air = atmosphere.air;
      if (getGraphicsSettings().lensEffects) lens.present({ camera, dt: realDt, time: now / 1000, sun: lighting.key, elevation: lighting.elevation, sunColor: lighting.keyColor, dusk: lighting.shift,
        sunlight: air.sunlight, haze: underground() ? 0 : air.haze, rain: underground() ? 0 : air.rain, wind: air.wind * air.gust, sheltered: air.sheltered || underground(),
        swimming: hud.phase==='playing'&&swimming(), swimSpeed:carry.length(),
        sky: atmosphere.lensSky(occlusion.gradeApplied) ?? (world.scene.background instanceof THREE.Color ? world.scene.background : null), thermal: vision.thermal,
        sunRayOverlay: occlusion.sunRayOverlay,
        reduced: getEnvironmentSettings().reducedEffects || !!motionPreference?.matches });
      else lens.clear();
      if (debugDatasets) canvas.dataset.waterRipples = String(atmosphere.root.userData.waterRipples ?? 0);
      if (debugDatasets) canvas.dataset.airflow = JSON.stringify(atmosphere.root.userData.airflow ?? {});
      const lensTag = getGraphicsSettings().lensEffects ? `${lens.status.flare.toFixed(2)}:${lens.status.dust.toFixed(2)}:${lens.status.drops}` : 'off';
      if (lensTag !== canvas.dataset.lens) canvas.dataset.lens = lensTag;
      let iffFrame: IffFrame = EMPTY_IFF_FRAME;
      let wallFrame: IffFrame = EMPTY_IFF_FRAME;
      const reader = iffActive(visionSpec, visionState) && visionSpec?.iff;
      const showCovered = streamerWallhacks && pilotEnabled && hud.phase === 'playing' && hud.health > 0 && coveredDistances.size > 0;
      if (reader || showCovered) {
        const subjects = iffSubjects();
        const scope = scopeActive && sight ? { camera: scopeRenderer.camera, lens: sight.lens, radius: sight.radius, viewCamera, visibility: sight.visibility.value } : undefined;
        if (reader) iffFrame = iffTracker.update(realDt, camera, world.scene, subjects, reader.range, scope);
        if (showCovered) wallFrame = projectIffFrame(subjects.filter(s => s.side === 'enemy' && s.points.length), coveredDistances, camera, scope);
      }
      if (!reader) iffTracker.reset();
      // Unmagnified boxes as side:id, then a scope's as side:id:zoom, and the reticle's side.
      const iffTag = iffFrame.boxes.map(b => `${b.side[0]}:${b.id}${b.zoomed ? ':zoom' : ''}`).join(',') + (iffFrame.aim ? `|aim:${iffFrame.aim}` : '');
      if (iffTag !== (canvas.dataset.iff ?? '')) canvas.dataset.iff = iffTag;
      vision.end(visionSpec, visionState, now / 1000, iffFrame, wallFrame);
      const visionMotion = `${visionState.mount.toFixed(2)}:${visionState.fading.toFixed(2)}`;
      if (visionMotion !== canvas.dataset.visionMotion) canvas.dataset.visionMotion = visionMotion;
      const visionTag = visionState.on && visionSpec ? `${visionSpec.kind}:${visionSpec.generation}:${activePalette(visionState, visionSpec) || (iffOnly(visionSpec, visionState) ? 'iff-only' : 'tube')}:${vision.swapped}` : '';
      if (visionTag !== (canvas.dataset.vision ?? '')) canvas.dataset.vision = visionTag;
    }));
    if (drawWorld && pendingCapture) pendingCapture();
    if (aerialFog) { aerialFog.near = fogNear; aerialFog.far = fogFar; }
    if (roundsAfterDraw) advanceRounds(realDt, true);
    viewFeed.send(() => {
      camera.updateMatrixWorld(); renderer.getSize(hudSize); const flown = vehicles.active;
      return { dt: realDt, width: hudSize.x, height: hudSize.y, yaw, spread: hud.crosshairSpread, aim: aimProgress, grenades: hud.grenadeWarnings,
        sign: (at, above) => objectiveHint({ ...at, id: '', name: '' }, camera, position, above),
        vehicleAim: { x: hud.vehicleAimX, y: hud.vehicleAimY, visible: hud.vehicleAimVisible }, flight: { heading: flown ? vehicles.states[flown].yaw : 0, pitch: vehicles.models.helicopter.rotation.x } };
    });
    if (now - lastReport > 100) { publish(); lastReport = now; }
    endProfiledFrame(renderer);
    frame = requestAnimationFrame(renderFrame);
  };
  // An attached desk camera can spend the remainder of a completed game frame.
  // Ordinary play continues to schedule animate directly.
  let afterGameFrame: ((time: number, budget: number) => void) | undefined;
  let renderFrame: FrameRequestCallback = animate;
  const drawObservedFrame = (now: number) => {
    animate(now);
    if (!disposed && lastTime === now) afterGameFrame?.(now, 1000 / (getGraphicsSettings().frameCap || 60));
  };
  function setAfterGameFrame(listener?: typeof afterGameFrame) {
    afterGameFrame = listener;
    renderFrame = listener ? drawObservedFrame : animate;
  }
  if (engaged) frame = requestAnimationFrame(renderFrame);
  yield 'engine 17';

  /**
   * Compiles every shader the exercise can draw while it is still loading.
   * Three otherwise compiles one on the frame that first shows it, and that
   * frame stalls: the first aim, the first shot, a set piece's first model.
   * The canvas and the offscreen passes (occlusion, scope, reflections) each
   * need their own variant, as tone mapping and colour space differ.
   */
  /** Compiling is most of the shader stage; first draws and offscreen passes are the rest. */
  const COMPILE_SHARE = .8;
  async function warmShaders() {
    weapons.forEach(weapon => { const sight = getWeaponSight(weapon); if (sight) scopeRenderer.prepare(sight); });
    if (options.arena) combatVisuals.prewarm();
    // The overview skips the body update; build worn gear and magazine variants
    // now so their first allocation/compile does not happen during descent.
    playerBody.update(0, equipment, loadout, { x: position.x, y: vertical, z: position.z, yaw, visible: false, activeFamily: hud.weapon });
    lightView(0);
    // The real figures only arrive after this.
    const ahead = camera.getWorldPosition(new THREE.Vector3()).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
    const removeFigures = options.arena ? standInFigures(world.scene, ahead) : null;
    // What the fallen leave is not in the district until somebody falls.
    const removeDrops = markers?.standInDrops(ahead);
    patchMaterials();
    // The stand-ins arrived after this frame's caster scan.
    sunShadows.scan();
    const targetVisibility = targets.map(t => t.root.visible); targets.forEach(t => t.root.visible = true);
    const shadows = sunShadows.enabled ? shadowCompileSet(world.scene) : null;
    // Of the kind the world is drawn into in play, or its pipelines would be made again there.
    const previous = renderer.getRenderTarget(), offscreen = occlusion.supported ? occlusion.sampleTarget() : new THREE.WebGLRenderTarget(1, 1), compiling: Promise<unknown>[] = [];
    for (const target of [null, offscreen]) {
      renderer.setRenderTarget(target);
      compiling.push(compileSettled(renderer, world.scene, camera), compileSettled(renderer, viewScene, viewCamera));
      if (target && shadows) compiling.push(compileSettled(renderer, shadows.set, camera, undefined, asShadowScene(world.scene)));
    }
    renderer.setRenderTarget(previous);
    compiling.push(vision.warm(), frameBlur.warm(), effects.streaks.warm(renderer, camera));
    // Every program exists by now and links in the background, so the loading screen can count
    // them. Asking is only free where the driver compiles in parallel; elsewhere it would block.
    const programs = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
    const counting = options.loadScreen && programs.length && renderer.extensions.get('KHR_parallel_shader_compile') !== null
      ? window.setInterval(() => options.loadScreen!.report('shaders', COMPILE_SHARE * programs.filter(program => program.isReady()).length / programs.length), 100) : undefined;
    try {
      await Promise.all(compiling).finally(() => clearInterval(counting));
      options.loadScreen?.report('shaders', COMPILE_SHARE);
      if (!disposed) {
        for (const program of programs) if (!readPrograms.has(program)) { readPrograms.add(program); readProgram(program); }
        // Hidden viewmodels and empty effect pools compile but never draw in the
        // aerial overview. Pay their first-use checks/uploads here, not on reveal.
        // Grass has no instances until the view comes down to it, a quarter of a second into the descent.
        const grass = world.scene.userData.groundCover?.grass as { mesh: THREE.Object3D; farMesh: THREE.Object3D; sward?: THREE.Object3D } | undefined;
        // The stand-in drops sit nearer than the overview's near plane, and the combat pools are empty until the first blast.
        const dormant = [rig, playerBody.root, effects.root, grass?.mesh, grass?.farMesh, grass?.sward, markers?.root, world.scene.getObjectByName('combat-events'), world.scene.getObjectByName('water-ripple-crests')].filter((root): root is THREE.Object3D => !!root);
        withWarmRenderObjects(dormant, () => withShadowCastersUnculled(world.scene, () => {
          // The first render draws the sun's depth pass with every caster in it.
          if (sunShadows.enabled) renderer.shadowMap.needsUpdate = true;
          for (const target of [offscreen, null]) drawFirst(renderer, target ? 'world' : 'canvas', () => {
            renderer.setRenderTarget(target); renderer.clear();
            renderer.render(world.scene, camera);
            renderer.clearDepth(); renderer.render(viewScene, viewCamera);
          });
        }));
        // Stand-in materials are disposed below; retain their programs before
        // removing the last owner, for the real arena figures that arrive later.
        keepShadersLinked();
      }
    } finally {
      if (!disposed) renderer.setRenderTarget(previous);
      targets.forEach((t, i) => t.root.visible = targetVisibility[i]); offscreen.dispose();
      removeFigures?.(); removeDrops?.(); shadows?.dispose();
    }
    if (disposed) return;
    options.loadScreen?.report('shaders', (1 + COMPILE_SHARE) / 2);
    // A compiled shader still needs a pipeline per target format, built on first draw there.
    drawFirst(renderer, 'scope', () => scopeRenderer.warm(world.scene, camera)); opticReflections.warm(world.scene, camera);
    // Occlusion builds its passes and links them on first use, which would otherwise be the first frame of the descent.
    // The hands are hidden from the overview, and both draw them with a material of their own.
    withWarmRenderObjects([rig], () => { occlusion.warm(atmosphere.light.occlusion, sunBlocker); viewOcclusion.prepare(atmosphere.light.occlusion); });
    frameBlur.use(); effects.streaks.use(renderer, camera); lens.warm();
    occlusion.render(atmosphere.light.occlusion); viewOcclusion.prepare(atmosphere.light.occlusion);
    keepShadersLinked();
    // Redraw with restored visibility in the same task; warm-up is never presented.
    renderer.clearDepth(); renderer.render(viewScene, viewCamera);
    world.scene.updateMatrixWorld(true);
    roundIndex.refresh();
    // The simulation's first step would build this one, on the frame the descent lands.
    arenaRuntime?.warmCover();
    roofOverhead();
    prepareAudio();
    // The acoustic cover index is otherwise built synchronously by the first shot.
    gunshotSpaces.at('own', { x: position.x, y: vertical + eyeHeight(), z: position.z }, true);
  }
  /**
   * Each patch rebuilds a material's program, and each order of them is a program
   * of its own. A figure takes both at once, in this order, before it is first
   * drawn, rather than whenever each patch's periodic rescan comes round.
   */
  function patchMaterials() { atmosphere.scanMaterials(); nightLights.scanMaterials(); }
  /**
   * Three deletes a program when its last material goes, and changing a weapon's
   * dress disposes of every one of its materials. Its next dress wants the same
   * programs back, on the frame a respawn lands. The context owns them either way.
   */
  const heldPrograms = new WeakSet<object>(), heldForThisGame: { usedTimes: number; destroy(): void }[] = [];
  function keepShadersLinked() {
    for (const program of renderer.info.programs ?? []) if (!heldPrograms.has(program)) {
      heldPrograms.add(program); program.usedTimes++;
      // Three names a ShaderMaterial's program by numbers it gives the two shader texts, and gives new numbers once
      // the last material with a text is disposed. The next game can never ask for such a program again, so it is
      // kept for this game only. A built-in material's program is named by what it is, and the next game finds it.
      if (/^\d+,\d+,/.test(program.cacheKey)) heldForThisGame.push(program as unknown as { usedTimes: number; destroy(): void });
    }
  }
  /** Before this game's materials are disposed, so three deletes each program with its last material. */
  function releaseShadersOfThisGame() {
    const programs = (renderer.info.programs ?? []) as unknown[];
    for (const program of heldForThisGame.splice(0)) if (--program.usedTimes <= 0) {
      // Its materials have gone already, and three only deletes a program as a material lets go of it.
      const at = programs.indexOf(program); if (at >= 0) { programs[at] = programs[programs.length - 1]; programs.pop(); program.destroy(); }
    }
  }
  type WarmPlace = readonly [scene: THREE.Scene, view: THREE.Camera, target: THREE.WebGLRenderTarget | null, kind: 'world' | 'canvas' | 'scope'];
  /** Draws in this district's light, which must be its own while its programs are made, and the played one's again for its own frame. */
  function litApart() {
    const exposure = renderer.toneMappingExposure, shadows = renderer.shadowMap.enabled;
    return (draw: () => void) => { lightView(0); try { draw(); } finally { renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.toneMappingExposure = exposure; renderer.shadowMap.enabled = shadows; } };
  }
  /** What `renderer.compile` is given for one thing of a scene, without what hangs from it. */
  const alone = (object: THREE.Object3D) => { const shown = new THREE.Object3D(); shown.traverse = visit => visit(object); return shown; };
  function* compileAhead(places: readonly WarmPlace[], lit: (draw: () => void) => void, asked: Set<THREE.Material>): Steps {
    // Sent to the driver a program or two at a time: a frame of play waits behind all that were sent before it.
    for (const [scene, view, target] of places) {
      const lights: THREE.Object3D[] = []; scene.traverseVisible(object => { if ((object as THREE.Light).isLight) lights.push(object); });
      const lamps: THREE.Scene = Object.create(scene, { traverseVisible: { value: (visit: (object: THREE.Object3D) => void) => lights.forEach(visit) } });
      for (const object of newlyDressed(scene)) {
        const made = renderer.info.programs?.length;
        lit(() => { renderer.setRenderTarget(target); renderer.compile(alone(object), view, lamps).forEach(m => asked.add(m)); });
        yield `compile ${object.name || object.type}`;
        if (renderer.info.programs?.length !== made) yield* settled();
      }
    }
    // Linked in the background where the driver can; drawing with a program before then would wait for it.
    const programs = (renderer.info.programs ?? []) as unknown as { isReady(): boolean }[];
    if (renderer.extensions.get('KHR_parallel_shader_compile') !== null) {
      const until = performance.now() + 60_000;
      while (performance.now() < until && !programs.every(program => program.isReady())) yield 'frame';
    }
    // Asked about here, and not on their first draw. The first answer waits for every frame already sent to the driver,
    // and those straight after it for nothing: so many at a time, and not one a frame.
    const unread = [...programs].filter(program => !readPrograms.has(program));
    while (unread.length) {
      yield* settled();
      for (let until = Infinity; unread.length && performance.now() < until;) {
        const program = unread.pop()!; readPrograms.add(program); readProgram(program);
        if (until === Infinity) until = performance.now() + 6;
      }
      yield 'read';
    }
  }
  /** With `again`, everything here has been drawn on another kind of target: only what needs a program not yet drawn on this one is. */
  function* drawAhead(places: readonly WarmPlace[], lit: (draw: () => void) => void, again = false): Steps {
    const programsOf = (batch: readonly THREE.Object3D[]) => batch.flatMap(object => [(object as THREE.Mesh).material].flat()).map(material => (renderer.properties.get(material) as { currentProgram?: object }).currentProgram);
    for (const [scene, view, target, kind] of places) for (const batch of warmBatches(scene)) {
      if (again && programsOf(batch).every(program => !program || drawnPrograms[kind].has(program))) continue;
      const fresh = drawFirst(renderer, kind, () => withWarmRenderObjects(batch, () => withOnlyDrawn(scene, view, batch, () => withShadowCastersUnculled(world.scene, () => lit(() => {
        if (!again && scene === world.scene && sunShadows.enabled) renderer.shadowMap.needsUpdate = true;
        renderer.setRenderTarget(target); renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.render(scene, view);
      })))));
      yield `draw ${batch.length} ${batch[0].name || batch[0].parent?.name || batch[0].type}`;
      // The driver makes a new program's pipeline on its own time. Asking it anything before that is done is waiting for it.
      if (fresh) yield* settled();
    }
  }
  function* settled(): Steps {
    const gl = renderer.getContext() as WebGL2RenderingContext, done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    if (done) try { for (let frames = 0; frames < 30 && gl.getSyncParameter(done, gl.SYNC_STATUS) === gl.UNSIGNALED; frames++) yield 'settle'; } finally { gl.deleteSync(done); }
  }
  /** Equipment that changed while this engine waits, put on before the player comes for it. */
  function* changeKit(profile: ArmoryProfile): Steps {
    if (kitOf(profile) === kitOf(fieldProfile)) return;
    // Remembered only when it is all on: an arrival before then finds the old kit written down, and puts on the new.
    yield* dress(resolveLoadout(profile, { deferRentalExpiry: true }));
    fieldProfile = copyProfile(profile);
  }
  /** What `equipment` was when the hands were last dressed in it, for training. */
  let dressedAs = wornOf(equipment);
  /** `changeKit` in training. */
  function* changeLoadout(next: ResolvedLoadout): Steps {
    const worn = wornOf(next); if (worn === dressedAs) return;
    dressedAs = ''; yield* dress(next); dressedAs = worn;
  }
  function* dress(next: ResolvedLoadout): Steps {
    equipment = next; specs = equipment.weapons;
    wearEquipment(); yield 'dress'; patchMaterials(); yield 'patch';
    const lit = litApart(), hands = [[viewScene, viewCamera, null, 'canvas']] as const;
    yield* compileAhead(hands, lit, new Set()); keepShadersLinked(); yield* drawAhead(hands, lit); keepShadersLinked();
  }
  /** `warmShaders` for an engine still waiting: the same programs, uploads and pipelines, a few objects at a time. */
  function* warmAhead(): Steps {
    accelerateInstancedRaycasts(world.scene); yield 'raycasts'; yield* measureSceneSteps(world.scene);
    weapons.forEach(weapon => { const sight = getWeaponSight(weapon); if (sight) scopeRenderer.prepare(sight); }); yield 'sights';
    combatVisuals.prewarm(); yield 'blasts';
    playerBody.update(0, equipment, loadout, { x: position.x, y: vertical, z: position.z, yaw, visible: false, activeFamily: hud.weapon }); yield 'body';
    const lit = litApart();
    camera.position.set(position.x, (world.bounds.groundHeight?.(position.x, position.z) ?? 0) + 1.75, position.z); camera.rotation.set(0, yaw, 0); camera.updateMatrixWorld(true);
    // As a frame of play does it: the sky's light is part of every program lit by it. Told where the ground is, it lays
    // the grass out there a little at a time and not all at once.
    const grass = world.scene.userData.groundCover?.grass as { laying: boolean } | undefined;
    for (let pass = 0; pass === 0 || grass?.laying && pass < 400; pass++) { lit(() => atmosphere.update(1 / 60, camera, Date.now(), position)); yield 'sky'; }
    lit(() => {}); yield 'light';
    const ahead = camera.getWorldPosition(new THREE.Vector3()).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
    const removeFigures = options.arena ? yield* standInFigureSteps(world.scene, ahead) : undefined;
    const removeDrops = markers ? yield* markers.standInDropSteps(ahead) : undefined;
    patchMaterials(); yield 'patch';
    sunShadows.scan(); yield 'casters';
    world.scene.updateMatrixWorld(true); yield 'matrices';
    const offscreen = occlusion.supported ? occlusion.sampleTarget() : new THREE.WebGLRenderTarget(1, 1), asked = new Set<THREE.Material>();
    // The world goes into the occlusion's own picture where there is one, the gun and hands on the canvas over it. A
    // pipeline belongs to a kind of target, so one made for another kind would be made again on the first real frame.
    const places = [[world.scene, camera, offscreen, 'world'], [viewScene, viewCamera, null, 'canvas']] as const;
    if (atmosphere.light.occlusion) { lit(() => viewOcclusion.compile()); yield 'shading'; }
    const shadows = sunShadows.enabled ? shadowCompileSet(world.scene) : null; yield 'shadow kinds';
    try {
      if (shadows) for (const caster of shadows.casters) { const made = renderer.info.programs?.length; lit(() => { renderer.setRenderTarget(offscreen); renderer.compile(alone(caster), camera, asShadowScene(world.scene)); }); yield 'compile shadow'; if (renderer.info.programs?.length !== made) yield* settled(); }
      yield* compileAhead(places, lit, asked); yield* rest();
    } finally { offscreen.dispose(); removeFigures?.(); removeDrops?.(); shadows?.dispose(); }
    function* rest(): Steps {
      keepShadersLinked();
      yield* drawAhead(places, lit);
      // The scope's picture is of another kind, for which the driver makes every pipeline again. All at once that held
      // the screen for a second and a half.
      yield* drawAhead([[world.scene, camera, scopeRenderer.target, 'scope']], lit, true);
      lit(() => opticReflections.warm(world.scene, camera)); yield 'optics';
      lit(() => { occlusion.render(atmosphere.light.occlusion); viewOcclusion.prepare(atmosphere.light.occlusion); }); yield 'occlusion';
      yield* settled();
      // The district being played in has drawn with these. Holding them keeps them when it is put away.
      lit(() => { occlusion.compile(); frameBlur.compile(); effects.streaks.compile(renderer, camera); lens.compile(); }); yield 'lens';
      keepShadersLinked(); roundIndex.refresh(); yield 'rounds';
      prepareAudio(); yield 'sound';
      gunshotSpaces.at('own', { x: position.x, y: vertical + eyeHeight(), z: position.z }, true);
    }
  }
  /** Set once everything but the player is here. */
  let waiting = false, giveArrival: (arrival: FpsArrival) => void = () => {};
  const arrival = new Promise<FpsArrival>(resolve => { giveArrival = resolve; });
  /** The player is here: take what they carry, then the screen, the controls and the sound. */
  function takeArrival(arrival: FpsArrival) {
    const { spawn: at, checkpoint: carried } = arrival, gone = carried.vehicleDepartures?.[region];
    let sameKit: boolean;
    checkpoint = carried;
    if ('profile' in arrival) {
      if (!expedition || !options.arena) return;
      checkpointPending = expedition.checkpoint = carried; expedition.spawn = at;
      sameKit = kitOf(arrival.profile) === kitOf(fieldProfile);
      fieldProfile = copyProfile(arrival.profile); startingProfile = copyProfile(arrival.startingProfile); startingProfile.rentals = { ...fieldProfile.rentals };
      respawnProfile = expireRentals(startingProfile); equipment = resolveLoadout(fieldProfile, { deferRentalExpiry: true });
      options.arena.profile = fieldProfile; options.arena.initialVitals = carried;
      const { environment } = options.arena;
      if (environment) { environment.playerSpawn = at; environment.departedCrew = gone?.crew; environment.departedVehicles = gone?.kinds; }
    } else {
      if (!rangeTravel) return;
      checkpointPending = rangeTravel.checkpoint = carried; rangeTravel.spawn = at;
      const { environment } = options.arena!;
      if (environment) { environment.playerSpawn = at; environment.departedVehicles = gone?.kinds; }
      equipment = arrival.loadout; sameKit = wornOf(equipment) === dressedAs;
      fieldProfile = copyProfile(options.armoryProfile?.() ?? fieldProfile);
    }
    specs = equipment.weapons;
    departedHulls = gone?.kinds ?? []; vehicles.omit(departedHulls);
    if (!sameKit) wearEquipment();
    if (rangeTravel) {
      loadout = createPooledLoadout(specs, equipment.carriedFamilies, carried); carryCondition(carried);
      weapons.forEach((model, family) => { model.visible = family === hud.weapon; });
      effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id)); effects.setStyles(weaponStyles, hud.weapon);
    }
    vehicleView = carried.vehicleTravel?.view ?? 'third-person'; restoreVehicleLook = !!carried.vehicleTravel?.crew;
    visionState.on = !!carried.vision && !!equipment.vision;
    resumeCrossing = !!carried.continuation; resumePilot = !!carried.pilot;
    crossingKeys.clear(); for (const key of carried.continuation?.keys ?? []) crossingKeys.add(key); crossingStick = carried.continuation?.stick ?? null;
    comms.restore(carried.comms ?? []); hud.encikVoice = carried.encikVoice ?? true;
    hud.credits = fieldProfile.credits; hud.tokens = fieldProfile.tokens;
    maidArrivalSeconds = carried.maidTravelSeconds ?? 0; looted = heldSupplies(carried.fieldSupplies ?? {}); supplies = rangeTravel ? { ...equipment.supplies, ...heldSupplies(carried.rangeSupplies ?? {}) } : withLooted(equipment.supplies);
    readyAt = validUtilityTimers(carried.utilityCooldowns, 0); syncBelt();
    if (carried.pilotStrategy && carried.pilotStrategy !== strategyMode) engine.setPilotStrategy(carried.pilotStrategy);
    inputMode = carried.continuation?.inputMode ?? 'mouse'; lastPointerType = inputMode; horse = carried.horse && { ...carried.horse };
    position = { x: at.x, z: at.z }; yaw = at.yaw; pitch = at.pitch;
    engaged = true; usage = startMeter(); lastTime = performance.now();
    canvas.setAttribute('aria-label', label); listen(); resize(); frame = requestAnimationFrame(renderFrame);
  }
  const assetIds = expedition ? ['sar21-inspired', 'ultimax-inspired'] : ['sar21-inspired', 'ultimax-inspired', 'range-target', 'supply-crate', 'sandbag-wall', 'traffic-cone'];
  performance.mark('blockplay-load:built');
  // The world above was built in one blocking task, so this is the first the loading screen hears of it.
  options.loadScreen?.report('models', 0);
  let modelsLoaded = 0;
  const handsLoading = loadHandModel();
  // Soldiers as they will be met: models that landed after this district was warmed would be new shaders in the next one,
  // and those are made while the player walks about. The next district asks for the same files, so nothing more is fetched.
  const soldiersLoading = standby || options.buildsAhead ? preloadFigureModels(options.arena ? Object.keys(FIGURE_MODELS) : [PLAYER_FACTION]) : null;
  void Promise.all(assetIds.map(async id => {
    // Only a range has dummies.
    const model = id === 'range-target' ? onRange ? createRangeDummyModel() : new THREE.Group()
      : openLoadedPort((await loader.loadAsync(`${import.meta.env.BASE_URL}models/field-kit/${id}.glb`)).scene, id);
    if (disposed) disposeAssets([model]); else templates.push(model);
    if (!disposed) options.loadScreen?.report('models', ++modelsLoaded / assetIds.length);
    return model;
  })).then(async loaded => {
    // Before any hand is built or its shaders are warmed, so the plain stand-ins are never seen in a match.
    await handsLoading;
    // A slow connection is not kept at the loading screen for them.
    if (soldiersLoading) await (standby ? soldiersLoading : Promise.race([soldiersLoading, new Promise<void>(resolve => { window.setTimeout(resolve, SOLDIERS_WAIT); })]));
    if (disposed) return;
    performance.mark('blockplay-load:models');
    // Before the hands dress these two: the rack copies them undressed.
    if (matchDrops) markers = createExpeditionMarkers(world.scene, null, hud.fieldLoot, []);
    bareGuns[0] = loaded[0].clone(true); bareGuns[1] = loaded[1].clone(true);
    // The two loaded weapons, for when one is left on the ground: the markers build every other platform themselves.
    markers?.lendPlatform(0, loaded[0].clone(true)); markers?.lendPlatform(1, loaded[1].clone(true));
    if (rangeArmory) { const guns = rangeArmory.fillSteps([loaded[0], loaded[1]]); if (standby) await standby.run(guns); else takeAllSteps(guns); if (disposed) return; }
    rangeArmory?.setCarried(carriedVariants(equipment));
    const arm = function* (): Steps {
      weapons.push(loaded[0], loaded[1]);
      for (const spec of FPS_WEAPONS.slice(2)) { const model = buildServiceWeapon(spec.id)!; templates.push(model); weapons.push(model); yield; }
      for (const [i, w] of weapons.entries()) { undress.push(dressCarriedWeapon(w, specs[i])); handling.push(createWeaponHandling(w, i)); rig.add(w); w.visible = i === hud.weapon; yield; }
    };
    if (standby) await standby.run(arm()); else takeAllSteps(arm());
    if (disposed) return;
    playerBody.setWeaponModels(weapons);
    effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id));
    effects.setStyles(weaponStyles, hud.weapon);
    const furnish = function* (): Steps {
    const stood: { x: number; y: number; z: number; yaw: number }[] = [];
    if (onRange) for (const [i, p] of targetPositions.entries()) {
      // The lane stands on its levelled lawn; a field target stands on whatever is under it.
      const ground = world.bounds.groundHeight?.(p.x, p.z) ?? 0;
      const floor = i < laneTargets.length ? 0 : footMovement.supportHeight(p.x, p.z, ground + .1, .5, 2) ?? ground;
      const root = new THREE.Group(); root.position.set(p.x, floor + 0.13, p.z);
      // Heated, as a thermal-sight range's targets are.
      root.userData.heat = 'target';
      const facing = options.tutorial ? tutorialCheckpoint(7) : district.spawn;
      root.rotation.y = Math.atan2(facing.x - p.x, facing.z - p.z);
      stood.push({ x: p.x, y: floor, z: p.z, yaw: root.rotation.y });
      // Not cover: the host has the dummies themselves.
      root.userData.coverApart = true;
      const dummy = cloneRangeDummy(loaded[2], i), model = dummy.model;
      // Hinge at the back of the base so the feet stay above ground.
      const hinge = new THREE.Group();
      hinge.position.z = -RANGE_DUMMY_BASE_DEPTH / 2;
      model.position.z -= hinge.position.z;
      hinge.add(model); root.add(hinge);
      const tier = rangeDummyTier(i, options.tutorial), maxHealth = tier.health, meter = createRangeDamageMeter();
      const label = createRangeDamageLabel(i + 1, tier); label.sprite.position.y = 2; root.add(label.sprite);
      const bar = createRangeDummyBar(healthMaterial, tier.armor > 0); bar.mesh.position.set(0, 1.92, .04); root.add(bar.mesh);
      const collider = { minX: p.x - .42, maxX: p.x + .42, minZ: p.z - .42, maxZ: p.z + .42, ...(floor ? { minY: floor } : {}), maxY: floor + 2.08 };
      world.scene.add(root); targets.push({ tier, armor: tier.armor, meter, label, root, hinge, dummy: model, hitZone: dummy.chest, headZone: dummy.head, alive: true, activation: 0, floor, health: maxHealth, maxHealth, bar, collider });
      yield 'range target';
    }
    updateRangeTargets();
    if (onRange) {
      rangeSetup = { drill: drillMode, seed: Math.floor(Math.random() * 0x100000000), targets: stood, lane: laneTargets.length, fires: !!options.combat, bare: options.tutorial };
      options.arena!.environment!.range = rangeSetup;
    }
    if (practiceRange) {
      const floorAt = (x: number, z: number) => footMovement.supportHeight(x, z, (world.bounds.groundHeight?.(x, z) ?? 0) + 1.5, .1, .1) ?? world.bounds.groundHeight?.(x, z) ?? 0;
      // At the firing point, wherever the trainee comes in: on a border's own path they would stand in the way.
      rangeFigures = yield* rangeFigureSteps(world.scene, { spawn: district.spawn, targets: laneTargets, ground: floorAt,
        canStand: (x, z) => footMovement.canOccupy(x, floorAt(x, z), z, .35, 1.8) && !world.obstacles.some(o => x > o.minX - .35 && x < o.maxX + .35 && z > o.minZ - .35 && z < o.maxZ + .35) });
      world.obstacles.push(...rangeFigures.obstacles);
    }
    if (!expedition) for (const [asset, x, z, width, depth] of district.props) {
      const floor = world.bounds.groundHeight?.(x,z) ?? 0;
      const prop = loaded[asset].clone(true); prop.position.set(x, floor + .14, z); decorations.add(prop);
      const top = new THREE.Box3().setFromObject(prop).max.y;
      const box: Obstacle = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2,
        minY: floor, maxY: top, supportsTop: asset === 3 || asset === 4 };
      world.obstacles.push(box);
      // In a match the box is the cover, as it is for a simulation on another thread, which has no model (prop-cover.ts).
      if (options.arena) { prop.userData.coverApart = true; propBoxes.push(box); }
      yield 'range prop';
    }
    if (propBoxes.length) addPropCover(world.scene, propBoxes);
    yield 'range';
    // Range props are appended after asynchronous model loading; refresh the static broadphase.
    footMovement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    playerMovement = createSwimmingMovement({ bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene) });
    };
    if (standby) await standby.run(furnish()); else takeAllSteps(furnish());
    if (disposed) return;
    performance.mark('blockplay-load:props');
    const bakedNavigation = await navigationBake;
    performance.mark('blockplay-load:navigation');
    if (disposed) return;
    if (standby) {
      await standby.run(warmAhead());
      if (disposed) return;
      waiting = true; standby.onReady?.();
      takeArrival(await arrival);
    }
    if (options.arena) {
      if (options.arena.environment) options.arena.environment.bakedNavigation = bakedNavigation;
      // A match rolls its own dice: from one fixed start every match of an arena opened the same way, the same bots down the same lane.
      if (boundedMatch && options.arena.environment) options.arena.environment.seed ??= Math.floor(Math.random() * 0x100000000);
      const arenaVehicles = boundedMatch ? undefined : { spawns: fleetSpawns, flightObstacles: vehicles.flightObstacles(), openWorld: !!expedition };
      // Settings › Advanced › Background simulation hosts the simulation in a worker (sim-remote.ts) for a solo game
      // (an Open World district, or a match in an arena) and for the host of a LAN or public match. One that cannot start leaves this game, and the rest
      // of this visit, on the main thread.
      let remote: import('./sim-client').SimClient | undefined;
      if (simStarting) {
        const arena = options.arena;
        remote = await simStarting.start({ props: propBoxes, fixedDifficulty: arena.session.role === 'solo' ? arena.difficulty : 'normal', self: arena.session.id, vehicleTravel: checkpoint?.vehicleTravel?.crew, environment: arena.environment, vehicles: arenaVehicles, botCount: arena.botCount, composition: arena.composition })
          .catch(error => { console.warn('Simulation worker unavailable; simulating on the main thread.', error); markSimWorkerFailed(String((error as Error)?.message ?? error)); return undefined; });
        if (disposed) { remote?.dispose?.(); return; }
        remote?.onLost?.(reason => { console.warn('Simulation worker lost; reloading the district on the main thread.', reason); markSimWorkerFailed(reason); simulationLost = true; });
      }
      hostedSimulation = !!remote;
      canvas.dataset.simulationThread = remote ? 'worker' : 'main';
      // A guest simulates nothing: the overlay says so by saying nothing.
      reportSimulationThread(remote ? remote.stats : options.arena.session.role === 'guest' ? undefined : 'main');
      // Development probe: the drawn scene's answer to cover rays, to compare with the worker's (`blockplaySimCover`).
      if (import.meta.env.DEV) (globalThis as { blockplayMainCover?: unknown }).blockplayMainCover = (rays: Parameters<typeof facilityCover.probe>[0]) => ({ elapsed: hud.elapsed, ...facilityCover.probe(rays) });
      arenaRuntime = createArenaRuntime({ scene: world.scene, obstacles: world.obstacles, ...options.arena, remote, figuresPerFrame: standby ? 2 : undefined, reducedEffects: () => getEnvironmentSettings().reducedEffects || !!motionPreference?.matches, onFiguresAdded: patchMaterials, figureDetail, onShot: drawOthersShot, guns: { find: figureGuns.find, work: figureGuns.work, get size() { return figureGuns.size; }, far: at => camera.position.distanceToSquared(at) > figureGunNear }, vehicles: arenaVehicles, stock: stores?.models });
      if (standby) await standby.run(arenaRuntime.armSteps()); else takeAllSteps(arenaRuntime.armSteps());
      if (disposed) return;
      if (expedition) arenaRuntime.setFieldSupplies(supplies);
      if (onRange) { arenaRuntime.wearRange(equipment, supplies); if (checkpoint) arenaRuntime.setVitals(checkpoint); }
      canvas.dataset.navigationGraph = JSON.stringify(arenaRuntime.navigationGraphStatus());
      if (checkpoint?.vehicleTravel?.crew && !arenaRuntime.restoreVehicleTravel(checkpoint.vehicleTravel.crew)) throw new Error('Vehicle crew could not enter the destination district');
      if (expedition) arenaRuntime.setAutoRespawn(expedition.autoRespawn === true);
      hud.combatEventsAvailable = options.arena.session.role === 'solo' && !onRange;
      hud.levolutionEvents = options.arena.session.role === 'solo' ? stageEvents.map(e => ({ id: e.binding.id, name: e.binding.name })) : [];
      if (debugAvailable) {
        arenaRuntime.setCombatEvents(debug.combatEvents);
        arenaRuntime.setHealthMultiplier(debug.healthMultiplier, debug.regeneration);
        if (checkpoint && (expedition || rangeTravel)) arenaRuntime.setVitals({ health: checkpoint.health, secondWind: checkpoint.secondWind });
      }
    }
    // Bullets, bots' sight lines and event landings all cast through the district's instanced scenery.
    performance.mark('blockplay-load:simulation');
    if (!standby) canvas.dataset.raycastTrees = String(accelerateInstancedRaycasts(world.scene));
    if (!standby) {
    // Painted first, so the bar is already on the compositor when compiling blocks the page.
    options.loadScreen?.report('shaders');
    await yieldToPaint();
    if (disposed) return;
    await warmShaders();
    performance.mark('blockplay-load:shaders');
    if (disposed) return;
    // A real frame before calling it ready: it uploads the world, and the GPU may need a second
    // or more to get through it, which belongs behind the bar and not on a frozen game.
    drawWorld = true;
    await yieldToPaint();
    await gpuCaughtUp(renderer.getContext() as WebGL2RenderingContext);
    } else { drawWorld = true; arenaRuntime?.warmCover(); }
    if (disposed) return;
    performance.mark('blockplay-load:ready');
    hud.phase = 'ready'; if (options.notice) hud.message = options.notice; updateCameras(0, false, false); publish();
    if (resumeCrossing) {
      resumeCrossing = false;
      hud.muted = checkpoint?.continuation?.muted ?? hud.muted;
      if (!document.hidden && (inputMode !== 'mouse' || document.pointerLockElement === canvas)) {
        // Apply the authoritative initial position/ammunition before restoring held movement.
        updateArena(0); enterPlay();
        if (['playing'].includes(hud.phase)) {
          for (const key of crossingKeys) keys.add(key);
          moveStick = crossingStick;
        }
      }
      crossingKeys.clear(); crossingStick = null;
    }
    if (resumePilot) startPilot();
  }).catch(() => {
    if (!disposed) {
      resumeCrossing = false; crossingKeys.clear();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      hud.phase = 'error'; hud.message = 'The range assets could not load. Retry to load the local models.'; publish();
    }
  });

  function contextLost() {
    hud.phase = 'error';
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    engine.dispose();
    onHud({ ...initialFpsHud, inputMode, phase: 'error', message: 'The browser lost the 3D graphics context. Retry to reload the scene.' });
  }
  canvas.addEventListener('webglcontextlost', contextLost);
  let visitKept = false;
  /** What the district is left with, for the next visit: kept once, as its player goes. */
  function rememberVisit() {
    const infrastructure = visitKept ? undefined : arenaRuntime?.getWorldState();
    if (expedition && infrastructure) { visitKept = true; expedition.infrastructure?.set(expedition.zone, infrastructure); }
  }
  const engine = {
    /** Built and warm, waiting for its player. */
    get waiting() { return waiting && !engaged; },
    /** For an engine still waiting: the steps that put on equipment changed since it was built. */
    changeKit, changeLoadout,
    /** Whether a vehicle arriving as `state` would stand or fly clear here. */
    arrivalClear: (state: VehicleState) => vehicleArrivalClear(state, world.obstacles, vehicles.flightObstacles(), world.bounds),
    arrive: (arrival: FpsArrival) => giveArrival(arrival),
    /** Lets go of the screen and the controls at once; `dispose` can then wait for a quieter moment. */
    leave() { rememberVisit(); engaged = false; cancelAnimationFrame(frame); unlisten(); stopCastAudio(); },
    useStreak, confirmStreak, cancelStreak: () => { cancelStreak(); publish(); },
    configureStreaks: (ids: StreakId[]) => arenaRuntime?.configureStreaks(ids) ?? false,
    setTutorialStep(step: number, reposition = false) {
      if (!options.tutorial) return;
      world.scene.userData.setTutorialStep?.(step);
      if (!reposition) return;
      clearInput(); stopReload(); endSupply();
      position = tutorialCheckpoint(step); vertical = velocityY = 0; yaw = 0; pitch = -.03;
      carry.set(0, 0, 0); resetMovementMotion(bodyMotion); resetWeaponRecoil();
      arenaRuntime?.placePlayer({ ...position, y: eyeHeight() });
      // A skipped firing lesson must still leave a reloadable practice magazine.
      if (COURSE_STEPS[step]?.id === 'reload') loadout[hud.weapon].magazine = Math.max(0, loadout[hud.weapon].magazine - 1);
      updateCameras(0, false, false); publish();
    },
    getCastAudio(unlock = false) {
      if (disposed || hud.muted || (!unlock && hud.phase === 'paused')) return null;
      if (unlock) initAudio();
      return audio;
    },
    get castMuted() { return disposed || hud.muted || hud.phase === 'paused'; },
    onCastAudioStop(stop: () => void) {
      castStops.add(stop);
      return () => { castStops.delete(stop); };
    },
    castRegion: region, captureFrame, addCastLine: (name: string, line: string) => { comms.add('cast',name,line); publish(); },
    getLoadout: () => equipment,
    configureMatchBots(count: number, composition: string) {
      return hud.phase === 'ready' && !!arenaRuntime?.configureBots(count, composition);
    },
    async setStartingLoadout(selection: RespawnLoadoutSelection) {
      if (disposed || hud.phase !== 'ready' || expedition) return false;
      const next = applyRespawnLoadout(spendRentalTime(startingProfile, rentalTimeSpent), selection);
      if (!next || (options.arena && !await arenaRuntime?.queueRespawnLoadout(selection, true)) || disposed || hud.phase !== 'ready') return false;
      fieldProfile = next; respawnProfile = next;
      equipment = resolveLoadout(next); specs = equipment.weapons; supplies = withLooted(equipment.supplies);
      hud.weapon = equipment.carriedFamilies[0];
      loadout = createPooledLoadout(specs, equipment.carriedFamilies);
      keepShadersLinked(); undress.splice(0).forEach(dispose => dispose());
      weapons.forEach((model, family) => { undress.push(dressCarriedWeapon(model, specs[family])); model.visible = family === hud.weapon; weaponStyles[family] = effectStyleForWeapon(specs[family]); });
      effects.attachMuzzle(muzzleSocket(weapons[hud.weapon], FPS_WEAPONS[hud.weapon].id)); effects.setStyles(weaponStyles, hud.weapon);
      options.onLoadout?.(equipment); hud.message = ''; publish(); return true;
    },
    async queueRespawnLoadout(selection: RespawnLoadoutSelection) {
      const next = applyRespawnLoadout(spendRentalTime(startingProfile, rentalTimeSpent), selection);
      if (!next || !arenaRuntime || disposed) return false;
      const accepted = await arenaRuntime.queueRespawnLoadout(selection);
      if (!accepted || disposed) return false;
      respawnProfile = next;
      hud.message = 'Weapon loadout queued for your next respawn.'; publish(); return true;
    },
    openProxyMenu, chooseProxyAction, closeProxyMenu,
    setRangeDrill, endDrill, resupplyRange, takeRangeWeapon,
    /** For smokes: where the bay stands and what is on it. */
    rangeArmoryState: () => rangeArmory && { plot: rangeArmory.plot, focused: focusedRack?.id ?? null, carried: [...carriedVariants(equipment)], items: rangeArmory.entries.map(({ id, x, y, z }) => ({ id, x, y, z })) },
    skipDeathScene,
    chooseRespawn: (zone: string) => { const accepted = arenaRuntime?.chooseRespawn(zone) ?? false; publish(); return accepted; },
    setAutoRespawn: (automatic: boolean) => { arenaRuntime?.setAutoRespawn(automatic); publish(); },
    triggerLevolution,
    adjustScopeZoom, merlionAction, chooseDeployment, zoomDeployment, resetDeploymentView, skipDeployment: finishDeployment, deploymentBriefingTime: () => briefing.time, start, startPilot, setPilotStrategy, replanPilot: () => strategicPlanner?.replan(), forgetPilotPlan: () => strategicPlanner?.reset(), takeControl, pause, holdForConsole, reset, reload, inspectWeapon, switchWeapon, useQuickItem, useUtility, jump, setInput, setMoveAxis, lookBy, padLook, setAimHeld, pressKey, interactVehicle, switchVehicleSeat, interactLoot, interactNpc, interactFacility, travelZone, configureDebug, refillHealth, debugSetHealth, debugTeleport, debugEliminate, triggerCombatEvent, triggerAmbient,
    setPilotDestination(destination?: WorldZoneId) { pilotDestination = destination; },
    setAfterGameFrame,
    setPilotObserver(observer:typeof pilotObserver) { pilotObserver=observer; },
    getPilotObservation() { return lastPilotObservation ? structuredClone(lastPilotObservation) : null; },
    toggleVehicleView, toggleAim, toggleMap, toggleObjectiveHints, toggleRail, toggleCant, toggleWeaponMode,
    toggleWeaponLight: () => toggleDevice('light'), toggleWeaponLaser: () => toggleDevice('laser'),
    openCalloutWheel, closeCalloutWheel, setCalloutPage, sendCallout,
    /** Touch: the wheel's button opens it and, open, puts it away. */
    toggleCalloutWheel() { if (wheel) closeCalloutWheel(); else openCalloutWheel(); },
    /** A touchscreen has no Tab to hold: its chip opens the live scoreboard and a tap on the board shuts it. */
    toggleScoreboard(open = !hud.scoreboardHeld) {
      const next = open && !expedition && !!options.arena && hud.phase === 'playing' && hud.arenaConnected;
      if (next === hud.scoreboardHeld) return;
      if (next) { if (wheel) closeCalloutWheel(); if (hud.mapExpanded) toggleMap(); recoveryPicker = null; hud.recoveryPicker = null; grenadePicker = null; hud.grenadePicker = null; }
      hud.scoreboardHeld = next; publish();
    },
    /** Touch uses the same selectors with explicit chooser buttons. */
    toggleGrenadePicker() { if (grenadePicker) closeGrenadePicker(); else openGrenadePicker(); },
    pointUtilityOption(group: UtilityGroup, slot: number) { const picker = group === 'recovery' ? recoveryPicker : grenadePicker; if (picker && picker.options[slot]) { picker.slot = slot; if (group === 'recovery') syncRecoveryPicker(); else publish(); } },
    chooseGrenade, closeGrenadePicker: () => closeGrenadePicker(),
    useSelectedUtility,
    toggleRecoveryPicker() { if (recoveryPicker) closeRecoveryPicker(); else openRecoveryPicker(); },
    chooseRecovery, closeRecoveryPicker: () => closeRecoveryPicker(),
    toggleVision: () => useVision('toggle'), cycleVisionPalette: () => useVision('palette'), pressVision: () => useVision('button'),
    toggleEncikVoice() { hud.encikVoice = !hud.encikVoice; if (!hud.encikVoice) stopVoice(); publish(); },
    toggleSound() { hud.muted = !hud.muted; if (hud.muted) { stopCastAudio(); stopVoice(); impactAudio.clear(); casingAudio.clear(); bulletFlybys.clear(); gunshots.clear(); emptyFireAudio.clear(); reloadAudio.clear(); } if (hud.phase === 'playing') { canvas.focus({ preventScroll: true }); if (!hud.muted) initAudio(); } publish(); },
    dispose() { takeAllSteps(engine.putAway()); },
    /** `dispose`, able to stop between its pieces: another district may be in play meanwhile. */
    *putAway(): Steps {
      if (disposed) return;
      // Another engine may have the renderer by now, and its settings with it.
      const onScreen = engaged; engaged = false;
      usage?.end();
      if (horseModel) { horseModel.root.removeFromParent(); disposeAssets([horseModel.root]); }
      canvas.removeEventListener('webglcontextlost', contextLost);
      stopCastAudio(); castStops.clear();
      options.onRentalTime?.(0);
      rememberVisit();
      facilityVisuals?.dispose(); installedStructures.dispose(); objectiveBeacons?.dispose();
      disposed = true; saveGunRecords(); releaseShadersOfThisGame(); yield 'put away'; pendingCapture?.(); simStarting?.dispose(); rangeFigures?.dispose(); pilot.reset(); strategicPlanner?.reset(); encikAudio.dispose(); cancelAnimationFrame(frame); observer.disconnect(); unsubscribeGraphics(); clearInput();
      if (!options.surface && document.pointerLockElement === canvas) document.exitPointerLock();
      unlisten();
      // First, so every mesh has its own material back before anything else restores or disposes them.
      maidModel?.dispose(); yield 'put away';
      vision.dispose(); lens.dispose(); frameBlur.dispose(); overview.dispose(); yield 'put away';
      wetView.dispose();merlionVisuals.dispose(); yield 'put away';
      void audio?.close().catch(() => {}); void preparedAudio?.close().catch(() => {}); arenaRuntime?.dispose(); figureGuns.dispose(); othersShots.dispose(); yield 'put away'; if (onScreen) reportSimulationThread(undefined); expeditionSession?.close(); markers?.dispose(); vehicles.dispose(); yield 'put away'; undress.forEach(fn => fn()); handling.forEach(model => model.dispose()); disposeAssets(templates); yield 'put away'; nightLights.dispose(); yield 'put away'; atmosphere.dispose(); yield 'put away'; playerBody.dispose(); yield 'put away'; world.dispose(); yield 'put away';
      proxyVisuals.dispose();
      stageView?.dispose();
      targets.forEach(t => t.bar.dispose()); healthMaterial.dispose(); streakVisuals.dispose(); yield 'put away'; combatVisuals.dispose(); yield 'put away'; combatAudio.dispose(); tyreSound.dispose(); railEffects.dispose(); gunshots.dispose(); festiveShots.dispose(); gunshotSpaces.clear(); emptyFireAudio.dispose(); impactAudio.dispose(); casingAudio.dispose(); bulletFlybys.dispose(); earRing.dispose(); slideScrape.dispose(); worldLoops.dispose(); carAlarms.dispose(); reloadAudio.dispose(); sfx.dispose(); ambientSky.dispose(); hitOverlay.dispose();
      disposeCombatOutput(audio);
      targets.forEach(target => target.label?.dispose());
      effects.dispose(); yield 'put away';
      rangeStation?.dispose(); rangeArmory?.dispose(); rangeMotorPools?.dispose(); yield 'put away';
      scopeRenderer.dispose(); opticReflections.dispose(); yield 'put away'; viewOcclusion.dispose(); pickupHands.dispose(); ammoPlacementHands.dispose(); supplyHands.dispose(); mantleHands.dispose(); knifeHands.dispose(); gestureHand.dispose(); carryHands?.dispose(); grenadeHands.dispose(); grenadeVisuals.dispose(); sunShadows.dispose(!onScreen); yield 'put away'; occlusion.dispose(); yield 'put away';
      swimHands.dispose();
      renderer.setRenderTarget(null); renderer.renderLists.dispose();
      if (!options.surface) fpsSurface.dispose();
    },
  };
  return engine;
}
export type FpsEngine = ReturnType<typeof createFpsEngine>;
