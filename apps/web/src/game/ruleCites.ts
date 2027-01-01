import type { QueryEnv } from '@asl/engine';
import { statics } from '@asl/rules';

/*
 * Rule numbers that player text cites by ruleset: the Starter Kit rule in a Starter Kit game, the ASLRB rule in a full
 * ASL game. A message takes the number as `{rule}`, so its Starter Kit wording stays exactly as it was.
 */
const CITES = {
  /** A smoke dispenser is used once per Player Turn, in the MPh only (SK4 7.5; ASLRB D13.2). */
  smokeUse: ['SK4 7.5', 'ASLRB D13.2'],
  /** A smoke dispenser's Usage DR: ≤ its number, +1 BU, 1 MP when fired, none for a miss (ASLRB D13.2, D13.3). */
  smokeFire: ['SK4 7.5', 'ASLRB D13.2, D13.3'],
  /** A Smoke Mortar: 1-3 hexes, in LOS and TCA (ASLRB D13.32). */
  smokeMortar: ['SK4 7.5', 'ASLRB D13.32'],
  /** A Smoke Mortar's Usage DR: +1 BU, +2 moving, the Hindrance on the way, Case A for a TCA change (ASLRB D13.3, D13.32). */
  smokeMortarFire: ['SK4 7.5', 'ASLRB D13.3, D13.32'],
  /** Vehicular smoke grenades (full ASL only): a vehicle with a MA, dr ≤ 2 CE, 1 BU OT or unarmored (ASLRB D13.35). */
  vehicleGrenades: ['ASLRB D13.35', 'ASLRB D13.35'],
  /** A vehicle's MGs: BMG in the VCA, CMG in the TCA, AAMG only CE; the CA change paid once (ASLRB D1.81-.83, D3.51). */
  vehicleMgs: ['SK4 7.8', 'ASLRB D1.81-.83, D3.51'],
  /** A vehicle's Inherent FT (full ASL only): alone, by its mount's arc, Case A on the IFT, never halved for Bounding Fire. */
  vehicleFt: ['ASLRB D1.8, D3.6, D3.31', 'ASLRB D1.8, D3.6, D3.31'],
  /** The PF check: a final dr 1-3, and the shots a side may take (ASLRB C13.31). */
  pfCheck: ['SK4 4.4.2', 'ASLRB C13.31'],
  /** IFE fired again in Final Fire by a Gun marked First Fire: adjacent, as Area Fire (ASLRB A8.4, C2.29). */
  ifeFinal: ['SK4 3.3.3, 6.8', 'ASLRB A8.4, C2.29'],
  /** A Gun marked First Fire fires again only as Intensive Fire (ASLRB A8.41, C5.6). */
  gunAgainIntensive: ['SK4 3.3.3', 'ASLRB A8.41, C5.6'],
  /** IFE as FPF: like a MG, its crew then takes a NMC (ASLRB A8.31, C2.29). */
  ifeFpf: ['SK4 3.3.1, 6.8', 'ASLRB A8.31, C2.29'],
  /**
   * A HS's, crew's or SMC's SW under its holder's First Fire marker in Final Fire (SK4 3.3.3). Full ASL marks the SW apart
   * (ASLRB A8.1, A8.4: an unfired SW is "still eligible to fire"), so there only a Gun's own marker greys it.
   */
  swHolderFirstFire: ['SK4 3.3.3', 'ASLRB A8.1, A8.4'],
  /** IFE as Subsequent First Fire: like a MG, Sustained Fire (ASLRB A8.3, C2.29). */
  ifeSff: ['SK4 6.8', 'ASLRB A8.3, C2.29'],
  /** Ending in Motion with MP left, short of the MP to enter the hex the vehicle wishes to enter (ASLRB D2.4). */
  endShortOf: ['SK4 3.3.2', 'ASLRB D2.4'],
  /** Vehicular Bypass (full ASL only): along a woods/building hexside, no Bog, no obstacle TEM, VCA changes at the CAFP. */
  vbm: ['ASLRB D2.3, D2.33, D2.38', 'ASLRB D2.3, D2.33, D2.38'],
  /** Setting up in Bypass (full ASL only, Q&A to A2.9 & D2.34). */
  vbmSetup: ['ASLRB D2.3, D2.34', 'ASLRB D2.3, D2.34'],
  /** Armored Assault (full ASL only): Infantry beneath an AFV move with it (ASLRB D9.31). */
  armoredAssault: ['ASLRB D9.31', 'ASLRB D9.31'],
  /** Underbelly Hits (full ASL only): at an AFV crossing a wall/bocage, LOS to a vertex the ATTACKER chooses (ASLRB D4.3). */
  underbelly: ['ASLRB D4.3', 'ASLRB D4.3'],
  /** Pushing a wreck aside (full ASL only): half the MP allotment in its Location, removed at the MPh end (ASLRB D10.42). */
  wreckPush: ['ASLRB D10.42', 'ASLRB D10.42'],
  /** Assisting a Bog Removal (full ASL only): all MP in Delay, -1 colored dr, both TI (ASLRB D8.3). */
  bogAssist: ['ASLRB D8.3', 'ASLRB D8.3'],
  /** Unhooking the Gun of an Abandoned vehicle (full ASL only): the crew's MF at the unhooking rate (ASLRB D8.32, C10.12). */
  unhookAbandoned: ['ASLRB D8.32, C10.12', 'ASLRB D8.32, C10.12'],
  /** A wreck as a Vehicle Target Type target (full ASL only): only a burn has an effect (ASLRB D10.1). */
  wreckTarget: ['ASLRB D10.1', 'ASLRB D10.1'],
  /** Crossing a wall, hedge or bocage hexside (full ASL only): its MP, then a Bog DR where the chart says (ASLRB B9.4, B9.54). */
  hexsideCrossing: ['ASLRB B9.4, B9.54', 'ASLRB B9.4, B9.54'],
  /** Passengers and Riders firing from their vehicle (full ASL only): Mounted Fire, their SW, their own stack (ASLRB D6.1, D6.22, D6.64). */
  prcFire: ['ASLRB D6.1, D6.22, D6.64', 'ASLRB D6.1, D6.22, D6.64'],
  /** A Passenger firing a secondary AAMG (full ASL only, ASLRB U.S. Multi-Applicable Vehicle Note E). */
  secondaryAamg: ['ASLRB U.S. Vehicle Note E', 'ASLRB U.S. Vehicle Note E'],
  /** A hero Rider firing his AFV's AAMG (full ASL only, ASLRB A15.23, D1.83). */
  heroAamg: ['ASLRB A15.23, D1.83', 'ASLRB A15.23, D1.83'],
  /** A Carrier's/armored halftrack's MGs in a Fire Group with Infantry, any vehicle's with its Passengers (full ASL only, ASLRB D6.64, D6.65). */
  halftrackFg: ['ASLRB D6.64, D6.65', 'ASLRB D6.64, D6.65'],
  /** An Armor Leader directing his halftrack's Fire Group (full ASL only, ASLRB D3.44, D6.65). */
  halftrackFgAl: ['ASLRB D3.44, D6.65', 'ASLRB D3.44, D6.65'],
  /** A Carrier A's BMG MA repositioned as an AAMG at the end of a friendly fire phase (full ASL only, British Vehicle Note 64). */
  carrierAa: ['ASLRB British Vehicle Note 64', 'ASLRB British Vehicle Note 64'],
  /** Close Combat against a non-burning wreck, by either side, optional (full ASL only, ASLRB D10.1). */
  wreckCc: ['ASLRB D10.1', 'ASLRB D10.1, A11.501'],
  /** A vehicle's inherent SW fired by its crew in counter form: 1 PP of room, either it or the normal armament (Note Z). */
  inherentSw: ['ASLRB U.S. Vehicle Note Z', 'ASLRB U.S. Vehicle Note Z, C13.8'],
  /** Double Time declared unit by unit: +2 MF and CX for those that do (ASLRB A4.5, A4.51). */
  doubleTime: ['SK1 3.3', 'ASLRB A4.5, A4.51'],
  setupAboard: ['ASLRB D6.1, D6.2, D6.3', 'ASLRB D6.1, D6.2, D6.3'],
  /** Platoons of two or three AFV (full ASL only): formed at setup or at the start of the MPh (ASLRB D14.2, D14.21). */
  platoon: ['ASLRB D14.2, D14.21', 'ASLRB D14.2, D14.21'],
  /** Leaving a platoon at the start of the MPh (ASLRB D14.23, D14.24). */
  platoonLeave: ['ASLRB D14.23, D14.24', 'ASLRB D14.23, D14.24'],
  /** Platoon Movement by Impulses (full ASL only, ASLRB D14.21, D14.3, D14.31). */
  platoonMove: ['ASLRB D14.21, D14.31', 'ASLRB D14.21, D14.31'],
  convoy: ['ASLRB E11.2', 'ASLRB E11.2'],
  convoyLeave: ['ASLRB E11.25, E11.251', 'ASLRB E11.25, E11.251'],
  /** Armored Assault with a platoon (full ASL only, ASLRB D14.33). */
  platoonAa: ['ASLRB D14.33', 'ASLRB D14.33'],
  /** First Fire at a platoon's Impulse end: one stack, one opportunity (full ASL only, ASLRB D14.32). */
  platoonFire: ['ASLRB D14.32', 'ASLRB D14.32'],
  aaBreakOff: ['ASLRB D14.331', 'ASLRB D14.331'],
  /** The lone radioless AFV's NTC (ASLRB D14.23). */
  radioless: ['ASLRB D14.23', 'ASLRB D14.23'],
  passengerRecover: ['ASLRB D6.31, A4.44', 'ASLRB D6.31, A4.44'],
  /** An armored halftrack's Passengers CE or BU with its crew (full ASL only, ASLRB D5.33, D6.61). */
  paxCe: ['ASLRB D5.33, D6.61', 'ASLRB D5.33, D6.61'],
  /** Removing a halftrack's or Carrier's armament as a SW (full ASL only, ASLRB D6.631, D6.83). */
  removal: ['ASLRB D6.631, D6.83', 'ASLRB D6.631, D6.83'],
  /** A Carrier's HS crew and its quick dismount (full ASL only, ASLRB D6.82, D6.83). */
  carrierHs: ['ASLRB D6.82, D6.83', 'ASLRB D6.82, D6.83'],
  /** A vehicle weapon Disabled because it was Removed as a SW (full ASL only, ASLRB D6.631). */
  disabledRemoval: ['D6.631', 'D6.631'],
  /** The BMG Disabled when a Churchill Crocodile disconnects its trailer (full ASL only, British Vehicle Note 38). */
  disabledTrailer: ['British Vehicle Note 38', 'British Vehicle Note 38'],
  /** A vehicle towing a trailer (full ASL only, ASLRB C10.4; British Vehicle Note 38). */
  trailer: ['ASLRB C10.4, British Vehicle Note 38', 'ASLRB C10.4, British Vehicle Note 38'],
  /** OVR Prevention (full ASL only): a Gun about to be overrun takes one more shot, its To Hit DR its crew's NMC (ASLRB C5.64, C5.641). */
  ovrPrevention: ['ASLRB C5.64, C5.641', 'ASLRB C5.64, C5.641'],
  /** Vehicular Overrun (full ASL only): its entry, FP, Bounding First Fire marks and malfunction (ASLRB D7.1, D7.11, D7.17). */
  vehicleOvr: ['ASLRB D7.1, D7.11, D7.17', 'ASLRB D7.1, D7.11, D7.17'],
  /** A FT fires alone, with no Fire Group and no leadership DRM: 24 FP at 1 hex, 12 at 2 (ASLRB A22.2, A22.31, A22.32). */
  ft: ['SK1 4.2', 'ASLRB A22.2, A22.31, A22.32'],
  /** A pinned unit cannot use a FT (ASLRB A22.33). */
  ftPinned: ['SK1 4.2', 'ASLRB A22.33'],
  /** Fire at a hex where no enemy is seen: Area Fire, a hidden unit revealed if affected (ASLRB A7.23, A12.13). */
  blindFire: ['SK4 6.4', 'ASLRB A7.23, A12.13'],
  /** A vehicle's crew goes CE or buttons up once per phase (ASLRB D5.3). */
  vehicleCe: ['SK4 7.7', 'ASLRB D5.3'],
  /** A vehicle's malfunctioned weapon: repaired on a dr 1, disabled on a 6 (ASLRB A9.72, D3.7). */
  vehicleRepair: ['SK4 3.1', 'ASLRB A9.72, D3.7'],
  /** Entering a hex with all remaining MP to end the move in Motion (ASLRB D2.4). */
  enterAll: ['SK4 3.3.2', 'ASLRB D2.4'],
  /** A Fully Tracked vehicle entering woods: half its MP with a Bog Check, or all of them (ASLRB B13.42). */
  woodsEntry: ['SK4 1.1.1', 'ASLRB B13.42'],
  /** Along the road of a Woods-Road hex: the road bonus, no woods TEM vs a firer who does not see through its trees (ASLRB B13.31). */
  woodsRoad: ['SK1 1.1.1', 'ASLRB B13.31'],
  /** Into the woods of a Woods-Road hex: its TEM, no road bonus (ASLRB B13.31, A4.132). */
  woodsRoadWoods: ['SK1 1.1.1, 3.3', 'ASLRB B13.31, A4.132'],
  /** Routing along the road of a Woods-Road hex: open to Interdiction (ASLRB B13.31, A10.53). */
  woodsRoadRout: ['SK1 1.1.1, 3.6', 'ASLRB B13.31, A10.53'],
  /** Routing into the woods of a Woods-Road hex: not open to Interdiction (ASLRB B13.31, A10.53). */
  woodsRoadRoutWoods: ['SK1 1.1.1', 'ASLRB B13.31, A10.53'],
  /** Along the road of an Orchard-Road hex: FFMO from a firer whose LOS stays on the road (ASLRB B14.6). */
  orchardRoad: ['SK4 1.1.1', 'ASLRB B14.6'],
  /** A vehicle may declare more than the minimum MP as it enters a hex (ASLRB D2.18). */
  vehicleEntryMp: ['SK4 3.3.2', 'ASLRB D2.18'],
  /** The same for a horse-drawn wagon or sledge, in MF (ASLRB D12.1, D2.18). */
  wagonEntryMp: ['ASLRB D12.1; SK4 3.3.2', 'ASLRB D12.1, D2.18'],
  /** Delay while stopped, and Motion for a vehicle that never stops (ASLRB D2.17, D2.4). */
  vehicleDelayMotion: ['SK4 3.3.2', 'ASLRB D2.17, D2.4'],
  /** Delay: MP spent standing still, counted toward the firer's MP in LOS (ASLRB D2.17). */
  vehicleDelay: ['SK4 3.3.2.2', 'ASLRB D2.17'],
  /** A red MP allotment: a Mechanical Reliability DR at each start (ASLRB D2.51). */
  mechanicalReliability: ['SK4 3.3.2', 'ASLRB D2.51'],
  /** Assault Movement: one hex, not all its MF, no FFNAM (ASLRB A4.61). */
  assaultMove: ['SK1 3.3', 'ASLRB A4.61'],
  /** Barring sequential CC (a vehicle, Infantry OVR), no unit attacks or is attacked more than once per CCPh (ASLRB A11.12). */
  ccOnce: ['SK1 3.8', 'ASLRB A11.12'],
  /** A vehicle that starts its Player Turn in Motion must expend at least one MP, if only to stop (ASLRB D2.4). */
  vehicleMotionMp: ['SK4 3.3.2', 'ASLRB D2.4'],
  /** A moving vehicle's MGs in Bounding First Fire: halved, again in Motion; each MG by its own arc (ASLRB D3.3, D2.42, D1.81-.83). */
  bffMgs: ['SK4 3.3.2.2, 7.8', 'ASLRB D3.3, D2.42, D1.81-.83'],
  /** Rally: optional; a broken unit that stays broken must rout (ASLRB A10.6). */
  rally: ['SK1 3.1', 'ASLRB A10.6'],
  /** Desperation Morale: kept or removed at the end of the RPh (ASLRB A10.62). */
  dm: ['SK1 3.1 g', 'ASLRB A10.62'],
  /** The Advance Phase: one Location, the only way into CC this Player Turn (ASLRB A4.7). */
  advance: ['SK1 3.7', 'ASLRB A4.7'],
  /** Routing: one unit at a time, toward the nearest woods/building, never ending ADJACENT to a Known enemy (ASLRB A10.5). */
  rout: ['SK1 3.6', 'ASLRB A10.5'],
  /** A leader routing with a broken unit, and the Interdiction MC they share (ASLRB A10.5, A10.53). */
  routLeader: ['SK1 3.6', 'ASLRB A10.5, A10.53'],
  /** Low Crawl: one Location for the whole MF allotment, never Interdicted (ASLRB A10.52). */
  lowCrawl: ['SK1 3.6', 'ASLRB A10.52'],
  /** A concealed unit or stack (ASLRB A12.1). */
  concealed: ['SK4 8.3', 'ASLRB A12.1'],
  /** A concealed stack's contents may not be inspected (ASLRB A12.16). */
  concealedInspect: ['SK4 8.3.2', 'ASLRB A12.16'],
  /** Concealment lost by trying to enter a concealed or hidden enemy's Location (ASLRB A12.15). */
  concealEntering: ['SK4 8.3.2, ASLRB A12.15', 'ASLRB A12.15'],
  /** A weapon that keeps its Multiple ROF leaves no Residual FP unless it gives the ROF up (ASLRB A9.2, A8.23). */
  rofResidual: ['SK1 3.3.1', 'ASLRB A9.2, A8.23'],
  /** The same for a Spraying Fire attack's two Locations (ASLRB A9.2, A8.24). */
  rofResidualSpray: ['SK1 3.3.1; ASLRB A8.24', 'ASLRB A9.2, A8.24'],
  /** A stack that ends its move is a target until another unit moves (ASLRB A8.1). */
  lastChance: ['SK1 3.3.1', 'ASLRB A8.1'],
  /** A weapon fires again on its kept ROF; its leader may direct it each time (ASLRB A9.2, A7.53). */
  rofAgain: ['SK4 1.2.3', 'ASLRB A9.2, A7.53'],
  /** A weapon marked Final Fire by Subsequent First Fire or FPF fires no more (ASLRB A8.3, A8.31). */
  rofFinal: ['SK4 1.2.4.1', 'ASLRB A8.3, A8.31'],
  /** A Fire Group's Locations are each ADJACENT to another of it (ASLRB A7.5). */
  fireGroup: ['SK1 3.2', 'ASLRB A7.5'],
  /** A crew, HS or SMC that fires a SW loses its inherent FP; a squad that fires two (ASLRB A7.351, A7.352). */
  swOwnFp: ['SK1 4.0', 'ASLRB A7.351-.352'],
  /** A leader who fires a SW gives up his leadership that phase, and one who directed may not fire one (ASLRB A9.12). */
  leaderSw: ['SK1 4.0', 'ASLRB A9.12'],
  /** Smoke grenades: the placer's own Location or an ADJACENT one (ASLRB A24.1). */
  smokeReach: ['SK1 3.3', 'ASLRB A24.1'],
  /** Part of a moving stack goes on while the rest waits (ASLRB A4.2). */
  splitMove: ['SK1 3.3', 'ASLRB A4.2'],
  /** The road bonus: one extra MF for crossing only road hexsides (ASLRB B3.4). */
  roadBonus: ['SK1 1.1.1', 'ASLRB B3.4'],
  /** Claiming the orchard of an Orchard-Road hex: no FFMO, no road bonus (ASLRB B14.6, B3.43). */
  orchardRoadClaim: ['SK4 1.1.1 Roads, ASLRB B3.43', 'ASLRB B14.6, B3.43'],
  /** A vehicle not in Motion starts (1 MP) before changing its VCA (ASLRB D2.12). */
  vehicleStart: ['ASLRB D2.12; SK4 3.3', 'ASLRB D2.12'],
  /** CE and BU: the +1 BU To Hit, the doubled BU road rate, the CE DRM (ASLRB D5.2, D5.3, D5.31). */
  vehicleCeSetup: ['SK4 7.7', 'ASLRB D5.2, D5.3, D5.31'],
  /** The RPh: rally, and Recovery of a SW (ASLRB A10.6, A4.44). */
  rallyNothing: ['SK1 3.1', 'ASLRB A10.6, A4.44'],
  /** A SMC combining with a MMC in CC attacks with the MMC he is stacked on (ASLRB A11.14). */
  ccArrange: ['SK1 3.8', 'ASLRB A11.14'],
  /** An acquired stack that scatters keeps one Acquired counter, on the firer's choice (ASLRB C6.51). */
  acqScatter: ['SK4 6.10', 'ASLRB C6.51'],
  /** Acquisition lost when the manning Infantry fire their inherent FP (ASLRB C6.5). */
  acqLost: ['SK4 6.10', 'ASLRB C6.5'],
  /** A DC is operably Placed only if its placer survives the Defensive First Fire unbroken and unpinned (ASLRB A23.3). */
  dcPlaced: ['SK4 4.3', 'ASLRB A23.3'],
  /** Placing a DC: the entry MF of the target Location, spent in the placer's (ASLRB A23.3). */
  dcPlace: ['SK1 4.3', 'ASLRB A23.3'],
  /** A DC Placed in an enemy AFV's Location: a PAATC first (ASLRB A23.3, A11.6). */
  dcAfv: ['SK4 4.3', 'ASLRB A23.3, A11.6'],
  /** A DEFENDING vehicle's Motion attempt, and its free VCA/TCA change (ASLRB D2.401). */
  motionAttempt: ['SK4 3.3.2.1', 'ASLRB D2.401'],
  /** Pushing a Gun (ASLRB C10.3). */
  manhandle: ['SK4 6.5', 'ASLRB C10.3'],
  /** CC Reaction Fire by a MMC with a SMC (ASLRB D7.21, A11.5). */
  ccReactionWith: ['SK4 3.3.4, 3.8', 'ASLRB D7.21, A11.5'],
  /** Reinforcements due this turn must enter (ASLRB A2.5; Q&A to A2.5 & A26.221: those that fail to are eliminated). */
  offboardEntry: ['SK1 3.3', 'ASLRB A2.5'],
  /** No action by units offboard awaiting entry (ASLRB A2.52). */
  offboardFire: ['SK4 3.3', 'ASLRB A2.52'],
  /** Two SMC fire a SW MG at full FP, one alone as Area Fire (ASLRB A9.12). */
  mgTwoSmc: ['ASLRB A9.12; SK1 4.1', 'ASLRB A9.12'],
  /** A SW MG beyond 16 hexes (ASLRB A9.4). */
  mgLong: ['SK1 4.1; ASLRB A9.4', 'ASLRB A9.4'],
  /** A vehicle's MGs malfunction on an Original CC DR 12 (ASLRB D3.7). */
  ccMgMalf: ['SK4 7.8; ASLRB D3.7', 'ASLRB D3.7'],
  /** A FT's IFT attack: an AFV only by predesignation; its Vulnerable PRC by Collateral Attack (ASLRB A22.34, D.8). */
  ftHex: ['SK4 4.2, 7.7', 'ASLRB A22.34, D.8'],
  /** Deploying a squad at setup (ASLRB A2.9). */
  deploySetup: ['SK4 8.4; ASLRB A2.9', 'ASLRB A2.9'],
  /** A MG's To Kill attack at an AFV: alone, within Normal Range, unhalved (ASLRB A9.6, A9.61). */
  mgVehicle: ['SK4 4.1', 'ASLRB A9.6, A9.61'],
} as const;

export type RuleCite = keyof typeof CITES;

/** The rule number `cite` gives in a Starter Kit game, or in a full ASL one. */
export const ruleCite = (cite: RuleCite, fullAsl: boolean): string => CITES[cite][fullAsl ? 1 : 0];

/** The same, for the ruleset of the game `env` belongs to. */
export const ruleCiteIn = (env: QueryEnv, cite: RuleCite): string => ruleCite(cite, statics(env).scenario.ruleset === 'full-asl');
