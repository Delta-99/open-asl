import type { RuleModule } from '@asl/engine';
import { aslBypassModule } from './bypass';
import { aslVertexAimModule } from './vertexAim';
import { aslFreshIdModule } from './freshId';
import { aslCommissarModule } from './commissar';
import { aslHumanWaveModule } from './humanWave';
import { aslNationalityModule } from './nationality';
import { aslFieldPromotionModule } from './fieldPromotion';
import { aslFireModule } from './fire';
import { aslFortifiedModule } from './fortified';
import { aslFortificationsModule } from './fortifications';
import { aslEntrenchmentsModule } from './entrenchments';
import { aslLaborModule } from './labor';
import { aslLeaderCreationModule } from './leaderCreation';
import { aslLevelsModule } from './levels';
import { aslLocationsModule } from './locations';
import { aslLosModule } from './los';
import { aslRandomSelectionModule } from './randomSelection';
import { aslRubbleModule } from './rubble';
import { aslSnapShotModule } from './snapShot';
import { aslSwRepairModule } from './swRepair';
import { aslTerrainModule } from './terrain';
import { aslTpbfModule } from './tpbf';
import { aslWindModule } from './wind';
import { aslSmokeGrenadesModule } from './smokeGrenades';
import { aslWpModule } from './wp';
import { aslSmokeDriftModule } from './smokeDrift';
import { aslWireModule } from './wire';
import { aslWallAdvantageModule } from './wallAdvantage';
import { aslRoadblocksModule } from './roadblocks';
import { aslHexsideTerrainModule } from './hexsideTerrain';
import { aslUnderbellyModule } from './underbelly';
import { aslClearanceModule } from './clearance';
import { aslVoluntaryRoutModule } from './voluntaryRout';
import { aslMinesModule } from './mines';
import { aslPillboxesModule } from './pillboxes';
import { aslHullDownModule } from './hullDown';
import { toHitCasesModule } from './toHitCases';
import { caseJModule } from './caseJ';
import { deliberateImmobilizationModule } from './deliberateImmobilization';
import { boreSightModule } from './boreSight';
import { toHitTableModule } from './toHitTable';
import { toKillTableModule } from './toKillTable';
import { aslVehicleKillsModule } from './vehicleKills';
import { aslGunTargetsModule } from './gunTargets';
import { aslWreckBlazeModule } from './wreckBlaze';
import { criticalHitsModule } from './criticalHits';
import { multipleHitsModule } from './multipleHits';
import { aslShellholesModule } from './shellholes';
import { aslBombardmentModule } from './bombardment';
import { aslHullDownChoiceModule } from './hullDownChoice';
import { gunRulesModule } from './gunRules';
import { aslLowAmmoModule } from './lowAmmo';
import { aslSpecialAmmoModule } from './specialAmmo';
import { aslCanisterModule } from './canister';
import { gunDuelModule } from './gunDuel';
import { aslManhandleModule } from './manhandle';
import { aslDeployModule } from './deploy';
import { aslMinimumMoveModule } from './minimumMove';
import { aslDoubleTimeModule } from './doubleTime';
import { aslAfphLimitsModule } from './afphLimits';
import { aslDashModule } from './dash';
import { aslPassengersModule } from './passengers';
import { aslTrucksModule } from './trucks';
import { aslPrcModule } from './prc';
import { aslRidersModule } from './riders';
import { aslHalftracksModule } from './halftracks';
import { aslCarriersModule } from './carriers';
import { aslRemovalModule } from './removal';
import { aslTrailersModule } from './trailers';
import { aslInfantryOvrModule } from './infantryOvr';
import { aslOverstackingModule } from './overstacking';
import { aslAdvanceDifficultModule } from './advanceDifficult';
import { aslFirstFireSwModule } from './firstFireSw';
import { aslOpportunityFireModule } from './opportunityFire';
import { aslSpottersModule } from './spotters';
import { aslFollowUpModule } from './followUp';
import { aslSprayingFireModule } from './sprayingFire';
import { aslMgDirectionModule } from './mgDirection';
import { aslMgVehiclesModule } from './mgVehicles';
import { aslSwSelfDestructionModule } from './swSelfDestruction';
import { aslDismantledModule } from './dismantled';
import { aslFieldOfFireModule } from './fieldOfFire';
import { aslFireLanesModule } from './fireLanes';
import { aslCoweringModule } from './cowering';
import { aslFpfModule } from './fpf';
import { aslEncirclementModule } from './encirclement';
import { aslLeaderLossModule } from './leaderLoss';
import { aslDesperationMoraleModule } from './desperationMorale';
import { aslDisruptionModule } from './disruption';
import { aslVolBreakModule } from './volBreak';
import { aslPrisonersModule } from './prisoners';
import { aslSurrenderModule } from './surrender';
import { aslCaptureModule } from './capture';
import { aslGuardsModule } from './guards';
import { aslEscapeModule } from './escape';
import { aslFanaticModule } from './fanatic';
import { aslAmmoShortageModule } from './ammoShortage';
import { setupDeployModule } from '../sk1/setupDeploy';
import { aslStealthModule } from './stealth';
import { aslCloseCombatModule } from './closeCombat';
import { aslWithdrawalModule } from './withdrawal';
import { aslStreetFightingModule } from './streetFighting';
import { aslHeatOfBattleModule } from './heatOfBattle';
import { aslHeroesModule } from './heroes';
import { aslBerserkModule } from './berserk';
import { aslChargeModule } from './charge';
import { aslWoundsModule } from './wounds';
import { aslSniperModule } from './sniper';
import { aslSniperTargetModule } from './sniperTarget';
import { aslSniperResolveModule } from './sniperResolve';
import { aslSniperCheckModule } from './sniperCheck';
import { aslDrNeededModule } from './drNeeded';
import { aslVictoryModule } from './victory';
import { aslEscortModule } from './escort';
import { aslControlArmedModule } from './controlArmed';
import { aslSmcGunsModule } from './smcGuns';
import { aslRclModule } from './rcl';
import { aslLatwModule } from './latw';
import { aslPanzerfaustModule } from './panzerfaust';
import { aslAtmmModule } from './atmm';
import { aslMolotovProjectorModule } from './molotovProjector';

