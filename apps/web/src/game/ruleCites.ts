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
} as const;

export type RuleCite = keyof typeof CITES;

/** The rule number `cite` gives in a Starter Kit game, or in a full ASL one. */
export const ruleCite = (cite: RuleCite, fullAsl: boolean): string => CITES[cite][fullAsl ? 1 : 0];
