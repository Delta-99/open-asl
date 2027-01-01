import type { GameState } from '@asl/engine';
import { MODULE_TAG_LIFECYCLE } from '../commercial/tags';

/**
 * How long each piece tag lives. Every tag a rules module sets must be listed here (the random self-play tests fail on
 * an unlisted one), so whoever adds a tag decides when it comes off:
 * - `playerTurn`: it belongs to one Player Turn (a fire marker, "moved", "used its smoke dispenser"). It must be gone
 *   when the next Player Turn's Rally Phase begins: the self-play tests check every turn boundary.
 * - `lasting`: it may stay across Player Turns (broken, CX until the next MPh, a Covered Arc, a wreck, scenario data).
 *   Tags keyed by a turn or phase string (`radioTurn`) are lasting: the key expires them.
 * - `cgDate`: a Campaign Game tag set in the Refit Phase for the next CG Date's setup (the Setup Area a unit is Retained
 *   in, a Gun's last Location). It outlives Player Turns and the scenario's end, and must be gone when the next date's
 *   setup ends: the campaign tests check every date boundary. Player Turn checks treat it as `lasting`.
 * A Bounding First Fire marker that nothing cleared froze vehicles for the rest of a game;
 * this list and its check exist so that cannot happen again unnoticed.
 */