export { BYPASS_CZ, aslBypassModule, bypassable, bypassCorners, bypassTargets, plan as bypassPlan, type BypassCzFn } from './bypass';
export { aslFieldPromotionModule } from './fieldPromotion';
export { aslEntrenchmentsModule, ENTRENCH_EXT, entrenchedVehiclesAt, isEntrenchedVehicle, ENTRENCH_KINDS, beneathIllegal, connectedTrenches, entrenchDirectorIllegal, entrenchDrm, entrenchHexIllegal, entrenchLabor, entrenchIllegal, entrenchUnitIllegal, entrenchedAt, entrenchers, entrenchmentKnownTo, entrenchmentMf, entrenchmentMoveIllegal, entrenchmentName, entrenchmentRoom, isEntrenched, stackEntrenchment, type EntKind, type EntrenchAction, type EntrenchAttempt, type EntrenchmentMoveAction } from './entrenchments';
export { aslLaborModule, isTi, laborLoc, tiIllegal, tiUnits } from './labor';
export { aslFireModule, BLAZE_ESCAPE_DECISION, FIRE_EXT, FIRE_PROC, blazeAt, blazeLocations, blazeSmokeLevels, inBlazeSmoke, burnable, clearanceDrm, clearers, directlyAttached, escapeDestinations, extinguishIllegal, fireAt, fireLocations, fireNumbers, fireState, fireView, flamesAt, forfeitControl, isAblaze, kindleIllegal, kindlers, kindlingDrm, KINDLING_NA_MODULE, KINDLING_NA_REASON, kindlingNa, laborTag, parseLabor, placeBlaze, placeFlame, removeFlames, spreadDrm, spreadTargets, type BlazeRecord, type FireLoc, type FireSource, type FlameRecord, type KindleAction, type KindleAttempt, type KindleMolFn, type TryFlameFn, type TryFlameOpts } from './fire';
export { aslRubbleModule, RUBBLE_EXT, FALLING_RUBBLE_NA_MODULE, fallingRubble, fallingRubbleNa, isBuildingLoc, isRubbled, rubbleAt, rubbleLocation, rubbleState, rubbleView, rubbledHeights, rubbleClearable, tbThrough, trailBreaks, trailBreaksAt, TB_EXT, type RubbleRecord } from './rubble';
export { aslSmokeGrenadesModule, grenadeGoesUp, grenadeLocRefusal, placeGrenade, smokeEntryIllegal, smokeTargets, smokeWindRefusal, type SmokeTarget } from './smokeGrenades';
export { aslWpModule, WP_FLAME_EXT, wpFiresPossible, wpFlameDrm, wpArmy, wpFlameLocs, wpNmc, wpRefusal, type WpNmcOpts } from './wp';
export { aslSmokeDriftModule, driftChains, driftSources, placeDrift, syncDrift, OFFBOARD_SOURCE, type DriftSource, type OffboardSmokeSource } from './smokeDrift';
export { aslWindModule, inBuilding, smokeInsideBuilding, EC_DRM, EC_EXT, EC_NAME, WIND_EXT, WIND_NAME, applyChange, downwind, ecDrm, ecForDr, ecMonthDrm, ecState, gustDir, gustSmoke, hexsideForDr, windAt, windDirectionDrm, windOf, windOffset, type EcState, type WindState, type WindForce as AslWindForce } from './wind';
export { aslFortifiedModule, BREACH_SIDE_DECISION, breachIllegal, breachedToward, breaches, breachesKnownTo, fortifiedPossibleTo, shownUnfortified, fortifiedEntryBarred, fortifiedView, heldBySquad, lofSides, type Breach } from './fortified';
export { FORTIFICATIONS_MODULE, FORT_EXT, concealmentTerrainAt, counterTerrainIllegal, defaultFortPlacement, entrenchmentAt, fortArea, beltHexes, beltsIllegal, fortCounters, fortHiddenAt, fortKindName, fortLocationsKnownTo, fortPlaceIllegal, fortPools, fortSetupIllegal, fortState, fortificationView, fortificationsAt, aslFortificationsModule, fortificationsModule, fortificationsParams, hipIllegal, isPillboxLoc, minefieldAt, pillboxAt, pillboxCaHexsides, pillboxGray, pillboxKnownTo, pillboxLoc, removeFortification, revealFortification, roadblockExtension, roadblockExtensionAt, roadblocks, seenByEnemy, shownCounter, wireAt, type FortKind, type FortPlaceAction, type FortPlacement, type FortRecord, type FortState, type FortificationsParams, type MineBelt, type MineFactors, type PillboxFactors } from './fortifications';
export { aslLeaderCreationModule } from './leaderCreation';
export { aslLevelsModule, insideDepiction, interiorBuildingHex } from './levels';
export { aslLocationsModule } from './locations';
export { aslLosModule } from './los';
export { aslRandomSelectionModule } from './randomSelection';
export { aslSnapShotModule, snapCorners, snapSide, snapWhyNot, SNAP } from './snapShot';
export { aslSwRepairModule } from './swRepair';
export { aslTerrainModule } from './terrain';
export { MANDATORY_TPBF, aslTpbfModule, mandatoryTpbfDecl, mandatoryTpbfDue, mandatoryTpbfIllegal, mandatoryTpbfOf, openMandatoryTpbf, type MandatoryTpbfAction } from './tpbf';
export { OVR_EVADE, OVR_FAILED, OVR_PLACE, aslInfantryOvrModule, ovrIllegal, ovrNtcDrm, ovrTarget, slipAwayHexes, slipAwayIllegal, type OvrNtcEvent, type OvrPlaceAction, type OvrSlipAction, type OvrStayAction } from './infantryOvr';
export { aslWallAdvantageModule, WA_CONTEST, forfeitWa, waUnseenAcross, type WaContestFn, WA_TAG, WA_RPH_DECISION, acrossObstacle, hasWa, hasWaOver, mandatoryWa, waClaimIllegal, waDeniers, waForfeitIllegal, waIneligible, waUnits, wallSidesOf, type WaAction } from './wallAdvantage';
export { aslClearanceModule, CLEARANCE_EXT, CLEARANCE_RULE, clearanceSideFor, defaultTbHexsides, clearanceCandidates, clearanceIllegal, clearanceLaborKey, clearanceSide, clearanceTargets, clearanceTasks, clearanceUnitIllegal, pendingTasksAt, taskDrm, type ClearanceDeclare, type ClearanceKind, type ClearanceTask } from './clearance';
export { aslRoadblocksModule, roadblockBetween, roadblockBlocksEnemyLos, roadblockObstacles, wallTemDelta, entrenchedWallBlock, heRoadblocks, roadblockLineCrosses, roadblockThDrm, vehicleWallTem } from './roadblocks';
export { aslVoluntaryRoutModule } from './voluntaryRout';
export { BOOBY_TRAPS_MODULE, boobyTrapCheck, boobyTrapParams, boobyTrapTriggered, boobyTrapsAt, boobyTrapsModule, type BoobyTrapParams } from './boobyTraps';
export { aslMinesModule, AERIAL_AF, MINES_LAST_EXT, MINES_ROUT_EXT, lastMineAttacks, type MineLast, REMOVAL_EXT, aerialAf, buildingHexside, knownMinefieldThreat, mineAttack, mineExitExempt, mineStepChoices, mineStepIllegal, mineVehicle, minefieldKnownTo, onBoard as mineOnBoard, openAtMines, removeMinesIllegal, revealMines, type MineAttackEvent, type MineBy, type MineVehicleEvent, type MineWay, type RemoveMinesAction, type RoutEndHereAction } from './mines';
export { PARTIAL_EXT, TRAIL_BREAKS_MODULE, trailBreaksSsrModule, type TrailBreaksParams, mineClearable, mineTbThrough, partialTbs, partialTbsAt, type PartialTb } from './mineTb';
export { PB_DC_FROM, arcSpine, aslPillboxesModule, caOfSpine, bunkerMove, bunkerTrenches, contentsKnownTo, dcDm, eliminatePillbox, enemyInside, enemyOutside, firedThroughCa, inPillbox, inPillboxCa, naThroughNca, pillboxAdjacentFor, pillboxCaVertices, pillboxCapacity, pillboxCcUnits, pillboxEntryIllegal, pillboxExitIllegal, pillboxHidden, pillboxKnownToSide, pillboxMf, pillboxOf, pillboxOrdnanceDm, pillboxUnitIllegal, possiblePillbox } from './pillboxes';
export { PILLBOX_TERRAIN } from './pillboxTerrain';
export { toHitCasesModule } from './toHitCases';
export { caseJCredit, caseJModule } from './caseJ';
export { OPEN_GROUND_MF, SHELLHOLE_EVENT, SHELLHOLE_EXT, aslShellholesModule, hasShellhole, isShellholeHex, noShellholeTem, ogStepIllegal, placeShellhole, shellholeIllegal, shellholes } from './shellholes';
export { BOMBARD_ACTION, BOMBARD_AREA_EVENT, BOMBARD_CHECK_EVENT, BOMBARD_DECISION, BOMBARD_DONE_EVENT, BOMBARD_EXT, BOMBARD_FIRE_EVENT, BOMBARD_MODULE, BOMBARD_SPARED_EVENT, aslBombardmentModule, areaCoords, areaHexes, bombardArea, bombardAreas, bombardIllegal, bombardParams, bombardState, bombardTemDrm, resolveBombardment, sparedCoords, type BombardAction, type BombardArea, type BombardCheck, type BombardParams, type BombardState, type Half } from './bombardment';
export { BORE_SIGHTING_NA_MODULE, boreSightingNa, BORE_SIGHT_DECISION, BORE_SIGHT_EXT, BORE_SIGHT_REVEALED_EVENT, BORE_SIGHT_SET_EVENT, BORE_SIGHT_LOST_EVENT, BORE_SIGHT_DONE_EVENT, BORE_SIGHT_CLEARED_EVENT, CASE_M_IFT, CASE_M_TH, boreSightIllegal, boreSightModule, boreSightOf, boreSightRange, boreSightState, boreSightWeapons, caseMRecord, scenarioDefender, type BoreSightAction, type BoreSightClearAction, type BoreSightDoneAction, type BoreSightSetAction, type BoreSightRecord, type BoreSightState } from './boreSight';
export { c3BasicTh, c3ToHit, c4Mods, toHitTableModule } from './toHitTable';
export { caseD, fullTkNumber, toKillTableModule } from './toKillTable';
export { aslVehicleKillsModule, vehicleCrewDef } from './vehicleKills';
export { aslGunTargetsModule, gunsAt, GUN_DIRECT_HIT_EVENT, GUN_TH_MISSED_EVENT, GUN_RANDOM_DESTRUCTION_EVENT, GUN_EMPLACEMENT_LOST_EVENT, type GunDirectHitEvent, type GunThMissedEvent, type GunRandomDestructionEvent, type GunEmplacementLostEvent } from './gunTargets';
export { aslWreckBlazeModule, burningWrecks, inWreckSmoke } from './wreckBlaze';
export { criticalHitsModule, heavyPayloadDrm, originalTwoOutcome } from './criticalHits';
export { MULTIPLE_HIT_DECISION, MULTIPLE_HIT_EVENT, multipleHits, multipleHitsModule, type MultipleHitAction, type MultipleHitEvent, type MultipleHitOption, type MultipleHitQuestion } from './multipleHits';
export { basicTk, deliberateImmobilizationIllegal, deliberateImmobilizationModule, type DeliberateImmobilizationEvent } from './deliberateImmobilization';
export { HD_CHOICE_EXT, aslHullDownModule, bmgHullDownIllegal, bowHullDownIllegal, bowWeapon, hullDownWhy, hdHitLocation, hullDownLabel, hullDownTo, hullDownToFirer, hullDownToLoc, shotHullDown, type HdChoiceState, type HullDown } from './hullDown';
export { aslManhandleModule, helpersDrm, lowAmmoPlaceIllegal, manhandleLabor, pushPlaceIllegal } from './manhandle';
export { SMC_CREW, crewGroupIllegal, pushCrewIllegal, smcCrewCandidates, smcCrewGroups } from './gunCrew';
export { ASL_DEPLOY_MODULE, DEPLOYED_AT, actedIllegal, aslDeployModule, defaultDeploySplit, deployIncapable, deployLeaders, recombineIllegal as aslRecombineIllegal, rphDeployIllegal as aslRphDeployIllegal, squadDefIncapable, squadOf, type AslDeployAction, type AslDeployEvent, type AslRecombineAction, type AslRecombinedEvent } from './deploy';
export { gunRulesModule } from './gunRules';
export { aslLowAmmoModule, circledB, lowAmmoX } from './lowAmmo';
export { aslCanisterModule, canisterAdjacent, canisterAims, canisterCluster, canisterFp, canisterIllegal, canisterOutlook, type CanisterCluster } from './canister';
export { aslSpecialAmmoModule, heatDateDenied, isApcnrGun, isStielgranateGun, STIELGRANATE_RANGE } from './specialAmmo';
export { GUN_DUEL_DECISION, GUN_DUEL_EVENT, GUN_DUEL_VOIDED_EVENT, PAIRS_EXT as GUN_DUEL_PAIRS_EXT, ccRfDuelRefusal, gunDuelDrm, gunDuelModule, gunDuelQuestion, type CcRfAttack, type GunDuelAction, type GunDuelEvent, type GunDuelOption, type GunDuelQuestion, type GunDuelVoidedEvent } from './gunDuel';
export { HD_CHOICE_DECISION, aslHullDownChoiceModule, hdQuestion, type HdChooseAction, type HdQuestion } from './hullDownChoice';
export { MINIMUM_EVENT, aslMinimumMoveModule, minimumMoveIllegal, minimumMovers, noMfSpent } from './minimumMove';
export { aslDoubleTimeModule, lateDoubleTimeIllegal, type LateDoubleTimeAction } from './doubleTime';
export { MF_HELD, aslAfphLimitsModule } from './afphLimits';
export { BOARD_MF, BOARD_MP, UNLOADED_FROM, UNLOAD_MF, afvRidersOf, aslPassengersModule, boardIllegal, isRider, prcOf, conveyorDef, conveyorOf, isAboard, passengersOf, ppAboard, ppCapacity, passengerPpOf, unloadIllegal, unloadMp, unloadSpent, weaponsAboard, type PassengerAction } from './passengers';
export { COLLATERAL_EVENT, UNARMORED_TK_EVENT, VEHICLE_LINE_EVENT, aslTrucksModule, isUnarmored, unarmoredTk, vehicleLineKill } from './trucks';
export { PRC, PRC_COLLATERAL_EVENT, aslPrcModule, prcCollateral, prcVulnerable, vulnerablePrcOf, type PrcCollateralEvent, type PrcCollateralFn, type PrcCollateralOpts } from './prc';
export { BAIL_OUT_EVENT, BAIL_OUT_SW_EVENT, RIDER_BAIL_OUT, RIDER_TCA, aslRidersModule, bailOut, bailOutFrom, bailOutIfForced, rideIllegal, riderCapacity, riderPpAboard, stepBarsRiders, type BailOutEvent, type BailOutSwEvent, type RideAction } from './riders';
export { PAX_BU, PAX_CE_CHANGED, PAX_DM_EVENT, aslHalftracksModule, elevationOverRange, halftrackOf, isArmoredHalftrack, isHalftrackLike, passengerCe, passengersBu, passengersCe, paxCeIllegal, type HalftrackAction } from './halftracks';
export { CARRIER_HS, CARRIER_NEVER_BU, aslCarriersModule, carrierHsCrews, carrierHsDeploys, isCarrier, isCarrierPiece } from './carriers';
export { TRAILER_EVENT, aslTrailersModule, disconnectIllegal, hasTrailer, type TrailerAction } from './trailers';
export { CARRIED_REMOVED, REMOVAL_EVENT, REMOVED_FROM, RESTORED_REASON, RESTORE_EVENT, aslRemovalModule, carriedAt, passengerRemovalIllegal, removablesOf, removalIllegal, type Removable, type RemovableKey, type RemovalAction } from './removal';
export { DASH_EVENT, DASHED, aslDashModule, dashAt, dashGeometryIllegal, dashHalves, dashIllegal, dashOptions, dashQualifiesFor, dashShot, dashStartIllegal, roadSidesOf, type DashAction } from './dash';
export { aslAdvanceDifficultModule } from './advanceDifficult';
export { aslFirstFireSwModule } from './firstFireSw';
export { aslFollowUpModule } from './followUp';
export { SQUAD_SPRAY_RANGE, aslSprayingFireModule, sprayIllegal, sprayOptions, sprayPairIllegal, sprayPartners, unitSprayIllegal, weaponSprayIllegal } from './sprayingFire';
export { SPOTTERS_EXT, SPOTTER_DESIGNATED, SPOTTER_LOST, SPOTTER_DUE, SPOTTER_CLEARED, SPOTTER_SPOTTED, SPOTTER_ACQ_LOST, SPOTTER_BREAKDOWN, aslSpottersModule, designateIllegal as spotterDesignateIllegal, mortarDesignationIllegal, mortarsSpottedBy, spotterCandidates, spotterCandidateIllegal, spotterRecordOf, spotterReadyIllegal, spottedDirectorIllegal, isMortar, type SpotterDesignateAction, type SpotterRecord, type SpottersState } from './spotters';
export { OPP_EVENT, OPP_TAG, aslOpportunityFireModule, inEnemyView as oppInEnemyView, isOpportunityFirer, oppCandidates, oppIllegal, type OppAction, type OppEvent } from './opportunityFire';
export { aslMgDirectionModule } from './mgDirection';
export { FIRE_LANE_DECISION, FIRE_LANE_EXT, FIRE_LANE_ORDER_DECISION, aslFireLanesModule, computeLane, lanesCancelledByReaction, isCupolaMg, isLaneMg, fireLanes, laneGrains, laneHindrances, laneIllegal, lanePlacements, laneState, mgLaneIllegal, type FireLane, type FireLaneOrderAction, type FireLanePlaceAction, type LaneOrder, type FireLaneSnapAction, type LaneGrain, type LaneLoc, type LaneState, type PendingLane, type SnapOffer } from './fireLanes';
export { MG_CA_TAG, aslFieldOfFireModule, arcsFor, fieldOfFireIllegal, fieldOfFireWeapon, inMgCa, mgCaOf, type MgCa } from './fieldOfFire';
export { DM_EVENT, DM_TAG, aslDismantledModule, dmCandidates, dmCapable, dmConvertIllegal, dmPp, type DmAction } from './dismantled';
export { SW_MALFED, SW_MALFUNCTION_EVENT, aslSwSelfDestructionModule, malfunctionCandidates, selfDestructIllegal, weaponsHandled, type SwMalfunctionAction } from './swSelfDestruction';
export { WRECK_BURNING_EVENT, WRECK_BURNING_TAG, aslMgVehiclesModule } from './mgVehicles';
export { SET_UP_VEHICLES_MODULE, aslSetUpVehiclesModule, type SetUpVehicleState, type SetUpVehiclesParams } from './setUpVehicles';
export { STRAY_HIT_EVENT, aslOverstackingModule, attackPenalty, firerPenalty, overstackBy, overstackEntryMf, stackingEquivalents, targetPenalty, type StrayHitEvent } from './overstacking';
export { DC_ENCIRCLED, ENCIRCLED_EVENT, ENCIRCLE_ENDED_EVENT, ENCIRCLE_SHOWN_EVENT, ENC_CHAIN_EXT, ENC_EXT, aslEncirclementModule, encircleChain, encircledLoc, encirclementState, encircles, entryDir, entryName, isEncircled, pathDown, type ChainEntry, type EncircleChain, type EncircleEndedEvent, type EncircledEvent, type EncircledLoc, type EncirclementState, type EntryDir } from './encirclement';
export { aslFpfModule, fpfCapabilityIllegal, usableMgIfe } from './fpf';
export { aslLeaderLossModule } from './leaderLoss';
export { HUMAN_WAVE, HW_MF, HW_MF_WOUNDED, HW_RANGE_TAG, HW_TAG, aslHumanWaveModule, humanWaveState, hwCandidates, hwChoice, hwDeclareIllegal, hwForwardSide, hwGrainHexes, hwGrainRange, hwGrains, hwOptions, hwPending, hwStepIllegal, hwTargetsIn, hwTpbfDue, hwTpbfPossible, hwAfvIllegal, hwBeneath, hwUnitIllegal, hwWindowIllegal, hwWindowState, hwWindowsPending, isHwActive, isHwUnit, parseGrain, type HumanWaveAction, type HumanWaveState, type HwChoice, type HwDeclaration, type HwOption, type HwOptionKind } from './humanWave';
export { ANZAC, ANZAC_MODULE, EARLY_WAR_DOCTRINE_MODULE, ELITE_FORMATION_MODULE, EWD_AFV_FIRST, GURKHA, GURKHA_HTH, GURKHA_HTH_EVENT, GURKHA_MODULE, HTH_MARKER, LATE_WAR_SS_MODULE, allItalianOb, aslNationalityModule, earlyWarDoctrine, eliteFormationOf, ewdAfvIllegal, ewdAfvsWaiting, gurkhaCommando, gurkhaHth, isCommando, gurkhaHthIllegal, infantryMoved, isAnzac, isAssaultEngineer, isGreen, isGurkha, isItalianNonElite, isRussianSide, isSsUnit, isVolksgrenadier, lateWarSs, minorNationOf, minorVsItalians, opposesRussians, ssAssaultFire, type EliteFormationParams, type GurkhaHthEvent, type NationalitySsrParams, type TroopSsrParams } from './nationality';
export { COMMISSAR_MUST_RALLY, COMMISSAR_SUBSTITUTES, aslCommissarModule, commissarCandidates, commissarDateOk, commissarDue, commissarMustRally, commissarSetupIllegal, commissarSubIllegal, isCommissar, isCommissarCounter, presidingCommissar, type CommissarSetupAction } from './commissar';
export { aslDesperationMoraleModule } from './desperationMorale';
export { AMMO_SHORTAGE_EVENT, AMMO_SHORTAGE_MODULE, NO_LANE_SHORTAGE, aslAmmoShortageModule, ammoShortage, type AmmoShortageEvent, type AmmoShortageParams } from './ammoShortage';
export { FANATIC, FANATIC_HERE, FANATIC_MODULE, aslFanaticModule, fanaticBySsr, isFanatic, type FanaticParams } from './fanatic';
export { PREGAME_TC_EVENT, PREGAME_TC_MODULE, PREGAME_TC_TAG, aslPregameTcModule, pregameTcParams, type PregameTcEvent, type PregameTcParams, type PregameTcRow } from './pregameTc';
export { VB_BLAZE, VB_FAILURE_TO_ROUT, VB_SURRENDER, VB_MELEE, VB_NO_BROKEN_SIDE, VB_NO_ENEMY, VOL_BREAK_DECISION, VOL_BREAK_EVENT, VOL_BREAK_EXT, aslVolBreakModule, normalRange, volBreakEnabler, volBreakIllegal, volBreakStep, volBreakers, type VolBreakAction, type VolBreakEvent, type VolBreakState } from './volBreak';
export { DISRUPTED, DISRUPTED_EVENT, DISRUPTED_NO_LOW_CRAWL, DISRUPTED_NO_SELF_RALLY, DISRUPTED_ROUT, ELR_SPLIT_EVENT, NOT_DISRUPTED_EVENT, aslDisruptionModule, aslElr, ELR_UNDERSCORED_MODULE, massacreBonus, replacementOf, ssrUnderscoredElr, underscoredReplacement, withMassacre, disruptedMayRout, isDisrupted, underlined, type DisruptedEvent, type ElrSplitEvent, type ElrUnderscoredParams, type NotDisruptedEvent } from './disruption';
export * from './prisoners';
export * from './surrender';
export * from './capture';
export * from './guards';
export * from './flamethrower';
export * from './molotov';
export * from './molotovAfv';
export * from './dcSet';
export * from './dcPosition';
export * from './dcThrown';
export * from './dcDetonate';
export * from './escape';
export { LOW_CRAWL_ENEMY_LOCATION, aslRoutModule, isArmed, openGroundBy } from './rout';
export { COWER_EVENT, aslCoweringModule, cowerCandidates, cowerExempt, type CowerMarkedEvent } from './cowering';
export { SPECIAL_STATUS_LABEL, SPECIAL_STATUS_MODULE, SPECIAL_STATUSES, aslSpecialStatusModule, hasSpecialStatus, isCommandoBySsr, sapperDrm, specialStatusOf, type SpecialStatus, type SpecialStatusParams } from './specialStatus';
export { LAX, LAX_MODULE, STEALTHY, STEALTHY_MODULE, aslStealthModule, isLax, isStealthy, type StealthParams } from './stealth';
export { aslCloseCombatModule, ambushLeadership, ccHoldings, ccSwLoss, coveringUnits, escortDrm, soloMustAnnounce, withdrawalDrm, type CcSwLossEvent } from './closeCombat';
export { ASL_CC, CC_ANNOUNCE, CC_WITHDRAW, announceIllegal, announceOptions, aslCcState, aslWithdrawalModule, candidateDestinations, endCandidates, engagedInMelee, isSoloAnnounced, isWithdrawing, keepOptions, refusedWithdrawals, withdrawCandidates, withdrawDestinations, withdrawIllegal, withdrawalIneligible, type AnnounceOption, type AslCcState, type CcAnnouncedEvent, type CcAnnouncement, type CcPending, type CcWithdrewEvent, type WithdrawCandidate, type WithdrawReason } from './withdrawal';
export * from './heatOfBattle';
export * from './heroes';
export * from './berserk';
export * from './charge';
export * from './fullView';
export * from './wounds';
export * from './sniper';
export * from './sniperTarget';
export * from './sniperResolve';
export * from './sniperCheck';
export * from './sniperTiming';
export * from './obaTiming';
export * from './obaTables';
export * from './oba';
export * from './obaMission';
export * from './obaFfe';
export * from './obaSmoke';
export * from './obaPreReg';
export * from './barrage';
export * from './drNeeded';
export * from './integrity';
export * from './victory';
export * from './escort';
export * from './controlArmed';
export * from './smcGuns';
export * from './rcl';
export * from './latw';
export * from './panzerfaust';
export * from './atmm';
export * from './molotovProjector';
export * from './controlView';
export * from './concealment';
export { HIDDEN_ACTS, HIDDEN_LOSSES, aslHipFullModule, comeOutIllegal, comeOutUnits, gunHipIllegal, type ComeOutAction } from './hipFull';
export { aslCz58Module, movesAsIllegal, type CzMovesAsAction } from './cz58';
export * from './search';
export * from './mopUp';
export * from './czWindow';
export { aslFreshIdModule, freshId, freshNumber } from './freshId';
export * from './inspection';
export * from './armorLeaders';
export * from './inherentDriver';
export * from './crewMorale';
export { STREET_FROM, aslStreetFightingModule, streetBuildings, streetFromOf, streetReactionIllegal, streetReactors } from './streetFighting';
export { aslWireModule, WIRE_DROP_DECISION, WIRE_EXT, WIRE_LAST_EXT, lastWireExit, onWire, ownHiddenWire, removeWire, setWirePos, stackWire, wireExitIllegal, wireKnownTo, type RoutWireAction, type WireDropAction, type WireExitAction, type WireExitResult, type WireRoll } from './wire';

