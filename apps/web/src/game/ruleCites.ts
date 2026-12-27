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
  /** A Smoke Mortar's Usage DR: +1 BU, +2 Non-Stopped, the Hindrance on the way (ASLRB D13.3, D13.32). */
  smokeMortarFire: ['SK4 7.5', 'ASLRB D13.3, D13.32'],
  /** A vehicle's MGs: BMG in the VCA, CMG in the TCA, AAMG only CE; the CA change paid once (ASLRB D1.81-.83, D3.51). */
  vehicleMgs: ['SK4 7.8', 'ASLRB D1.81-.83, D3.51'],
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
} as const;

export type RuleCite = keyof typeof CITES;

/** The rule number `cite` gives in a Starter Kit game, or in a full ASL one. */
export const ruleCite = (cite: RuleCite, fullAsl: boolean): string => CITES[cite][fullAsl ? 1 : 0];