export type TagLifecycle = 'playerTurn' | 'lasting' | 'cgDate';
export const TAG_LIFECYCLE: Record<string, TagLifecycle> = {
  // The tags of the historical modules installed with this build (their own rules).
  ...MODULE_TAG_LIFECYCLE,
  /** Full ASL (asl/nightPlay): a Scenario Defender's unit on a No Move counter at night (ASLRB E1.21); off when it gains Freedom of Movement, for good. */
  noMove: 'lasting',
  /** Full ASL (asl/nightCloaking): a unit beneath a Cloaking counter (ASLRB E1.4); off when the counter is removed or lost (E1.422, E1.43). */
  cloaked: 'lasting',
  /** Full ASL (asl/nightCloaking): the "?" that is a Cloaking counter (ASLRB E1.4); off with the counter, or when it is removed (E1.422). */
  cloak: 'lasting',
  /** Full ASL (asl/convoy): the Convoy a vehicle set up/entered in (ASLRB E11.1); set at setup, never removed: E11.3 holds after it leaves. */
  convoy: 'lasting',
  /** Full ASL (asl/pregameTc): a unit broken by a pre-game TC (SSR), no DM DRM in its rally; off as its side's first RPh ends. */
  pregameTc: 'lasting',
  /** Full ASL (asl/fanatic): Fanatic while in the SSR's hexes (ASLRB A10.8 by SSR); set and cleared as the unit moves. */
  fanaticHere: 'lasting',
  /** A unit's place in its entry queue's column (sk1/scenario `setQueue`, SSR "enter in the order set"); kept as it enters. */
  queuePos: 'lasting',
  /** A unit joining any one of several groups (sk1/scenario `SETUP_WITH`, a balance Hero): the setup step it waits for; off as it is placed. */
  setupWith: 'lasting',
  /** Full ASL (asl/factory): a vehicle that entered a Factory other than by a friendly Vehicular-Sized Entrance (ASLRB B23.742); off when it leaves the Factory. */
  factoryEntered: 'lasting',
  // SK1 (sk1/status T)
  broken: 'lasting',
  /** Full ASL (asl/vehicleBlaze): a vehicle caught in a terrain Blaze, keyed by the phase it was caught in (ASLRB B25.4); off when it is no longer in a Blaze, eliminated at its side's next MPh end. */
  inBlaze: 'lasting',
  /** Full ASL (asl/armoredAssault): Infantry that moved with an AFV in Armored Assault, the AFV's id; its +1 while it stays Stopped with them (ASLRB D9.31). */
  armoredAssaulted: 'playerTurn',
  /** Full ASL (asl/dash): a unit that Dashed this Player Turn, not "moved" for an aircraft's Sighting TC (ASLRB E7.3); off as the next Player Turn begins. */
  dashed: 'playerTurn',
  pinned: 'playerTurn',
  cx: 'lasting',
  cxPrev: 'playerTurn',
  dm: 'lasting',
  wounds: 'lasting',
  fire: 'playerTurn',
  malf: 'lasting',
  firedSw: 'playerTurn',
  firedSwAs: 'playerTurn',
  /** The SW a unit fired this Player Turn (SK1 4.0, ASLRB A7.351); off with `firedSw`. */
  swUsed: 'playerTurn',
  mgHelped: 'playerTurn',
  /** Full ASL (asl/vehicleMgFirers): the unit aboard that fired this vehicle MG this Player Turn (U.S. Vehicle Note E, A15.23); off as the next Player Turn begins. */
  mgFiredBy: 'playerTurn',
  /** Full ASL (asl/swSelfDestruction): weapons a unit deliberately malfunctioned this fire phase (ASLRB A9.73); off as the phase ends. */
  swMalfed: 'playerTurn',
  /** Full ASL (asl/dismantled): a dismantled weapon (ASLRB A9.8); off when reassembled. */
  dismantled: 'lasting',
  /** Full ASL (asl/disruption): Disrupted (ASLRB A19.12), with `broken`; off when rallied, or when the unit surrenders or dies. */
  disrupted: 'lasting',
  /** Full ASL (asl/fanatic): Fanatic by SSR (ASLRB A10.8), for the rest of the game. */
  fanatic: 'lasting',
  /** Full ASL (asl/heroes): a leader made heroic by Heat of Battle (ASLRB A15.21), for the rest of the game. */
  heroic: 'lasting',
  /** Full ASL (asl/heroes): a hero used a SW this phase, so his inherent FP is forfeit in it (ASLRB A15.23); off as the phase ends. */
  heroSw: 'playerTurn',
  /** Full ASL (asl/heroes): the Game Turn a hero fired this Gun > 82mm, once per Game Turn (ASLRB A15.23); keyed by the turn. */
  heroGun: 'lasting',
  /** Full ASL (asl/smcGuns): the crew-served Gun a second SMC fired with its SMC possessor this phase, which he may fire again with him (ASLRB A21.13); off as the phase ends. */
  gunHelped: 'playerTurn',
  /** Full ASL (asl/smcGuns): a mortar a lone SMC fired as a light mortar, a SW: no Intensive Fire or shot as a hero (ASLRB C5.6, A21.13, C9.2); off as a phase ends once its fire counter is off. */
  firedLight: 'playerTurn',
  // Full ASL (asl/rcl): the RCL two SMC fired without penalty (ASLRB C12.21); off at the CCPh end.
  rclPair: 'playerTurn',
  /** Full ASL (asl/humanWave): a Human Wave participant ('active' a HW Unit, 'ended' no longer one; ASLRB A25.23, A25.234); its +1 Morale and Lax last the Player Turn, off as its CCPh ends. */
  humanWave: 'playerTurn',
  /** Full ASL (asl/humanWave): the Range counter (ASLRB A25.2321); off when the unit takes its range to the HW Hex Grain back down, or as the MPh ends. */
  hwRange: 'playerTurn',
  /** Full ASL (asl/wagons): a wagon's Gallop this MPh, holding the hex of its latest Wreck Check (ASLRB D12.4); off as the MPh ends. */
  wagonGallop: 'playerTurn',
  /** Full ASL (asl/cavalry): the Horse a mounted unit Rides (ASLRB A13.1); off when it dismounts, Bails Out or leaves its Horse's Location. */
  'cav.horse': 'lasting',
  /** Full ASL (asl/cavalry): a Horse that moved or was dismounted this MPh, holding its MF used (ASLRB A13.31); off as the MPh ends. */
  horseMoved: 'playerTurn',
  /** Full ASL (asl/cavalry): a Horse's Gallop this MPh, the MF it adds (ASLRB A13.36); off as the MPh ends. */
  cavGallop: 'playerTurn',
  /** Full ASL (asl/cavalryWave): a Cavalry Wave participant ('active', then 'ended'; ASLRB A13.62); off as the MPh ends. */
  cavWave: 'playerTurn',
  /** Full ASL (asl/cavalryHorses): Cavalry and horses left straddling a hexside in Bypass (ASLRB D.2); off when they leave it. */
  cavBypass: 'lasting',
  /** Full ASL (asl/cavalryHorses): the units that tried to capture this Horse (ASLRB A13.7, A4.44); off at the end of the RPh/MPh. */
  cavCaptureTried: 'playerTurn',
  /** Full ASL (asl/cavalry): a unit that dismounted this Player Turn, barred from Assault Movement (ASLRB A13.5); off as the next Player Turn begins. */
  cavDismounted: 'playerTurn',
  /** Full ASL (asl/cavalryCharge): a unit that declared a Charge this MPh (ASLRB A13.61): no AFPh attack; off when the next Player Turn begins. */
  charged: 'playerTurn',
  /** Full ASL (asl/berserk): berserk (ASLRB A15.4); off when it returns to normal (A15.46, A15.431, A20.4). */
  berserk: 'lasting',
  /** Full ASL (asl/charge): a berserk unit's charge this MPh (ASLRB A15.43, A15.431); set as its MPh starts or it goes berserk moving, off as the MPh ends. */
  charging: 'playerTurn',
  /** Full ASL (asl/wounds): the MMC carrying this wounded man (ASLRB A17.2); off as the MPh ends or the pair parts. */
  carriedBy: 'playerTurn',
  /** Full ASL (asl/stealth): Stealthy by SSR (ASLRB A11.17), for the rest of the game. */
  stealthy: 'lasting',
  /** Full ASL (asl/stealth): Lax by SSR (ASLRB A11.18), for the rest of the game. */
  lax: 'lasting',
  /** Full ASL (asl/nationality): a Gurkha unit by SSR (ASLRB A25.43), for the rest of the game, through Replacement. */
  gurkha: 'lasting',
  /** Full ASL (asl/nationality): an ANZAC unit by SSR (ASLRB A25.44), for the rest of the game, through Replacement. */
  anzac: 'lasting',
  /** Full ASL (asl/streetFighting): the Location a Street Fighter advanced from (ASLRB A11.8); off when it returns, or as the CCPh ends. */
  streetFrom: 'playerTurn',
  /** Full ASL (asl/fieldOfFire): a MMG/HMG's fixed Covered Arc for the phase, to the DFPh's end with a pinned operator (ASLRB A9.21). */
  mgCa: 'playerTurn',
  ownFpForfeit: 'playerTurn',
  /** The FT or DC a unit used this Player Turn (ASLRB A22.3); off as the CCPh ends. */
  ftDcUsed: 'playerTurn',
  /** Full ASL (asl/molotov): a unit made a MOL Check this phase, so it uses no other SW in it (ASLRB A22.611); off as the phase ends. */
  molUsed: 'playerTurn',
  /** Full ASL (asl/molotov): a unit made a MOL Check in Defensive First Fire, so none in Final Fire (ASLRB A22.611); off as the DFPh ends. */
  molDff: 'playerTurn',
  rofFired: 'playerTurn',
  swDestroyed: 'playerTurn',
  moved: 'playerTurn',
  /** A MMG/HMG Recovered where it lay this MPh (sk1/status T.recoveredHere); off with `moved` as the CCPh ends. */
  recoveredHere: 'playerTurn',
  pinnedThisTurn: 'playerTurn',
  // A leader relieved of command by SSR (LMA5 SSR 4): Pinned for the rest of the game.
  relieved: 'lasting',
  rallyTried: 'playerTurn',
  rphAction: 'playerTurn',
  dmRemove: 'playerTurn',
  repairTried: 'playerTurn',
  // A weapon repaired once (the repair-number SSR): later malfunctions repair on its second number. Kept for the game.
  repairedOnce: 'lasting',
  recoveredPhase: 'lasting',
  advancedInto: 'playerTurn',
  /** Full ASL (asl/crest): the hex and hexside a unit advanced across into a hex holding enemy Crest status units (ASLRB B20.94); off as the next Player Turn begins. */
  crestEntry: 'playerTurn',
  advanced: 'playerTurn',
  stackedOn: 'lasting',
  portaged: 'playerTurn',
  lastHex: 'playerTurn',
  /** Full ASL: the entrenchment an eliminated unit stood beneath, for the weapons it drops (ASLRB B27.13). */
  lastEnt: 'playerTurn',
  lastWire: 'playerTurn',
  /** Full ASL: the vehicle an eliminated Passenger rode in, where its SW stay (ASLRB D6.31); only on eliminated pieces. */
  lastAboard: 'playerTurn',
  /** Full ASL (asl/passengers): the MP a vehicle keeps this MPh after Infantry boarded it (ASLRB D6.4); off as the MPh ends. */
  boardMp: 'playerTurn',
  /** Full ASL (asl/passengers): the MF a Passenger spent this MPh before it boarded, counted if it unloads in the same MPh (ASLRB D6.5); off as the MPh ends. */
  boardMf: 'playerTurn',
  /** Full ASL (asl/passengers): MF an unloaded unit has spent while it may still move on (ASLRB D6.5); off when it or another unit moves, or as the MPh ends. */
  unloadMf: 'playerTurn',
  // D2.36, D6.5: PRC out of a vehicle in Bypass, at its CAFP until the First Fire at that expenditure is resolved.
  vbmPrc: 'playerTurn',
  /** Full ASL (asl/passengers): the vehicle a unit unloaded from this MPh (ASLRB D6.5); off as the MPh ends. */
  unloadedFrom: 'playerTurn',
  /** Full ASL: whether the enemy was told which counter an eliminated unit was (ASLRB A12.16). */
  elimShown: 'lasting',
  /** Full ASL: Wall Advantage claimed, with the Location it was claimed in (ASLRB B9.32; lost on leaving it, B9.41). */
  wa: 'lasting',
  secretSw: 'lasting',
  prepared: 'lasting',
  // Scenario setup and entry
  force: 'lasting',
  entryTurn: 'lasting',
  entryEdge: 'lasting',
  entryFrom: 'lasting',
  entryRoll: 'lasting',
  entryHexes: 'lasting',
  entryMfSpent: 'lasting',
  /** The map hexes a reinforcement appears on (its card): set at creation, cleared when it is set up on one (ASLRB A2.51). */
  appearHexes: 'lasting',
  // SK2 (sk2/status T2)
  ca: 'lasting',
  emplaced: 'lasting',
  hip: 'lasting',
  hipCrew: 'lasting',
  /** The phase key of a unit's last Panzerfaust check (SK4 4.4.2): compared on use, so it may stay. */
  pfTried: 'lasting',
  acq: 'lasting',
  acqHex: 'lasting',
  acqUnits: 'lasting',
  acqLevel: 'lasting',
  ammoOut: 'lasting',
  intensive: 'playerTurn',
  caLocked: 'playerTurn',
  caTurned: 'playerTurn',
  // S66 SSR 2: a weapon that entered disassembled (off once assembled), and the fire phase it was assembled in.
  disassembled: 'lasting',
  assembledIn: 'playerTurn',
  manhandled: 'playerTurn',
  hazardous: 'playerTurn',
  /** Full ASL: a weapon possessed while its holder spent MF this MPh (ASLRB A4.41): may not fire in the AFPh. */
  mfHeld: 'playerTurn',
  /** Full ASL: designated an Opportunity Firer this Player Turn (ASLRB A7.25), with the SW and Guns it held; off at the AFPh end (A3.5). */
  oppFirer: 'playerTurn',
  /** Full ASL: failed its Infantry OVR NTC (ASLRB A4.15, A10.1): no more movement or action that phase; cleared at the MPh end. */
  ovrFailed: 'playerTurn',
  /** Full ASL (asl/vehicleOvr): the vehicle made an Overrun this MPh (ASLRB D7.13, D7.14): its weapons fire only in another Overrun this MPh; off as the MPh ends. */
  ovrUsed: 'playerTurn',
  firedNonSmoke: 'playerTurn',
  /** Full ASL (asl/ovrReaction): the CC counter on a unit, its SW and Guns after a CC Reaction Fire the vehicle survived (ASLRB D7.21): no Non-CC Reaction Fire; off as the Player Turn ends. */
  ccRf: 'playerTurn',
  /** Full ASL (asl/ovrPrevention): the "No Fire" counter on a Gun after its C5.64 OVR Prevention shot: no more fire this Player Turn; off as the Player Turn ends. */
  noFire: 'playerTurn',
  /** `paatc_<vehicle>` (sk3/paatc): passed a PAATC against that AFV this Player Turn (SK4 3.3.4; ASLRB A12.41, D7.21); off at the CCPh end. */
  paatc: 'playerTurn',
  // SK3 (sk3/status T3)
  vca: 'lasting',
  ce: 'lasting',
  motion: 'lasting',
  /** Full ASL (asl/reverse): in Motion while reversing, Reverse Motion (ASLRB D2.24); off with `motion`. */
  reverseMotion: 'lasting',
  // Full ASL VBM: the vehicle's Bypass position (ASLRB D2.32, D2.34), kept on its wreck (D2.31); off when it leaves the hex.
  vbm: 'lasting',
  /** Full ASL (asl/vbmFire): a turret CMG's or the vehicle's IFE/Canister last IFT attack from Bypass (ASLRB D2.321 EXC); stale once it moves or turns. */
  vbmLastFired: 'lasting',
  movingTarget: 'lasting',
  bog: 'lasting',
  immob: 'lasting',
  dugIn: 'lasting',
  /** Full ASL (asl/hdManeuver): the HD counter's Crest Line hexsides (ASLRB D4.221); off when the vehicle turns, starts, goes into Motion or leaves its hex. */
  hdCrest: 'lasting',
  /** Full ASL (asl/schuerzen): its Schuerzen are lost for the rest of the game (ASLRB D11.22). */
  szLost: 'lasting',
  shock: 'lasting',
  stun: 'lasting',
  stunRecall: 'lasting',
  recall: 'lasting',
  wreck: 'lasting',
  /** Full ASL (asl/vehicleKills): a burning wreck (ASLRB C7.6, A9.61, B25.14); gone with the wreck. */
  burning: 'lasting',
  /** Full ASL (asl/wreckBlaze): the Player Turn a wreck began burning, for its Spreading Fire (ASLRB B25.6); gone with the wreck. */
  burningSince: 'lasting',
  /** Full ASL (asl/vehicleKills): the crew failed its Immobilization TC and left the vehicle (ASLRB D5.5, D5.41); never cleared (re-entry, D5.42, is not built). */
  abandoned: 'lasting',
  /** Full ASL (asl/vehicleKills): an Immobilization TC is due once the attack has resolved (ASLRB D5.5); set and cleared within one action. */
  immobTcDue: 'playerTurn',
  /** Full ASL (asl/vehicleKills): a crew out of its vehicle this phase, in Hazardous Movement (ASLRB D5.5, D5.6); off as the phase ends or when pinned. */
  bailedOut: 'playerTurn',
  /** Full ASL (asl/immobileBow): the phase a vehicle became Immobile, for its bow weapons' own-hex fire (ASLRB D8.5); off at that phase's end. */
  immobilePhase: 'playerTurn',
  // A Placed DC's record (SK4 4.3; sk1/movement): set on placement, kept on the counter until its AFPh attack uses it up.
  dcPlaced: 'lasting',
  dcPlacer: 'lasting',
  dcCx: 'lasting',
  /** Full ASL (asl/encirclement): the DC's placer was Encircled when he placed it (ASLRB A7.7); gone with the DC. */
  dcEnc: 'lasting',
  dcX: 'lasting',
  dcVehicle: 'lasting',
  dcFrom: 'lasting',
  dcVca: 'lasting',
  /** Full ASL (asl/dcSet): a Set DC, its Set side up (ASLRB A23.7); with its record until the DC is gone (detonated, cleared, destroyed). */
  dcSet: 'lasting',
  /** Full ASL (asl/dcSet): a hidden Set DC not yet revealed (ASLRB A23.72), seen by its owner only; off with its reveal. */
  dcSetHidden: 'lasting',
  /** The phase a vehicle changed CE/BU in, once per phase (SK4 3.7; ASLRB D5.33); cleared when the next Player Turn begins. */
  ceChanged: 'playerTurn',
  smokeUsed: 'playerTurn',
  /** Full ASL (asl/vehicleNotes): its once-per-scenario smoke dischargers have been used (Russian Vehicle Note J). */
  sdSpent: 'lasting',
  /** Full ASL (asl/footUnbog): Infantry assisted its unbogging (Vehicle Note L); spent by its next Bog Removal DR, else off at the MPh's end. */
  footUnbog: 'playerTurn',
  maDisabled: 'lasting',
  lowAmmo: 'lasting',
  bff: 'playerTurn',
  bffRof: 'playerTurn',
  mgDisabled: 'lasting',
  /** Full ASL (asl/vehicularFt): a vehicular FT's Case A for the To Kill DR it is making (ASLRB C7.344); off once resolved. */
  ftCaseA: 'playerTurn',
  stalled: 'playerTurn',
  mpTrail: 'playerTurn',
  motionTried: 'playerTurn',
  radioOk: 'lasting',
  /** Full ASL (asl/platoons): a lone or breaking-off radioless AFV's NTC this MPh, 'passed' or 'failed' (ASLRB D14.23); off at the end of the Player Turn. */
  radiolessNtc: 'playerTurn',
  radioTurn: 'lasting',
  // Campaign Game (campaign/campaign.ts)
  tcaTurnPhase: 'playerTurn',
  maFiredPhase: 'playerTurn',
  rmgFiredPhase: 'playerTurn',
  tcaTurnSpines: 'playerTurn',
  tcaTurnPaid: 'playerTurn',
  vcaTurnPhase: 'playerTurn',
  vcaTurnSpines: 'playerTurn',
  vcaTurnPaid: 'playerTurn',
  // SK4 (sk4/status T4)
  concealed: 'lasting',
  /** Full ASL (asl/concealment): a 5/8" Dummy stack's claim, vehicle or Emplaced Gun (ASLRB A12.11), on its "?" pieces from setup; gone with them. */
  czClaim: 'lasting',
  /** Full ASL (asl/concealment): the Covered Arc a 5/8" Dummy stack was placed with (Q&A to A2.9, A12.3 & C3.2), on its "?" pieces; gone with them. */
  czCa: 'lasting',
  /** Full ASL (asl/inspection): the unit its owner put on top of its stack (ASLRB A12.16); the stack's highest number is its top counter. */
  onTop: 'lasting',
  dcVsConcealed: 'playerTurn',
  // Full ASL (asl/fortified): a Placed DC declared as a Breach attempt, gone with the DC in the AFPh.
  dcBreach: 'playerTurn',
  // Full ASL (asl/pillboxes): where the placer of a DC Placed against a pillbox stood (ASLRB B30.31), gone with the DC in the AFPh.
  pbDcFrom: 'playerTurn',
  // Full ASL (asl/fire): Task Indicator for the Player Turn (ASLRB B24.7: Flame clearance; no fire, movement or advance).
  ti: 'playerTurn',
  // Full ASL (asl/fire): the Location and the Flames a unit has fought there this Player Turn (ASLRB B24.72); off at the CCPh end.
  flameClear: 'playerTurn',
  // Full ASL (asl/fire): Labor Status (ASLRB B24.8): { task, drm } until the Task is achieved or the unit leaves the Location.
  labor: 'lasting',
  hipFired: 'playerTurn',
  banzai: 'playerTurn',
  recombined: 'lasting',
  deployedFrom: 'lasting',
  /** Full ASL (asl/deploy): the setup group a squad deployed at setup counts against (ASLRB A2.9's 10%); setup data. */
  deployedAt: 'lasting',
  /** Full ASL (asl/prisoners): a prisoner (ASLRB A20.5); off when it escapes, is freed, rearms or is eliminated. */
  prisoner: 'lasting',
  /** Full ASL (asl/prisoners): the counter an Unarmed unit was (ASLRB A20.5, A20.551); off when it rearms. */
  wasDef: 'lasting',
  /**
   * Full ASL (asl/victory): the side a Gun was captured from (ASLRB A26.222); set by the enemy Recovery that changes its
   * side, off when its owner Recovers it back or it is eliminated.
   */
  capturedFrom: 'lasting',
  /** Full ASL (asl/prisoners): the side that abandoned this prisoner (ASLRB A20.53); off when it rearms. */
  abandonedBy: 'lasting',
  /** Full ASL (asl/guards): a prisoner in the act of escape (ASLRB A20.4, A20.55); off as the CCPh ends. */
  escaping: 'playerTurn',
  /** Full ASL (asl/guards): an Unarmed unit that spent all its MF this MPh (ASLRB A20.552); off as the MPh ends. */
  scroungeReady: 'playerTurn',
  /** Full ASL (asl/escape): a prisoner set in its Guard's Location to try to escape (ASLRB A20.55); off as the CCPh ends. */
  escapeFrom: 'playerTurn',
  /** Full ASL (asl/oba): the phase in which an Observer used a radio or Field Phone (ASLRB C1.6); off as the next Player Turn begins. */
  obaUsed: 'playerTurn',
  /** Full ASL (asl/limber): a limbered Gun (ASLRB C10.2); off when it is unlimbered. */
  limbered: 'lasting',
  /** Full ASL (asl/limber): a Gun and its crew (un)limbered this Player Turn, so neither fires (ASLRB C10.21); off at the CCPh end. */
  limberTurn: 'playerTurn',
  /** Full ASL (asl/towing): a Gun in tow, lying in its vehicle (ASLRB C10.1); off when unhooked or eliminated. */
  inTow: 'lasting',
  /** Full ASL (asl/towing): a declared hook-up or unhooking waiting for the DEFENDER's fire (ASLRB D5.43); resolved before the mover goes on, the MPh end clears a leftover. */
  towHook: 'playerTurn',
  towUnhook: 'playerTurn',
  /** Full ASL (asl/towing): the MF a unit has spent this MPh (ASLRB C10.11: "> half its MF allotment"); off at the MPh end. */
  mphMf: 'playerTurn',
  /** Full ASL (asl/towing): whether the Gun's pushers could push it another hex this MPh (ASLRB C10.31); off at the MPh end. */
  pushOn: 'playerTurn',
  /** Full ASL (asl/towing): a Gun unhooked this Player Turn may not be pushed (ASLRB C10.3); off at the CCPh end. */
  unhooked: 'playerTurn',
  /** Full ASL (asl/towing): the vehicle carrying the Gun en portee (ASLRB C10.5), and whether its CA is the rear VCA (C10.53); off when it is unloaded. */
  portee: 'lasting',
  porteeRear: 'lasting',
  /** Full ASL (asl/towing): a crew's declared portee (un)loading, finished with its move (ASLRB C10.51); the MPh end clears a leftover. */
  porteeTry: 'playerTurn',
  /** Full ASL (asl/towing): a vehicle whose crew abandoned it this Player Turn may not be entered (ASLRB D5.42); off at the CCPh end. */
  abandonedTurn: 'playerTurn',
  /** Full ASL (asl/unprotectedCrew): a vehicle's crew broken inside it (ASLRB D5.311); off when it routs out at its next RtPh. */
  crewBroken: 'lasting',
  /** Full ASL (asl/crewCarryover): a crew counter carrying its Abandoned vehicle's Stun "+1" (ASLRB D5.34); off when it re-crews. */
  stunPlus1: 'lasting',
  /** Full ASL (asl/crewCarryover): the Recalled vehicle this crew Abandoned and may not re-crew (ASLRB D5.341), for good. */
  noRecrew: 'lasting',
  /** Full ASL (asl/scrounge): a wreck or Abandoned vehicle once scrounged (ASLRB D10.5), for good. */
  scrounged: 'lasting',
  /** Full ASL (asl/vehicleDisabled): the vehicle weapons under a Disabled counter (ASLRB D5.41, D10.5), for good. */
  wpnDisabled: 'lasting',
  /** Full ASL (asl/halftracks): on an armored halftrack, its Passengers beneath a BU counter; on a Passenger, its own BU counter after a pin (ASLRB D6.62, D5.33, A7.821); off when its Passengers next become CE, or the unit leaves the vehicle. */
  paxBu: 'lasting',
  /** Full ASL (asl/halftracks): the phase key in which an armored halftrack's Passengers last changed CE/BU (ASLRB D5.33); the key expires it. */
  paxCeChanged: 'lasting',
  /** Full ASL (asl/removal): on a SW, the vehicle and weapon it was Removed from (ASLRB D6.631); off when a crew carries it back in (the SW is then gone). */
  removedFrom: 'lasting',
  /** Full ASL (asl/removal): the inherent SW kinds Removed from a vehicle (ASLRB D6.631, U.S. Note Z); off when carried back in. */
  carriedRemoved: 'lasting',
  /** Full ASL (asl/inherentSw): on a SW, the vehicle whose inherent SW it is in counter form (U.S. Vehicle Note Z); the SW goes at the phase's end. */
  inherentForm: 'playerTurn',
  /** Full ASL (asl/inherentSw): on a vehicle, the counter its inherent SW is in (U.S. Vehicle Note Z); off at the phase's end, back to inherent. */
  inherentFormSw: 'playerTurn',
  /** Full ASL (asl/inherentSw): what the Inherent crew fired this Player Turn, its inherent SW or normal armament (U.S. Vehicle Note Z); off as the next Player Turn begins. */
  inherentSwFired: 'playerTurn',
  /** Full ASL (asl/inherentSw): the vehicle's inherent SW malfunctioned in counter form; off when its crew repairs it in a RPh (A9.72), or a repair dr 6 eliminates it. */
  carriedMalf: 'lasting',
  /** Full ASL (asl/trailerToHit): on a vehicle, its trailer immobilized or destroyed (ASLRB C10.41); off when it disconnects the trailer or is wrecked. */
  trailerImmobilized: 'lasting',
  /** Full ASL (asl/carriers): a Carrier HS, or a squad Carrier HS formed (ASLRB D6.82); its identity, for good. */
  carrierHs: 'lasting',
  /** Full ASL (asl/riders): the phase key in which a Rider Bailed Out (ASLRB D6.24), for its +1 AFV TEM that phase; off at the next phase's end and at the next Player Turn. */
  riderBailOut: 'playerTurn',
  /** Full ASL (asl/riders): on an AFV with Riders, its turret's offset from its VCA (ASLRB D6.21), to see a TCA change; off when it has no Riders. */
  riderTca: 'lasting',
  /** Full ASL (asl/bicycles): the bicycle a unit rides (ASLRB D15.8); off when it dismounts, breaks or lets the bicycle go. */
  bicycle: 'lasting',
  /** Full ASL (asl/amphibians): a DD tank's screens 'dropped' or 'worthless' (ASLRB D16.1, D16.11); absent = erect. Never raised again. */
  ddScreens: 'lasting',
  /** Full ASL (asl/amphibians): a DD tank or unarmored amphibian kept offboard at setup (ASLRB D16.8); off once on the map. */
  heldOffboard: 'lasting',
  /** Full ASL (asl/lvt4): the LVT4 (un)loaded Passengers this MPh (U.S. Vehicle Note 51); off when the MPh ends. */
  rampOpen: 'playerTurn',
  /** Full ASL (asl/stunRecall): a Note Q vehicle once Stunned may never go CE or fire (Russian Vehicle Note Q). */
  stunNoFire: 'lasting',
  /** Full ASL (asl/aerosans): the MP spent when an Aerosan's next VCA change opened (ASLRB D17.25); off as the MPh ends. */
  aerosanTurnAt: 'playerTurn',
  /** Full ASL (asl/aerosans): an Aerosan made its one-hexspine change outside its MPh (ASLRB D17.25); off as the phase ends. */
  aerosanFaced: 'playerTurn',
  /** Full ASL (asl/aerosans): the VCA an Aerosan announced for its next entry (ASLRB D17.25); off with the entry or as the MPh ends. */
  aerosanAnnounced: 'playerTurn',
  /** Full ASL (asl/cyclePush): the lead unit of the stack pushing a motorcycle this MPh (ASLRB D15.4); off as the MPh ends. */
  cyclePushedBy: 'playerTurn',
  /** Full ASL (asl/cycleCounters): the MMC Riding a motorcycle as of the last action (ASLRB D15.53); kept while it rides. */
  cycleMmc: 'lasting',
  /** Full ASL (asl/lvt4Cargo): the LVT4 a Gun or vehicle is aboard (U.S. Vehicle Note 51); off when it leaves it. */
  lvtCargo: 'lasting',
  /** Full ASL (asl/lvt4Cargo): a Gun (un)loading onto/from this LVT4 awaiting the DEFENDER's fire (D5.43); off once resolved in the step. */
  lvtGunPending: 'playerTurn',
  /** Full ASL (asl/lvt4Cargo): a vehicle aboard an LVT4 (un)hooking a Gun there awaiting the DEFENDER's fire (C10.11, D5.43); off once resolved in the step. */
  lvtHookPending: 'playerTurn',
  /** Full ASL (asl/aerosans): the colored die of an Aerosan's Drift crossing, its Wreck Check dr; gone within the step. */
  aerosanDriftDr: 'playerTurn',
  /** sk3/snCc: the phase key of the CCPh in which the AFV (full ASL: or its escort) was attacked in CC (SK4 CC sidebar; ASLRB A11.622); off when the CCPh ends. */
  cdwsArmed: 'playerTurn',
  /** sk3/snCc: the phase key of the CCPh in which the AFV fired its sN (SK4 CC sidebar; ASLRB A11.622); off when the CCPh ends. */
  cdwsFired: 'playerTurn',
  /** Full ASL (asl/scrounge): the nationality that uses this scrounged LMG without Captured Use penalties (ASLRB D10.52). */
  noCapturedPenalty: 'lasting',
  /** Full ASL (asl/vehicleCapture): a vehicle's Temporary Driver or crew (ASLRB A21.21, A21.22), until that crew leaves it. */
  tempCrew: 'lasting',
  /** Full ASL (asl/towing): a crew entering an Abandoned vehicle (ASLRB D5.42), finished with its move; the MPh end clears a leftover. */
  reenter: 'playerTurn',
  /** Full ASL (asl/towing): a crew counter that became its vehicle's Inherent crew (ASLRB D5.42); out of play. */
  crewedVehicle: 'lasting',
  /**
   * Full ASL (asl/armorLeaders): an Inexperienced Crew (ASLRB D3.45), on its vehicle or its crew counter, set by SSR as the game
   * is created; never removed from the crew, it passes between the two as the crew leaves or re-crews a vehicle.
   */
  inexpCrew: 'lasting',
  /** Full ASL (asl/passengerRecovery): on a SW lying in a vehicle, the Passengers that tried to Recover it this MPh (ASLRB D6.31, A4.44); cleared at the MPh's end. */
  paxRecoverTried: 'playerTurn',
  /** Full ASL (asl/opObserver): the leader counter the OP tank's Observer took on leaving it; off when he re-enters (ASLRB H1.461). */
  opObsOut: 'lasting',
  /** Full ASL (asl/oba): an OP tank's extra radio, its tank's id; kept while it is out of counter form (ASLRB H1.464). */
  opExtraRadio: 'lasting',
  /** Full ASL (asl/opObserver): the OP tank's Observer Stunned by a hit on the CE tank; off at the CCPh end (ASLRB H1.461, D5.34). */
  opObsStun: 'playerTurn',
  /** Full ASL (asl/opObserver): the OP tank's Observer was Stunned while CE, a wounded leader if he leaves (ASLRB H1.461). */
  opObsWounded: 'lasting',
  /** Full ASL (asl/opObserver): on the Observer's counter while he is back inside his OP tank, out of play (ASLRB H1.461). */
  opObserverOf: 'lasting',
  /** Full ASL (asl/carrierAa): the AA counter on a Carrier A, its BMG MA repositioned as an AAMG (British Vehicle Note 64); off when repositioned back at the end of a friendly fire phase. */
  aamgRemounted: 'lasting',
};