/**
 * Full ASL (the ASL Rulebook, Chapter A first) on top of the Starter Kit modules.
 *
 * Both rulesets live on one code base. The SK rules are a less detailed version of the same rules,
 * so a full ASL game installs every SK module and then these, which extend, suppress or replace
 * the SK contributions: `r.contribute` adds a DRM, MF or FP term, `r.suppress` switches an SK
 * contribution off by id, a `ReplacementDef` replaces an event, and new procedures and actions are
 * added the same way. Nothing is duplicated.
 *
 * A fix that applies to both rulebooks (the SK text agrees with ASL or is silent) goes into the
 * shared SK module, citing both (`// SK4 5.3; ASLRB A18.11`). Only where the SK text explicitly
 * differs does the ASL reading go into a module here. Where SK legality is hard-coded, the step
 * that needs to change it first turns that spot into a query whose default is the SK answer.
 *
 * One module per topic; `packages/rules/docs/asl-chapter-a.md` tracks which rule is where.
 */
import { aslRoutModule } from './rout';
import { aslControlViewModule } from './controlView';
import { aslInspectionModule } from './inspection';
import { aslFlamethrowerModule } from './flamethrower';
import { aslMolotovModule } from './molotov';
import { aslMolotovAfvModule } from './molotovAfv';
import { aslDcSetModule } from './dcSet';
import { aslDcPositionModule } from './dcPosition';
import { aslDcThrownModule } from './dcThrown';
import { aslDcDetonateModule } from './dcDetonate';
import { aslConcealmentModule, aslCzDetectModule } from './concealment';
import { aslSearchModule } from './search';
import { aslMopUpModule } from './mopUp';
import { aslHipFullModule } from './hipFull';
import { aslCz58Module } from './cz58';
import { czWindowModule } from './czWindow';
import { concealmentModule } from '../sk4/concealment';
import { aslLimberModule } from './limber';
import { aslTowingModule } from './towing';
import { aslVehicleColumnsModule } from './vehicleColumns';
import { aslVehicleMgArcsModule } from './vehicleMgArcs';
import { aslReverseModule } from './reverse';
import { aslEsbModule } from './esb';
import { aslVbmModule } from './vbm';
import { aslVbmFireModule } from './vbmFire';
import { aslVehicleMinimumMoveModule } from './vehicleMinimumMove';
import { aslVcaSpinesModule } from './vcaSpines';
import { aslSecondaryArmamentModule } from './secondaryArmament';
import { aslVehicularFtModule } from './vehicularFt';
import { aslPartialArmorModule } from './partialArmor';
import { aslCeFacingModule } from './ceFacing';
import { aslMgMaNotesModule } from './mgMaNotes';
import { aslDugInModule } from './dugIn';
import { aslHdManeuverModule } from './hdManeuver';
import { aslMotionAttemptModule } from './motionAttempt';
import { aslArmorLeadersModule } from './armorLeaders';
import { aslInherentDriverModule } from './inherentDriver';

/**
 * Concealment in full ASL (A12): the Starter Kit's module with the full ASL one over it. A full ASL ruleset installs them
 * after the core (`rulesetFor`); a test of another rule may leave them out.
 */
export const aslConcealmentModules: RuleModule[] = [concealmentModule, czWindowModule, aslConcealmentModule, aslSearchModule, aslMopUpModule, aslHipFullModule, aslCz58Module];

export const aslCoreModules: RuleModule[] = [aslFreshIdModule, aslLocationsModule, aslLevelsModule, aslLosModule, aslRandomSelectionModule, aslFieldPromotionModule, aslLeaderCreationModule, aslSwRepairModule, aslTerrainModule, aslBypassModule, aslVertexAimModule, aslSnapShotModule, aslTpbfModule, aslFortifiedModule, aslWindModule, aslLaborModule, aslFireModule, aslSmokeDriftModule, aslSmokeGrenadesModule, aslWpModule, aslRubbleModule, aslFortificationsModule, aslEntrenchmentsModule, aslWireModule, aslWallAdvantageModule, aslRoadblocksModule, aslClearanceModule, aslVoluntaryRoutModule, aslCzDetectModule, aslMinesModule, aslPillboxesModule, aslHullDownModule, aslHullDownChoiceModule, toHitCasesModule, caseJModule, deliberateImmobilizationModule, aslShellholesModule, aslBombardmentModule, aslHdManeuverModule, boreSightModule, toHitTableModule, toKillTableModule, criticalHitsModule, multipleHitsModule, aslManhandleModule, setupDeployModule, aslDeployModule, aslMinimumMoveModule, aslDoubleTimeModule, aslAfphLimitsModule, aslDashModule, aslPassengersModule, aslInfantryOvrModule, aslOverstackingModule, aslAdvanceDifficultModule, aslOpportunityFireModule, aslFirstFireSwModule, aslSpottersModule, aslFollowUpModule, aslSprayingFireModule, aslMgDirectionModule, aslMgVehiclesModule, aslVehicleKillsModule, aslTrucksModule, aslPrcModule, aslRidersModule, aslHalftracksModule, aslCarriersModule, aslRemovalModule, aslTrailersModule, aslWreckBlazeModule, aslSwSelfDestructionModule, aslDismantledModule, aslFieldOfFireModule, aslFireLanesModule, aslCoweringModule, aslFpfModule, aslEncirclementModule, aslLeaderLossModule, aslDesperationMoraleModule, aslDisruptionModule, aslPrisonersModule, aslSurrenderModule, aslVolBreakModule, aslRoutModule, aslFanaticModule, aslAmmoShortageModule, aslStealthModule, aslCloseCombatModule, aslWithdrawalModule, aslStreetFightingModule, aslCaptureModule, aslGuardsModule, aslEscapeModule, aslHeatOfBattleModule, aslHeroesModule, aslBerserkModule, aslCommissarModule, aslChargeModule, aslWoundsModule, aslSniperModule, aslSniperTargetModule, aslSniperResolveModule, aslSniperCheckModule, aslDrNeededModule, aslControlViewModule, aslInspectionModule, aslFlamethrowerModule, aslMolotovAfvModule, aslMolotovModule, aslDcPositionModule, aslDcThrownModule, aslDcSetModule, aslDcDetonateModule, aslHumanWaveModule, aslNationalityModule, aslVictoryModule, aslEscortModule, aslControlArmedModule, aslSmcGunsModule, aslRclModule, aslLatwModule, aslPanzerfaustModule, aslAtmmModule, aslMolotovProjectorModule, gunRulesModule, aslLowAmmoModule, gunDuelModule, aslSpecialAmmoModule, aslCanisterModule, aslGunTargetsModule, aslLimberModule, aslTowingModule, aslVehicleColumnsModule, aslVehicleMgArcsModule, aslReverseModule, aslEsbModule, aslVbmModule, aslVbmFireModule, aslVehicleMinimumMoveModule, aslVcaSpinesModule, aslMotionAttemptModule, aslSecondaryArmamentModule, aslVehicularFtModule, aslPartialArmorModule, aslCeFacingModule, aslMgMaNotesModule, aslDugInModule, aslArmorLeadersModule, aslHexsideTerrainModule, aslUnderbellyModule, aslInherentDriverModule];
export { LIMBER_EVENT, LIMBER_TURN, aslLimberModule, isGunCrew, isLimbered, limberFireBar, limberIllegal, neverMoves, type LimberAction } from './limber';
export { ABANDONED_TURN, ABANDON_EVENT, CREWED, CREW_ENTERED, IN_TOW, MPH_MF, PORTEE, PORTEE_EVENT, PORTEE_REAR, PORTEE_TRY, PUSH_ON, REENTER, REENTER_EVENT, TOW_EVENT, TOW_HOOK, TOW_UNHOOK, UNHOOKED, abandonIllegal, aslTowingModule, quickDismountIllegal, hookCost, hookIllegal, hookSmcGroups, isInTow, porteeGunOf, porteeIllegal, reenterIllegal, setupTowIllegal, towBarred, towedGunOf, unhookIllegal, unhookSmcGroups, type TowAction, type TowEvent } from './towing';
export { aslVehicleColumnsModule, columnTerrainMp, vehicleColumn, type VehicleColumn } from './vehicleColumns';
export { aslVehicleMgArcsModule } from './vehicleMgArcs';
export { SA_TYPE, aslSecondaryArmamentModule, isSaPiece, saDefId, saDefs, saPieceOf } from './secondaryArmament';
export { aslPartialArmorModule, attackThroughUnarmoredFacing, throughUnarmoredFacing } from './partialArmor';
export { aslCeFacingModule, ceFacing } from './ceFacing';
export { aslDugInModule, hindranceExempt, isDugInAfv } from './dugIn';
export { HD_ATTEMPT_EVENT, HD_CREST, HD_LOST_EVENT, HD_PLACED_EVENT, HD_SETUP_DECISION, HD_SIDES_DECISION, aslHdManeuverModule, contiguous as hdContiguous, crestHullDownTo, crestSidesOf, hdAllowedFor, hdCandidates, hdCrestOf, hdHexsidesAllowed, hdManeuverIllegal, hdMustStopIllegal, hdSetupCandidates, hdWindows, longestRun, noHdAcross, sidesCrossedToward, type HdAttemptEvent, type HdManeuverAction, type HdSetupAttemptAction, type HdSetupDoneAction, type HdSidesAction } from './hdManeuver';
export { FT_TYPE, aslVehicularFtModule, isVehicleFtPiece, vehicleFtDefId, vehicleFtDefs, vehicleFtOf, vehicularFtIllegal } from './vehicularFt';
export { aslMotionAttemptModule } from './motionAttempt';
export { aslVehicleMinimumMoveModule } from './vehicleMinimumMove';
export { aslVcaSpinesModule } from './vcaSpines';
export { ESB_EVENT, aslEsbModule, esbDrm, esbIllegal, esbMax, esbNationalityDrm, type EsbEvent } from './esb';
export { VBM, VBM_REFUSED_EVENT, VBM_STEP_EVENT, aslVbmModule, hexAhead, sideAlong, toCorner, toSpine, vbmCost, vbmFacing, vbmOf, vbmOptions, vbmRear, vbmSetupIllegal, vbmSetupOptions, vbmTag, vbmTerrain, type VbmOption, type VbmPos, type VbmSetupOption, type VbmStepEvent } from './vbm';
export { VBM_LAST_FIRED, aslVbmFireModule, bypassArea, bypassChange, bypassFacings, bypassGeometry, bypassHitFacing, bypassPoint, bypassTca, vbmLosPoint, type BypassPoint } from './vbmFire';
export { REVERSE_EVENT, REVERSE_MOTION, aslReverseModule, inReverseMotion, reverseFactor, reverseIllegal, reversing } from './reverse';
export * from './night';
export { NO_MOVE, NO_MOVE_OFF, NO_MOVE_ON, defenderSquadEquivalents, nightDefenderUnit, nightHipQuota, noMoveRefusal, seesKnownEnemy } from './nightPlay';
export { CLOAK_COMBINE_ACTION, CLOAK_COMBINE_EVENT, CLOAK_EVENT, CLOAK_SPLIT_ACTION, CLOAK_SPLIT_EVENT, UNCLOAK_ACTION, cloakCombine, cloakCombineIllegal, cloakCzAt, cloakLocs, cloakSplit, cloakSplitIllegal, cloakedAt, cloaksAt, cloaksOf, uncloak, uncloakIllegal, usesCloaking, type CloakCombineAction, type CloakSplitAction, type UncloakAction } from './nightCloaking';
export { JITTER_EVENT, STRAY_EVENT, strayExempt, strayNext, strays } from './nightStraying';
export { STARSHELL_ACTION, STARSHELL_EVENT, STARSHELL_RANGE, starshellHexes, starshellIllegal, starshellTargets, starshellUnitIllegal, type StarshellAction, type StarshellMethod } from './starshells';
export * from './ir';
export * from './plane';
export { SCHUERZEN_MODULE, SZ_LOST, SZ_LOST_EVENT, aslSchuerzenModule, fitted as schuerzenFitted, hasSchuerzen, schuerzenDated, szLostEntering, szProtects, type SchuerzenParams, type SzLostEvent } from './schuerzen';
export { GYRO_EXT, GYRO_FITTED_EVENT, GYRO_MODULE, GYRO_REVEALED_EVENT, aslGyroModule, isStabilized, stabilizedOf, type GyroParams, type GyroRecord } from './gyro';
export { CA_FIXED_EVENT, CA_FIXED_EXT, mgTurnBar, ordnanceTurnBar, type CaFixedRecord } from './maintainCa';
export { CROSSING_EXT, CROSS_BOG_EVENT, CROSS_EVENT, CROSS_LEFT_EVENT, aslHexsideTerrainModule, crossingCorners, crossingNow, crossingOf, crossingRefusal, hexsideKindBetween, infantryCrossingMf, printedWallObstacles, vehicleCrossing, type CrossBogEvent, type CrossEvent, type CrossingRecord, type HexsideKind, type VehicleCrossing } from './hexsideTerrain';
export { UB_HIT_EVENT, UB_VERTEX_DECISION, UB_VERTEX_EVENT, aslUnderbellyModule, underbellyAim, underbellyCrossing, underbellyIllegal, type UbHitEvent, type UbVertexAction } from './underbelly';