/** A tag's lifecycle; per-weapon variants such as `repairTried_ma` take their stem's. Undefined when unlisted. */
export function tagLifecycle(key: string): TagLifecycle | undefined {
  return TAG_LIFECYCLE[key] ?? TAG_LIFECYCLE[key.split('_')[0]!];
}

/** Tags on pieces still in play that no lifecycle lists: each must be added to `TAG_LIFECYCLE`. */
export function unlistedTags(state: GameState): string[] {
  const out = new Set<string>();
  for (const p of Object.values(state.pieces)) for (const k of Object.keys(p.tags)) if (!tagLifecycle(k)) out.add(k);
  return [...out].sort();
}

/** CG Date tags still on pieces in play: "<piece> <tag>=<value>", empty once a CG Date's setup is over. */
export function cgDateLeftovers(state: GameState): string[] {
  const out: string[] = [];
  for (const p of Object.values(state.pieces)) {
    if (p.loc.kind === 'eliminated') continue;
    for (const [k, v] of Object.entries(p.tags)) if (tagLifecycle(k) === 'cgDate') out.push(`${p.id} ${k}=${JSON.stringify(v)}`);
  }
  return out.sort();
}

/** Player Turn tags still on pieces in play: "<piece> <tag>=<value>", empty when the turn has been cleaned up. */
export function playerTurnLeftovers(state: GameState): string[] {
  const out: string[] = [];
  for (const p of Object.values(state.pieces)) {
    if (p.loc.kind === 'eliminated') continue;
    for (const [k, v] of Object.entries(p.tags)) {
      // A relieved leader's Pin lasts the rest of the game (LMA5 SSR 4), not the Player Turn.
      if (k === 'pinned' && p.tags['relieved'] !== undefined) continue;
      if (tagLifecycle(k) === 'playerTurn') out.push(`${p.id} ${k}=${JSON.stringify(v)}`);
    }
  }
  return out.sort();
}