// Wrecks and Bog (ASLRB D8, D10): added after the core list so each new module stays on its own line.
import { aslBogDrmModule } from './bogDrm';
import { aslAfvCoverModule } from './afvCover';
import { aslWreckAttackModule } from './wreckAttack';
import { aslWreckCcModule } from './wreckCc';
import { aslWreckPushModule } from './wreckPush';
import { aslBogAssistModule } from './bogAssist';
import { aslUnarmedWreckModule } from './unarmedWreck';
import { aslUnhookAbandonedModule } from './unhookAbandoned';
import { aslImmobileBowModule } from './immobileBow';
aslCoreModules.push(aslBogDrmModule, aslAfvCoverModule, aslWreckAttackModule, aslWreckCcModule, aslWreckPushModule, aslBogAssistModule, aslUnarmedWreckModule, aslUnhookAbandonedModule, aslImmobileBowModule);
export { SOFT_GROUND_MODULE, aslBogDrmModule } from './bogDrm';
export { aslAfvCoverModule } from './afvCover';
export { WRECK_ATTACK_EVENT, aslWreckAttackModule, type WreckAttackEvent } from './wreckAttack';
export { WRECK_CC_EXT, WRECK_CC_LAPSED_EVENT, WRECK_CC_PRE_EVENT, WRECK_CC_PRE_EXT, aslWreckCcModule, wreckCcCandidates, wreckCcIllegal, wreckCcPending, wreckCcPreIllegal, type WreckCcDecl, type WreckCcPreAction } from './wreckCc';
export { heavyWindsAt } from './wreckBlaze';
export { WRECK_PUSHED_EVENT, WRECK_PUSH_EVENT, WRECK_PUSH_EXT, aslWreckPushModule, pushWreckIllegal, wreckPushCost, wreckPushes, wrecksBeside, type PushWreckAction, type WreckPushRecord, type WreckPushedEvent } from './wreckPush';
export { BOG_ASSIST_EVENT, BOG_ASSIST_EXT, aslBogAssistModule, assistUnbogIllegal, bogAssists, boggedBeside, type AssistUnbogAction, type BogAssistRecord } from './bogAssist';
export { aslUnarmedWreckModule, unarmedWrecksDue } from './unarmedWreck';
export { UNHOOK_ABANDONED_EVENT, aslUnhookAbandonedModule, unhookAbandonedCost, unhookAbandonedIllegal, unhookAbandonedOptions, type UnhookAbandonedAction } from './unhookAbandoned';
export { IMMOBILE_PHASE, aslImmobileBowModule, immobileBowIllegal } from './immobileBow';

// Woods Trail Breaks by fully-tracked AFV (ASLRB B13.421-B13.4212).
import { aslWoodsTbModule } from './woodsTb';
aslCoreModules.push(aslWoodsTbModule);
export { WOODS_PARTIAL_EXT, WOODS_ROAD_IN_EXT, aslWoodsTbModule, exitBogReason, isTbWoods, woodsPartials, woodsPartialsAt, woodsTbFor, woodsTbThrough, type WoodsPartialTb } from './woodsTb';
export { TB_ON_EXT, TB_DIR_EXT } from './mines';

// Vehicles in Chapter B terrain: building entry rubble and cellars (B23.41), vehicles in a Blaze (B25.4).
import { aslBuildingEntryModule } from './buildingEntry';
import { aslVehicleBlazeModule } from './vehicleBlaze';
aslCoreModules.push(aslBuildingEntryModule, aslVehicleBlazeModule);
export { BUILDING_ENTRY_EXT, BUILDING_RUBBLE_EVENT, CELLAR_EVENT, aslBuildingEntryModule, buildingRubbleDrm } from './buildingEntry';
export { IN_BLAZE_TAG, VEHICLE_BLAZE_EVENT, aslVehicleBlazeModule, vehicleInBlaze } from './vehicleBlaze';
export { rubbleOnVehicles } from './rubble';

// Abrupt Elevation Changes (B10.5, B10.51, D8.21).
import { aslAbruptElevationModule } from './abruptElevation';
aslCoreModules.push(aslAbruptElevationModule);
export { abruptChange, abruptExtra, aslAbruptElevationModule } from './abruptElevation';

// Crews out of their vehicles: Unprotected crews (D5.311), the Stun "+1" carried by a crew (D5.34), full-ASL Recall (D5.341).
import { aslCrewCarryoverModule } from './crewCarryover';
import { aslUnprotectedCrewModule } from './unprotectedCrew';
import { aslRecallFullModule } from './recallFull';
aslCoreModules.push(aslCrewCarryoverModule, aslUnprotectedCrewModule, aslRecallFullModule);
export { OP_ENTER_ACTION, OP_ENTER_EVENT, OP_LEAVE_ACTION, OP_LEAVE_EVENT, OP_OBSERVER_OF, OP_OBS_HIT_EVENT, opEnterIllegal, opLeaveIllegal, opObserverDef, opObserverTakesCeStun, type OpObserverAction } from './opObserver';
export { NO_RECREW, STUN_PLUS1, aslCrewCarryoverModule, forceAbandon, type ForcedAbandon } from './crewCarryover';
export { CREW_BROKEN_EVENT, CREW_KILLED_EVENT, CREW_PINNED_EVENT, CREW_ROUTED_OUT_EVENT, aslUnprotectedCrewModule, breakCrew, isCrewBroken, killCrew, pinCrew } from './unprotectedCrew';
export { aslRecallFullModule } from './recallFull';

// Armored Assault (D9.31).
import { aslArmoredAssaultModule } from './armoredAssault';
aslCoreModules.push(aslArmoredAssaultModule);
export { ARMORED_ASSAULTED, ARMORED_ASSAULT_EVENT, armoredAssaultCandidates, armoredAssaultCapRefusal, armoredAssaultIllegal, aslArmoredAssaultModule, type ArmoredAssaultAction, type ArmoredAssaultLeaveAction } from './armoredAssault';

// Armored Cupolas (D9.5-D9.53).
import { aslArmoredCupolaModule } from './armoredCupola';
aslCoreModules.push(aslArmoredCupolaModule);
export { ARMORED_CUPOLA_MODULE, CUPOLA_NO_DIG_IN, CUPOLA_NO_HULL, armoredCupolaDef, armoredCupolaDefId, aslArmoredCupolaModule, cupolaPlacementIllegal, isArmoredCupola, isCupolaDef, type ArmoredCupolaParams } from './armoredCupola';

// Abandonment options and scrounging (D5.41, D5.411, D10.5-D10.52).
import { aslScroungeModule } from './scrounge';
aslCoreModules.push(aslScroungeModule);
export { NO_CAPTURED_PENALTY, SCROUNGED, SCROUNGE_VEHICLE_EVENT, aslScroungeModule, rearmable, scroungeIllegal, scroungeNow, scroungeableWeapons, sourceIllegal, type ScroungeAction, type ScroungeVehicleEvent } from './scrounge';
export { WPN_DISABLED, disabledWeapons, isWeaponDisabled, markDisabled, vehicleMgPiece, type VehicleWeaponKey } from './vehicleDisabled';
export { SELF_DESTRUCT_EVENT, abandonOptionsIllegal, malfunctionable } from './towing';

// Vehicle capture and Temporary crews (A21.2-A21.22, A11.52, D5.42, A26.222).
import { aslVehicleCaptureModule } from './vehicleCapture';
aslCoreModules.push(aslVehicleCaptureModule);
export { MAN_AT_CAPTURE_DECISION, MAN_AT_CAPTURE_EVENT, TEMP_CREW, TEMP_START_EVENT, VEHICLE_CAPTURED_EVENT, aslVehicleCaptureModule, captureVehicle, capturingSide, manAtCaptureIllegal, manCandidates, tempCrewKindFor, tempCrewOf, type ManAtCaptureAction, type ManOffer, type TempCrewKind, type VehicleCapturedEvent } from './vehicleCapture';

// Passengers and Riders as firers (D6.1, D6.22, D6.63-D6.65, D6.72).
import { aslPrcFireModule } from './prcFire';
aslCoreModules.push(aslPrcFireModule);
export { PRC_BFF_NO_CANCEL, aslPrcFireModule, prcBffDeclarations, prcBoundingFired, prcFireRefusal, prcVehicleOf, vehicleBffAfphBar, vehicleBoundingFired, vehicleWeaponAfphBar, type PrcFireAction } from './prcFire';
import { aslHalftrackFgModule } from './halftrackFg';
aslCoreModules.push(aslHalftrackFgModule);
export { aslHalftrackFgModule, fireGroupIllegal, mgDirectionIllegal } from './halftrackFg';

// The Carrier A's BMG repositioned as an AAMG (British Vehicle Note 64).
import { aslCarrierAaModule } from './carrierAa';
aslCoreModules.push(aslCarrierAaModule);
export { CARRIER_AA_EVENT, CARRIER_AA_PENDING_EXT, aslCarrierAaModule, carrierAaIllegal, carrierAaPending, isCarrierA, type CarrierAaAction } from './carrierAa';

// Passengers' ordnance SW from inside their vehicle: PIAT, Desperation BAZ/PSK (D6.1, C13.8, C13.81, C5.35).
import { aslPrcOrdnanceModule } from './prcOrdnance';
aslCoreModules.push(aslPrcOrdnanceModule);
export { aslPrcOrdnanceModule, passengerCaseC } from './prcOrdnance';

// A vehicle's inherent SW fired by its Inherent crew in counter form (U.S. Vehicle Note Z, German Vehicle Note 65).
import { aslInherentSwModule } from './inherentSw';
aslCoreModules.push(aslInherentSwModule);
export { CARRIED_MALF, INHERENT_AGAIN, INHERENT_FORM, INHERENT_FORM_EVENT, INHERENT_FORM_SW, INHERENT_REPAIR_EVENT, INHERENT_SW_FIRED, aslInherentSwModule, inherentFormHeld, inherentFormIllegal, inherentFormVehicle, inherentRepairIllegal, inherentSwDef, inherentSwKillsOnFive, inherentSwOf, type InherentSwAction, type InherentSwRepairAction } from './inherentSw';
import { aslResidualIncreaseModule } from './residualIncrease';
aslCoreModules.push(aslResidualIncreaseModule);
export { aslResidualIncreaseModule } from './residualIncrease';

// Riders and Passengers in Close Combat (A11.611, D6.1, D6.72).
import { aslPrcCcModule } from './prcCc';
aslCoreModules.push(aslPrcCcModule);
export { aslPrcCcModule, passengerCcDrm, passengerCcIllegal, prcInCc } from './prcCc';

// Setting up (and entering) aboard a vehicle (D6.1, D6.2, D6.3; German Vehicle Note 58).
import { aslSetupAboardModule } from './setupAboard';
aslCoreModules.push(aslSetupAboardModule);
export { aslSetupAboardModule, setupAboardIllegal, type AboardSetupAction } from './setupAboard';

// Passengers Recover SW lying in their vehicle in the MPh; SW Transfer between PRC of one vehicle only (D6.31).
import { aslPassengerRecoveryModule } from './passengerRecovery';
aslCoreModules.push(aslPassengerRecoveryModule);
export { PAX_RECOVER_TRIED, aslPassengerRecoveryModule, passengerMfSpent, passengerRecoverIllegal, passengerRecoveries, prcTransferIllegal, type PassengerRecoverAction } from './passengerRecovery';

// The Close Defense Weapon System, sN (A11.622, D13.34).
import { aslCdwsModule } from './cdws';
aslCoreModules.push(aslCdwsModule);
export { CDWS_ARMED, CDWS_EVENT, CDWS_FIRED, aslCdwsModule, cdwsIllegal, cdwsTargets, cdwsUsage, cdwsWeapon, type CdwsAction, type CdwsEvent, type CdwsWeapon } from './cdws';

// SMC as a vehicle's crew (A21.21, A21.22, D5.343, D5.41).
import { aslSmcCrewModule } from './smcCrewRules';
aslCoreModules.push(aslSmcCrewModule);
export { aslSmcCrewModule, smcFireRefusal, smcMoveRefusal } from './smcCrewRules';
export { isSmcCrew, loneSmcCrewed, smcCrewKind, smcCrewOf, smcCrewed } from './smcCrew';

// Capture attempts against vehicles and their Passengers in CC (A11.52, A21.2).
import { aslVehicleCaptureCcModule } from './vehicleCaptureCc';
aslCoreModules.push(aslVehicleCaptureCcModule);
export { aslVehicleCaptureCcModule, passengerCaptureIllegal, passengersCapturable, vehicleCaptureIllegal } from './vehicleCaptureCc';

// Who fires a vehicle's MG besides its crew: a hero Rider the AAMG, a Passenger a secondary AAMG (A15.23; U.S. Note E).
import { aslVehicleMgFirersModule } from './vehicleMgFirers';
aslCoreModules.push(aslVehicleMgFirersModule);
export { aslVehicleMgFirersModule, heroRiderRepairIllegal, heroRiders, vehicleMgFirerIllegal } from './vehicleMgFirers';

// Vehicular Overrun (D7.1-D7.17).
import { aslVehicleOvrModule } from './vehicleOvr';
aslCoreModules.push(aslVehicleOvrModule);
export { OVR_AFTER, OVR_BEFORE, OVR_CANCELLED, OVR_DECLARED, OVR_EXT, OVR_LEADER, OVR_MALFUNCTION, OVR_RESOLVED, OVR_USED, aslVehicleOvrModule, fmtFp, ovrDeclOptions, ovrFp, ovrHereIllegal, ovrMp, ovrPrcCandidates, ovrPreview, ovrSeenAt, ovrTargets, pendingOvr, resumeOvr, vehicleOvrIllegal, type OvrFp, type OvrHalving, type OvrHoldFn, type OvrPreview, type PendingOvr, type VehicleOvrAction } from './vehicleOvr';
import { aslOvrReactionModule } from './ovrReaction';
aslCoreModules.push(aslOvrReactionModule);
export { CC_RF, MUST_REACT_EVENT, NO_FIRE, REACTION_EXT, RF_DONE_EXT, VOID_EVENT, aslOvrReactionModule, gunFireMarked, gunsMannedBy, mandatoryReactors, mustIntensiveGun, mustRemaining, nonCcRfRefusal, reactionOvr, shotWithNmc } from './ovrReaction';
import { aslOvrPreventionModule } from './ovrPrevention';
aslCoreModules.push(aslOvrPreventionModule);
export { OVR_PREVENTION, PREVENTION_EVENT, aslOvrPreventionModule, preventionGuns, type OvrPreventAction, type OvrPreventPassAction, type PreventionGun } from './ovrPrevention';

// Horse-Drawn transport (D12) and the Wreck Check dr (D12.4, D15.46, D17.22).
import { aslWreckCheckModule } from './wreckCheck';
import { aslWagonsModule } from './wagons';
aslCoreModules.push(aslWreckCheckModule, aslWagonsModule);
export { WRECK_CHECK_EVENT, aslWreckCheckModule, wreckCheck, type WreckCheckCause, type WreckCheckEvent } from './wreckCheck';
export { WAGON_COMBINE_EVENT, WAGON_GALLOP, WAGON_GALLOP_EVENT, WAGON_PAIRS, WAGON_WRECKED_EVENT, aslWagonsModule, isGalloping, isWagon, isWagonPiece, pairOf, wagonCombineIllegal, wagonGallopIllegal, wagonPairs, wagonSplitIllegal, type WagonAction } from './wagons';

// Cavalry (A13).
import { aslCavalryModule } from './cavalry';
aslCoreModules.push(aslCavalryModule);
export { CAV_DISMOUNTED, CAV_GALLOP, CAV_GALLOP_EVENT, CAV_HORSE, CAV_MOUNT_EVENT, CAV_MPH, HORSE_MOVED, aslCavalryModule, dismountIllegal, gallopIllegal, horseAllotment, horseCapacityIllegal, horseDef, horseOf, horsesAt, isCavalry, isHorse, mountIllegal, ridersOf, type CavAction, type CavMountEvent } from './cavalry';
export { isGalloping as isCavGalloping } from './cavalry';
export { declareGallop } from './cavalry';
import { aslCavalryFireModule } from './cavalryFire';
aslCoreModules.push(aslCavalryFireModule);
export { HORSE_LINE_EVENT, aslCavalryFireModule, type HorseLineEvent } from './cavalryFire';
import { aslCavalryChargeModule } from './cavalryCharge';
aslCoreModules.push(aslCavalryChargeModule);
export { CAV_CHARGE, CAV_CHARGE_EVENT, CHARGED, aslCavalryChargeModule, chargeIllegal, chargedAfphIllegal, chargeOf, chargeTerrainIllegal, type CavCharge, type CavChargeAction } from './cavalryCharge';
import { aslCavalryDefenseModule } from './cavalryDefense';
aslCoreModules.push(aslCavalryDefenseModule);
export { CAV_PREVENTION, aslCavalryDefenseModule, cavalryPreventionGuns, type CavPreventAction } from './cavalryDefense';
import { aslCavalrySetupModule } from './cavalrySetup';
aslCoreModules.push(aslCavalrySetupModule);
export { aslCavalrySetupModule, setupMountedIllegal, type MountedSetupAction } from './cavalrySetup';
import { aslCavalryWaveModule } from './cavalryWave';
aslCoreModules.push(aslCavalryWaveModule);
export { CAVALRY_WAVE, CW_TAG, aslCavalryWaveModule, cavalryMfTo, cavalryWaveState, cwCandidates, cwChargeIllegal, cwChoice, cwDeclareIllegal, cwPending, cwRiderGroup, cwStepIllegal, cwUnitIllegal, cwWindowsOpen, cwWindowsPending, type CavalryWaveAction, type CavalryWaveState, type CwDeclaration } from './cavalryWave';
import { aslCavalryHorsesModule } from './cavalryHorses';
aslCoreModules.push(aslCavalryHorsesModule);
export { CAV_BYPASS, CAV_CAPTURE_EVENT, CAV_CAPTURE_TRIED, CAV_HORSE_SPLIT_EVENT, CAV_LEAD, HORSE_KILLED_REASON, aslCavalryHorsesModule, horseCaptureIllegal, cavalryNaHex, horseForMount, horseSize, leadIllegal, ledHorses, recombineHorsesIllegal, smcHorseIllegal, type CavHorseAction, type CavLead } from './cavalryHorses';

// Radioless AFV and platoons (D14.1, D14.2, D14.22-D14.24).
import { aslPlatoonsModule } from './platoons';
aslCoreModules.push(aslPlatoonsModule);
export { PLATOONS_EXT, PLATOON_EVENT, PLATOON_MOVE_EXT, RADIOLESS_NTC, aslPlatoonsModule, isAfv, leavePlatoon, memberFit, platoonCandidates, platoonExitRefusal, platoonFormIllegal, platoonLeaveIllegal, radiolessFailed, radiolessNtcDue, type PlatoonSetupAction, platoonOf, platoonReqs, platoonStatusOf, platoonsExt, platoonsOf, radiolessAfv, type PlatoonDissolvedEvent, type PlatoonFormAction, type PlatoonFormedEvent, type PlatoonLeaveAction, type PlatoonLeftEvent, type PlatoonLeftReason, type PlatoonNtcEvent, type PlatoonRecord, type PlatoonReqsOpts, type PlatoonStatus, type PlatoonsExt } from './platoons';

// Platoon Movement by Impulses (D14.21, D14.3-D14.33).
import { aslPlatoonMoveModule } from './platoonMove';

aslCoreModules.push(aslPlatoonMoveModule);
export { PLATOON_MOVE, PLATOON_WAITING_EXT, aslPlatoonMoveModule, convoyLeaveIllegal, platoonWaiting, type ConvoyLeaveAction, impulseEndIllegal, platoonActIllegal, platoonEndIllegal, platoonMoveIllegal, platoonMoveState, platoonMovers, platoonMoving, platoonPassIllegal, platoonReqsUnmet, platoonWindowIllegal, platoonWindowsPending, type HeldCheck, type PlatoonActAction, type PlatoonEndAction, type PlatoonImpulseEndAction, type PlatoonMoveAction, type PlatoonMoveState, type PlatoonPassAction, type PlatoonWindowAction } from './platoonMove';

// Convoys (E11), by SSR.
export { CONVOY_EXIT_VC, CONVOY_EXT, CONVOY_MODULE, CONVOY_TAG, aslConvoyModule, convoyExitBest, convoyExitTally, convoyExt, convoyLeadOf, convoyLeaveReason, convoyOf, convoyParams, convoySetupIllegal, isConvoyVehicle, type ConvoyExitVcParams, type ConvoyExt, type ConvoyParams } from './convoy';
export { convoyLine, convoySegments } from './platoons';

// Vehicular smoke dispensers beyond SK4 7.5: PRC fire bars them, a counter's two dispensers (D13.1, D13.2).
import { aslVehicleSmokeModule } from './vehicleSmoke';
aslCoreModules.push(aslVehicleSmokeModule);
export { allSmokeDispensers, aslVehicleSmokeModule, prcSmokeBar } from './vehicleSmoke';
// Vehicular smoke grenades (D13.35).
import { aslVehicleSmokeGrenadesModule } from './vehicleSmokeGrenades';
aslCoreModules.push(aslVehicleSmokeGrenadesModule);
export { VEHICLE_GRENADES_EVENT, aslVehicleSmokeGrenadesModule, grenadeNeed, grenadesIllegal, type VehicleGrenadesAction, type VehicleGrenadesEvent } from './vehicleSmokeGrenades';
// Water Obstacles (B21) and the weather on the ground (E3.6, E3.72-E3.75).
import { aslWaterModule } from './water';
import { aslWinterGroundModule } from './winterGround';
aslCoreModules.push(aslWaterModule, aslWinterGroundModule);
export { DRIFT_EXT, ICE_EXT, WATER_MODULE, againstCurrent, driftDue, driftStep, type DriftChooseAction, type DriftPending, aslWaterModule, currentAt, currentSides, downstreamHexes, driftApplies, fordableRiver, iceState, isFrozen, isWaterObstacle, printedWater, riverDepth, subZero, waterAt, waterParams, waterStepIllegal, type CurrentForce, type IceState, type WaterParams } from './water';
export { PLOWED_ROADS_MODULE, aslWinterGroundModule, cushionedHe, onPlowedRoad, pavedHexside, personnelWeatherMf, plowedHexside, fireSpreadsAcross, smokeIllegalIn, vehicleWeatherMp, smokelessGround, weatherOpenGround } from './winterGround';
import { aslFordingModule } from './fording';
import { aslIceModule } from './ice';
aslCoreModules.push(aslFordingModule, aslIceModule);
export { aslFordingModule, fordingStepIllegal, fordingUnits, isFording, unportageable } from './fording';
export { aslIceModule, iceCheck } from './ice';
import { aslSecretBogModule } from './secretBog';
import { aslDriftsModule } from './drifts';
import { aslWinterCamouflageModule } from './winterCamouflage';
aslCoreModules.push(aslSecretBogModule, aslDriftsModule, aslWinterCamouflageModule);
export { SECRET_BOG_EXT, aslSecretBogModule, secretBogApplies, secretBogStep, secretBogs, secretBogText, type SecretBogRecord, type SecretBogRevealed, type SecretBogState } from './secretBog';
export { DRIFTS_EXT, DRIFTS_MODULE, DRIFT_CLEARED_EVENT, aslDriftsModule, clearDrift, crossesDrift, driftBetween, driftId, drifts, driftsAt, placedDrifts, type DriftsRecord } from './drifts';
export { WINTER_CAMO_MODULE, aslWinterCamouflageModule, mistDrm, snowfallChange, winterCamoActive } from './winterCamouflage';
import { aslExtremeWinterModule } from './extremeWinter';
aslCoreModules.push(aslExtremeWinterModule);
export { EXTREME_WINTER_EXT, EXTREME_WINTER_MODULE, aslExtremeWinterModule, extremeWinter, extremeWinterBreakdown, extremeWinterState, type ExtremeWinterImmobEvent, type ExtremeWinterState } from './extremeWinter';
export { weatherEc } from './wind';
// Motorcycles (D15).
import { aslCyclesModule } from './cycles';
aslCoreModules.push(aslCyclesModule);
export { CYCLE_REMOVED_EVENT, CYCLE_WRECK_EVENT, aslCyclesModule, cycleLoadIllegal, cycleOf, cycleRiders, isMotorcycle, isMotorcycleDef, isMotorcyclist, mountCycleIllegal, riderMfUsed, ridersSpent, type CycleAction, type CycleWreckEvent } from './cycles';
// Bicycles (D15.8).
import { aslBicyclesModule } from './bicycles';
aslCoreModules.push(aslBicyclesModule);
export { BICYCLE, BICYCLE_EVENT, aslBicyclesModule, bicycleHost, dismountBicycleIllegal, extraBicycleRiders, isBicycle, isBicyclist, mountBicycleIllegal, type BicycleAction } from './bicycles';
// DD tanks and amphibians (D16).
import { aslAmphibiansModule } from './amphibians';
aslCoreModules.push(aslAmphibiansModule);
export { DD_SCREENS, HELD_OFFBOARD, HOLD_OFFBOARD_EVENT, holdOffboardIllegal, mayHoldOffboard, type HoldOffboardAction, SCREENS_EVENT, SUNK_EVENT, afloat, aslAmphibiansModule, dropScreensIllegal, isAmphibiousNow, screensErect, waterMpLeft, waterMpRate, type DropScreensAction } from './amphibians';
// The LVT4's ramp (U.S. Vehicle Note 51).
import { aslLvt4Module } from './lvt4';
aslCoreModules.push(aslLvt4Module);
export { RAMP_OPEN, aslLvt4Module } from './lvt4';
// Russian Multi-Applicable Vehicle Note Q: Stun = Recall, no CE, no fire.
import { aslStunRecallModule } from './stunRecall';
aslCoreModules.push(aslStunRecallModule);
export { STUN_NO_FIRE, aslStunRecallModule } from './stunRecall';
// Aerosans (D17).
import { aslAerosansModule } from './aerosans';
aslCoreModules.push(aslAerosansModule);
export { AEROSAN_ANNOUNCED, TRANSPORT_SKIS_MODULE, aerosanAnnounceIllegal, railroadKind, AEROSAN_DRIFT_EVENT, AEROSAN_FACED, AEROSAN_TURN_AT, AEROSAN_WRECK_EVENT, aerosanEntry, aslAerosansModule, isAerosan, type AerosanDriftEvent, type AerosanEntry, type AerosanWreckEvent } from './aerosans';
// Pushing a motorcycle (D15.4).
import { aslCyclePushModule } from './cyclePush';
aslCoreModules.push(aslCyclePushModule);
export { CYCLE_PUSHER, CYCLE_PUSH_EVENT, aslCyclePushModule, cyclePushCost, cyclePushDrm, cyclePushIllegal, pushedCycle, type CyclePushAction, type CyclePushEvent } from './cyclePush';
// Motorcycle counter sizes: splitting, Casualty Reduction, Recombination (D15.44, D15.52, D15.53).
import { aslCycleCountersModule } from './cycleCounters';
aslCoreModules.push(aslCycleCountersModule);
export { CYCLE_MMC, CYCLE_RESIZED_EVENT, aslCycleCountersModule, cycleCounterOf, cycleSize, recombineCyclesIllegal, ridersRecombineIllegal, splitCycleIllegal, type CycleRecombineAction, type CycleResizedEvent, type CycleRidersRecombineAction, type CycleSplitAction } from './cycleCounters';
// The LVT4's Gun and vehicle Passengers (U.S. Vehicle Note 51).
import { aslLvt4CargoModule } from './lvt4Cargo';
aslCoreModules.push(aslLvt4CargoModule);
export { CARGO_EVENT, LVT_CARGO, LVT_PENDING, LVT_VEHICLE_PP, aslLvt4CargoModule, cargoIds, cargoOf, cargoPp, driveOffIllegal, driveOnIllegal, gunCargoPp, hookAboardIllegal, isCargo, loadGunIllegal, unloadGunIllegal, vehicleCargoPp, type CargoEvent, type LvtCargoAction } from './lvt4Cargo';
// A trailer as a To Hit target (ASLRB C10.41); after the overstacking module, whose stray hits it precedes.
import { aslTrailerToHitModule } from './trailerToHit';
aslCoreModules.push(aslTrailerToHitModule);
export { TRAILER_HIT_EVENT, TRAILER_IMMOB, aslTrailerToHitModule, hullFacingTo, trailerState, trailerTargetIllegal, type TrailerHitEvent } from './trailerToHit';
// Marsh (B16).
import { aslMarshModule } from './marsh';
aslCoreModules.push(aslMarshModule);
export { aslMarshModule, isMarsh, marshStepIllegal, marshWeaponIllegal } from './marsh';
// Factories (B23.74-B23.743).
import { aslFactoryModule } from './factory';
aslCoreModules.push(aslFactoryModule);
export { FACTORY, FACTORY_ENTERED, FACTORY_EXIT_EVENT, FACTORY_STAIRWELL, aslFactoryModule, entranceOpenTo, factoryBuildingHex, factoryHexside, factoryRubbled, factoryTemApplies, isFactoryHex, isVehicularEntrance, sameFactory, withinFactory } from './factory';

// Sewers by SSR (B8.1-B8.5): installed by the scenario's `sewers` SSR module, never as a core module.
export { SEWERS_MODULE, SEWER_DEST, SEWER_DEST_DECISION, SEWER_REVEAL, SEWER_REVEAL_DECISION, revealOptions, type SewerRevealAction, type SewerRevealQuestion, SEWER_EXT, SEWER_MOVE, SEWER_RANGE, aslSewersModule, emergenceDrm, hasSewer, inSewer, isDiscovered, isManholeHex, isSewerLoc, manholeOpen, sewerDestinations, sewerFireIllegal, sewerLoc, sewerMoveIllegal, sewerStacksToMove, sewerState, sewersActive, sewersParams, type EmergenceResult, type SewerDestAction, type SewerDestQuestion, type SewerMoveAction, type SewerState, type SewersParams } from './sewers';

// Chapter H Vehicle Notes (German K, O, Q; Russian J).
import { aslVehicleNotesModule } from './vehicleNotes';
aslCoreModules.push(aslVehicleNotesModule);
export { SD_SPENT, aslVehicleNotesModule, noteQCmgRefusal, remoteAamg } from './vehicleNotes';

// Infantry assisting a bogged Low Ground Pressure vehicle (Vehicle Note L).
import { aslFootUnbogModule } from './footUnbog';
aslCoreModules.push(aslFootUnbogModule);
export { FOOT_UNBOG, FOOT_UNBOG_EVENT, FOOT_UNBOG_MF, aslFootUnbogModule, footUnbogDrm, footUnbogIllegal, footUnbogNote, footUnbogTargets, type FootUnbogAction } from './footUnbog';

// Gullies, streams and the printed bridges over them (B6, B19, B20); cliffs (B11).
import { aslDepressionsModule } from './depressions';
import { aslCliffsModule } from './cliffs';
aslCoreModules.push(aslDepressionsModule, aslCliffsModule);
export { CLIFF_CROSS, CLIFF_VEHICLE, aslCliffsModule, cliffFireIllegal, isCliffHexside } from './cliffs';
// Climbing a cliff hexside (B11.4-B11.434).
import { aslClimbingModule } from './climbing';
aslCoreModules.push(aslClimbingModule);
export { CLIMB_DR_EVENT, CLIMB_EVENT, aslClimbingModule, climbCorner, climbIllegal, climbLoc, climbOf, climbOptions, climbVertex, climbingAt, cliffBetween, fallingDrm, isClimbLoc, isClimbing, type ClimbAction, type ClimbDr, type ClimbPos } from './climbing';
import { aslCrestModule } from './crest';
aslCoreModules.push(aslCrestModule);
export { CREST_DROP_EVENT, CREST_ENTRY, aslCrestModule, crestDirOf, crestDirs, crestLoc, crestLocs, crestTem, depressionGroup, frontSides, inCrest, inCrestFront, isCrestLoc, protectedSides } from './crest';
export { BENEATH, STREAM_MODULE, alongBridgeRoad, aslDepressionsModule, beneathLoc, bridgeTem, depressionExit, depressionMf, inDepression, inWetStream, isBeneathLoc, isBridgeOverDepression, isDepression, isGully, onBridge, streamDepth, vehicleDepressionMp, vehicleWaysInto, type StreamDepth, type StreamParams } from './depressions';
