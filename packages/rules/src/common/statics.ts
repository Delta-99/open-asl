import type { CampaignDef } from '../commercial/campaign/types';
import type { BoardShape } from './map';
import type { Cube, HexId, SideId } from '@asl/engine';

/** Counter definitions (static numbers printed on counters). */

export type UnitQuality = 'E' | '1' | '2' | 'G' | 'C';

interface CounterBase {
  id: string;
  nationality: string;
  /** Image keys (resolved by the client's asset manifest). */
  image?: { front: string; back?: string };
}

export interface MmcDef extends CounterBase {
  /** Crews (SK4 1.2.2): two men kneeling, always Elite, not subject to ELR; Casualty Reduction eliminates them. */
  kind: 'squad' | 'hs' | 'crew';
  quality: UnitQuality;
  fp: number;
  range: number;
  morale: number;
  brokenMorale: number;
  /** Broken-side morale is boxed. */
  selfRally: boolean;
  /** Underlined FP. */
  assaultFire: boolean;
  /**
   * Underlined Range (full ASL, ASLRB A1.22: "If the Range number is underlined, the unit may use the Spraying Fire Option
   * (7.34)"); squads only (A7.34). The Starter Kit ignores the underline (SK1/SK4 1.2.2).
   */
  sprayingFire?: true;
  /** Smoke exponent, if any. */
  smoke?: number;
  /** Underlined morale: not subject to ELR replacement. */
  elrExempt: boolean;
  /** Half-squad this squad is reduced to by Casualty Reduction (squads only). */
  reducesTo?: string;
  /** One-step-lower-quality replacement for ELR failures. */
  elrReplacement?: string;
  /**
   * Japanese squads and crews (SK4 8.1.1, 8.1.6): no broken side, a Full-Strength and a Reduced-Strength side instead.
   * `stepTo` is the Reduced-Strength def a Full-Strength unit flips to on Step Reduction (8.1.2); `fullOf` points the
   * other way and marks a Reduced-Strength def (its CCV in Hand-to-Hand is the Full-Strength one's, 8.1.8.4).
   */
  noBrokenSide?: true;
  stepTo?: string;
  fullOf?: string;
  /** U.S.M.C. Raider MMC (SK4 8.4.2): -1 ambush drm when in Good Order. */
  raider?: true;
  /**
   * Volunteer MMC, a class a module's counters may carry (the circled "E", red CC FP): Elite but for FT/DC usage, ELR 5,
   * a squad may self-rally in any RPh, CC FP doubled, Hand-to-Hand at their owner's option.
   */
  volunteer?: true;
  /**
   * Full ASL: a white Unarmed counter (ASLRB A20.5, A20.51): FP "(1)" usable only in CC vs Personnel, range 0, never
   * broken (a failed MC is Casualty Reduction, A20.54), no nationality of its own. Never in a Starter Kit counter set.
   */
  unarmed?: true;
  /**
   * Basic Point Value (ASLRB A1.4; the BPV columns of the National Capabilities Chart): what A16 Battlefield
   * Integrity tallies and A18.2 Leader Creation compares. Absent where the chart lists no such unit. Leaders and SW
   * have none (they are allotted, never bought: ASLRB H1.2).
   */
  bpv?: number;
  /**
   * Full ASL Battle Hardening (ASLRB A15.3): the counter this unit is exchanged for, "of the same size but the next higher
   * quality", or `'fanatic'` for an elite unit, which becomes Fanatic instead (A10.8). Only the full ASL counter set has it.
   */
  battleHardening?: string;
}

export interface SmcDef extends CounterBase {
  kind: 'leader';
  morale: number;
  brokenMorale: number;
  leadership: number;
  selfRally: true;
  /** Lower-quality leader for ELR replacement. */
  elrReplacement?: string;
  /** Japanese leaders (SK4 8.1.7): no broken side; a failed MC wounds instead. */
  noBrokenSide?: true;
  /** Full ASL Battle Hardening (ASLRB A15.3): the next higher grade leader, or `'fanatic'` for the best possible one. */
  battleHardening?: string;
  /**
   * Full ASL: a hero (ASLRB A15.2), a SMC of "1-4-9" with no broken side (A1.4) and no leadership: his inherent FP and
   * Range. Wounded, his counter is flipped to its 1-3-8 side (A17.1). Never in a Starter Kit counter set.
   */
  hero?: { fp: number; range: number };
  /**
   * Full ASL: a Commissar (ASLRB A25.22, A25.224), the VASL Commissar layer's 10-0, 9-0 and 8+1. His rules are
   * `asl/commissar.ts`; never in a Starter Kit counter set (a card's Commissar is a SSR on a plain leader).
   */
  commissar?: true;
  /**
   * Full ASL: an Armor Leader (ASLRB D3.4, D3.41), the VASL "AL" counter of 8-1 to 10-2. Never a piece in play: the counter
   * stays out of play, his presence in the AFV he is assigned to noted on a side record (`asl/armorLeaders`).
   */
  armorLeader?: true;
}

/**
 * Machine guns, flamethrowers and demolition charges (SK1), light mortars and light anti-tank weapons (SK2 ordnance SW); full
 * ASL's U.S. recoilless rifles, SW that fire on the C3 To Hit Table (ASLRB C12.1).
 */
export type SwType = 'LMG' | 'MMG' | 'HMG' | 'FT' | 'DC' | 'MTR' | 'BAZ' | 'PSK' | 'PIAT' | 'ATR' | 'PF' | 'BMG' | 'CMG' | 'AAMG' | 'RMG' | 'Radio' | 'Phone' | 'RCL' | 'MOLP' | 'SA' | 'Bicycle';

export interface SwDef extends CounterBase {
  kind: 'sw';
  type: SwType;
  /**
   * Ordnance SW (SK4 4.4, 4.5): they secure a hit before resolving on the IFT. A Light Mortar has
   * its caliber ("50*": 50, '*'), the range in brackets on the counter and any Special Ammo.
   */
  ordnance?: { caliber: number; barrel?: 'L' | 'LL' | '*'; minRange?: number; maxRange?: number; specialAmmo?: SpecialAmmoDef[]; ir?: IrAmmo };
  fp: number;
  range: number;
  pp: number;
  /** A vehicular MG (SK4 7.8): part of its vehicle, never dropped, transferred or recovered; `fixedMount` is a white-dotted BMG (+1 vs moving targets). */
  fixed?: boolean;
  fixedMount?: boolean;
  /**
   * Full ASL: a secondary AAMG (printed in red beside the MA AAMG, "4MA&2"): its own MG, fired by the crew only while the MA
   * AAMG is malfunctioned or disabled, otherwise by a Good Order Passenger (ASLRB U.S. Multi-Applicable Vehicle Notes E, H, I).
   */
  secondaryAamg?: true;
  rof?: number;
  /** Breakdown number (repairable). MGs without one have an inherent B# of 12. */
  b?: number;
  /** Breakdown/removal number (not repairable). */
  x?: number;
  /** Repair dr (≤ repairs); undefined if not repairable. */
  repair?: number;
  /** A bicycle counter (ASLRB D15.8): the number of bicycles (1-3: a squad, a HS or crew, SMC). */
  bicycle?: { size: 1 | 2 | 3 };
  /** "6" in the lower right of the malfunctioned side: removed on an original repair dr of 6. */
  removeOnRepair6?: boolean;
  /**
   * Light Anti-Tank Weapon with its own To Hit Table on the counter back (SK4 4.4): the TH# per range
   * from 0, and the HEAT To Kill number. `fp` is the IFT column of a hit on Infantry in a building.
   */
  latw?: {
    th: number[];
    tk?: number;
    /** Full ASL: Special Ammo printed on the counter ("WP6" on the BAZ 45, ASLRB C13.46) with its Depletion Number. */
    specialAmmo?: SpecialAmmoDef[];
  };
  /**
   * A radio or Field Phone (ASLRB C1.2, C1.23): the Radio Contact value printed beside the ∆, with `fp` and `range` 0.
   * Where the value varies with the date (the Russian 6/7/8, C1.2 EX) the back lists the dates: `steps` in date order,
   * the first with no `from`. A radio breaks down on an Original Contact or Maintenance DR of 12 (C1.22); a Field Phone
   * prints X12 (`x`), read as a B# under the optional C1.24.
   */
  contact?: { steps: { n: number; from?: { year: number; month?: number } }[] };
  /**
   * Full ASL: a vehicle's ordnance Secondary Armament (ASLRB D1.34), a `fixed` weapon piece its vehicle holds (`type: 'SA'`),
   * fired as a Gun of its own through the vehicle's VCA (bow) or TCA (turret); `ordnance` holds its caliber.
   */
  vehicleSa?: { mount: 'T' | 'B'; type: GunType; ammo: { he: boolean; ap: boolean }; /** The Multiple ROF it shares with the MA (U.S. Vehicle Note 7, British Vehicle Note 11). */ rof?: number };
  /**
   * Full ASL: a vehicle's Inherent FT (ASLRB D1.8, D3.6), a `fixed` weapon piece its vehicle holds (`type: 'FT'`) that fires
   * on the IFT through the VCA (B, bow) or the TCA (T, turret); S is side-hull (its Vehicle Note). `ma` when it is the MA.
   */
  vehicleFt?: { mount: 'B' | 'T' | 'S'; ma?: true };
}

/**
 * Ordnance types; BAZ/PSK/PIAT are Light Anti-Tank Weapons seen as ordnance (`ordnanceOf`). RCL: a full ASL recoilless rifle
 * (ASLRB C2.22, C12), a German Gun or a U.S. SW seen as ordnance.
 */
export type GunType = 'AA' | 'AT' | 'INF' | 'ART' | 'MTR' | 'BAZ' | 'PSK' | 'PIAT' | 'PF' | 'MG' | 'ATR' | 'RCL' | 'MOLP';

/** Ordnance ammunition types (SK4 6.2); Canister is full ASL's alone (ASLRB C8.4: the Starter Kit counter sets leave it out). */
export type AmmoKind = 'HE' | 'AP' | 'HEAT' | 'APCR' | 'APDS' | 'SMOKE' | 'WP' | 'CANISTER';

/**
 * One Special Ammo entry on a counter (SK4 6.2): "s7" is Smoke with Depletion Number 7; "A5²/4³/3⁴"
 * is APCR at 5 from 1942, 4 from 1943, 3 from 1944. `steps` lists the numbers in date order; a step
 * with no `from` applies from the start of the war. Before the first dated step the ammo is not
 * available. `theater` limits it to one theater ("P": PTO only).
 */
/** IR availability (ASLRB C8.7, E1.93): always (true), or from a date (VASL's "IR^2+": 1942 on). */
export type IrAmmo = true | { from: { year: number; month?: number } };

export interface SpecialAmmoDef {
  kind: AmmoKind;
  steps: { n: number; from?: { year: number; month?: number } }[];
  theater?: 'ETO' | 'PTO';
}

/** A Gun (SK4 1.2.6, 6.0): ordnance on a 5/8" counter, possessed like a SW and manned by a crew. */
export interface GunDef extends CounterBase {
  kind: 'gun';
  type: GunType;
  /** Caliber in mm and barrel length as printed ("40L": 40, 'L'). */
  caliber: number;
  barrel?: 'L' | 'LL' | '*';
  rof?: number;
  /** Infantry Firepower Equivalent (SK4 6.8): the number in parentheses after the caliber. */
  ife?: number;
  /** Manhandling number (SK4 6.5). */
  m: number;
  /** Target size (SK4 6.7): the M# on a white circle is a small target, in red a large one. */
  targetSize: 'normal' | 'small' | 'large';
  /** A white circle around the depiction is a 360° mount; all other Guns are Non-Turreted (SK4 3.2.4). A vehicle's MA (`vehicle`) carries its turret type. */
  mount: Mount;
  /** Quick Set Up: may be manhandled (SK4 1.2.6, 6.5); a Limbered Gun cannot move during a scenario. */
  qsu: boolean;
  /** AT and INF Guns have a gunshield (SK4 6.6). */
  gunshield: boolean;
  /** Ammunition it may fire (SK4 6.0, 6.2): HE unless the caliber is underscored, AP unless overscored. */
  ammo: { he: boolean; ap: boolean };
  /**
   * Special Ammo and limited ammunition the back of the counter lists (SK4 6.2): each kind with its
   * Depletion Number. A listed HE or AP is limited even where the caliber's scoring allows it.
   */
  specialAmmo?: SpecialAmmoDef[];
  /** IR listed on the counter (ASLRB C8.7, E1.93): Illuminating Rounds, with no Depletion Number. */
  ir?: IrAmmo;
  /** "No IF" on the counter: the Gun may not use Intensive Fire (SK4 3.2.4). */
  noIntensive?: boolean;
  /**
   * A SW seen as ordnance (`ordnanceOf`): a Light Mortar (SK4 4.5), LATW (4.4) or Anti-Tank Rifle
   * (4.4.4), with no Covered Arc, fired by any squad, HS or SMC without Non-Qualified Use, never with
   * Intensive Fire.
   */
  light?: boolean;
  /**
   * A Light Anti-Tank Weapon (SK4 4.4) seen as ordnance: its own To Hit Table (TH# by range from 0),
   * the IFT column of a hit on Infantry in a building (doubled for a Critical Hit) and the X#.
   */
  latw?: { th: number[]; fp: number; x?: number; tk?: number };
  /** The Main Armament of a vehicle seen as a Gun (`ordnanceOf`): the vehicle piece is the weapon (SK4 7.2). */
  vehicle?: boolean;
  /** Full ASL: a vehicle's ordnance Secondary Armament (ASLRB D1.34), `vehicle` too: its own piece is the weapon, held by the vehicle. */
  sa?: boolean;
  /**
   * A vehicular MG that is its vehicle's MA, seen as ordnance for a To Kill shot at an AFV (SK4 4.1 "or vehicular MA MG";
   * ASLRB D3.54): the MG piece is the weapon, its vehicle the firer.
   */
  maMg?: boolean;
  /** Mortars: minimum and maximum range in brackets on the counter (SK4 6.9). */
  minRange?: number;
  maxRange?: number;
  /** Breakdown number; Guns without one have an inherent B# of 12 (SK4 6.12). */
  b?: number;
  /** The B# is circled: Low Ammo on an Original To Hit DR ≥ it and < 12 (ASLRB D3.71). */
  lowAmmo?: boolean;
  /** Repair dr (Guns repair on a 1) and whether an original repair dr of 6 removes it. */
  repair?: number;
  removeOnRepair6?: boolean;
  /**
   * Full ASL Gun movement (ASLRB C10), never read by the Starter Kit. `mCircled`: the M# is circled (bold in the Ordnance
   * Listing), so (un)hooking costs two-thirds of the towing vehicle's MP (C10.11, C10.12). `nm`/`rfnm`: No Movement and
   * Restricted Fire, No Movement (C10.25, C10.26). `hd`: horse-drawn, never towed by a motorized vehicle (Ordnance Listing
   * key "h-d"); `towNa`: "Tow NA". `lf`: Limbered Fire (C10.24), with what the limbered side prints differently (barrel length,
   * ROF, B#, mount; `tkUnlimbered`: the Basic To Kill Number still comes from the unlimbered side, British Ordnance Note C).
   * `portee`: the vehicles that may carry it en portee and when, and whether it may then use Portee Fire (C10.5, C10.54;
   * the Ordnance Notes).
   */
  mCircled?: boolean;
  nm?: boolean;
  rfnm?: boolean;
  hd?: boolean;
  towNa?: boolean;
  lf?: { barrel?: 'L' | 'LL' | '*'; rof?: number; b?: number; mount: Mount; tkUnlimbered?: boolean };
  portee?: { vehicles: string[]; from: { year: number; month?: number }; to: { year: number; month?: number }; fire: boolean };
}

/** Vehicle turret types (SK4 7.2): Fast, Slow, Restricted Slow, One Man Turret, or Non-Turreted (bow-mounted MA). */
export type TurretType = 'T' | 'ST' | 'RST' | '1MT' | 'NT';
/** How a weapon turns to a target: a Gun's 360° mount or NT (SK4 3.2.4), a vehicle's turret type (7.2). */
export type Mount = '360' | TurretType;

/** Armor Factors of one aspect (hull or turret) by target facing (SK4 7.1); side and rear share a printed value. */
export interface ArmorFacings {
  front: number;
  side: number;
  rear: number;
}

/**
 * A vehicle (SK4 1.2.7, 7.0): a 5/8" counter that spends MP, has a Vehicle Covered Arc and, if armed,
 * a Main Armament that fires as ordnance and machine guns that fire on the IFT. All SK vehicles are
 * AFV (they have Armor Factors).
 */
export interface VehicleDef extends CounterBase {
  kind: 'vehicle';
  /** The VASL piece name ("T-34 M43"). */
  name: string;
  /** Fully Tracked (oval behind the MP) or an Armored Car (circle). */
  tracked: boolean;
  /**
   * Full ASL: the movement type when it is neither Fully Tracked nor an Armored Car (ASLRB D1.14 the circle-oval of a
   * Halftrack, D1.15 the figure eight of a Truck). Absent on every Starter Kit vehicle. In full ASL each pays its own Terrain
   * Chart MP column (`asl/vehicleColumns.ts`); the Starter Kit moves it as an Armored Car.
   */
  movementType?: 'halftrack' | 'truck' | 'horseDrawn' | 'motorcycle' | 'aerosan';
  /** A horse-drawn Sledge (ASLRB D12.5): a wagon for use in Snow scenarios. */
  sledge?: true;
  /** The Target Size DRM it has while IN a Water Obstacle (German Vehicle Note 95: +3 for the Kfz 1/20). */
  waterTargetDrm?: number;
  /** It may carry Guns and vehicles as Passengers by its rear ramp (U.S. Vehicle Note 51, the LVT4). */
  rampPassengers?: true;
  /**
   * An Aerosan's AAMG arc (Russian Vehicle Notes 47.2, 47.3): `notRearVca` it may not fire within the "rear" VCA ("RVCA &
   * Aerial NA"), `sideCenterlines` only between the centerlines of the port and starboard Target Facings ("R/S VCA & Aerial
   * NA"). A split AAMG ("6MA&4&4") is `mg.aamgSecondary`.
   */
  aamgArc?: 'notRearVca' | 'sideCenterlines';
  /** Stun is treated as Recall (Russian Multi-Applicable Vehicle Note Q). */
  stunRecall?: true;
  /**
   * Its BMG MA may be repositioned as a normal MA AAMG, and back, at the end of a friendly fire phase (British Vehicle Note
   * 64, the Carrier A: "-/-/2 with a zero Multiple ROF" while the AA counter is on; `asl/carrierAa.ts`).
   */
  bmgAsAamg?: true;
  /** Full ASL: the "#PP" on the counter, its Passenger capacity (ASLRB D1.5, D6.1). Absent on a vehicle that carries none. */
  pp?: number;
  /** Full ASL: the "T#" on the counter, its Towing Number (ASLRB D1.5, C10.1): it may tow a Gun whose M# is ≥ it. */
  tow?: number;
  /** Movement Point allowance. */
  mp: number;
  /** A red MP number: Mechanical Reliability, a DR on each start (SK4 3.3.2). */
  redMp?: boolean;
  /** Russian Vehicle Note M (SK3): a Mechanical Reliability DR of 11 stalls the vehicle instead. */
  stallOn11?: boolean;
  /** The unit letter's box (low) or circle (high) in the counter's upper left (SK4 7.6). */
  groundPressure: 'low' | 'normal' | 'high';
  /**
   * An unarmored vehicle: two ★ beneath the MP instead of Armor Factors (ASLRB D1.21: trucks, jeeps, unarmored halftracks);
   * its `af` is all 0 and the ★ colours give its Target Size (D1.7).
   */
  unarmored?: true;
  /** Armor Factors (SK4 7.1), the turret's already stepped along the AF ladder for the circle/square marks. */
  af: { hull: ArmorFacings; turret: ArmorFacings };
  turret: TurretType;
  /** Target size by the colour of the AF numbers (SK4 7.3): -2 … +2 To Hit. */
  targetSize: 'veryLarge' | 'large' | 'normal' | 'small' | 'verySmall';
  /** Main Armament (SK4 7.2); absent on an unarmed vehicle. `type: 'MG'` is a MG-only MA on the AP To Kill Table. */
  ma?: {
    type: GunType | 'MG';
    caliber: number;
    barrel?: 'L' | 'LL' | '*';
    rof?: number;
    /** Breakdown number (inherent 12 when absent); `lowAmmo` when it is circled (SK4 7.2.1). */
    b?: number;
    lowAmmo?: boolean;
    ife?: number;
    ammo: { he: boolean; ap: boolean };
    specialAmmo?: SpecialAmmoDef[];
    noIntensive?: boolean;
    /**
     * Full ASL: the most hexes it may fire to (an ATR MA's "[12]TH", ASLRB British Vehicle Note Q); a MG MA's maximum range
     * for To Hit purposes (A9.61; the M16 MGMC's "[16]TH", U.S. Vehicle Note 38), its IFE keeping the IFT's ranges.
     */
    maxRange?: number;
  };
  /**
   * The MA uses the red To Hit numbers only in scenarios dated before this year, the black ones from it on, whatever
   * the nationality: "Red TH#s (Pre44)" on the back of the Lend-Lease Sherman III(a) (SK3 Russian Vehicle Note 50).
   */
  redThBefore?: number;
  /**
   * Machine guns (SK4 7.8): Bow / Coaxial / Anti-Aircraft / Rear FP; a white dot on the BMG is a Fixed Mount. `rmgClock`:
   * where a turret Rear MG sits relative to the MA at 12:00, when the counter says so ("4:00 from MA" on the Type 95
   * HA-GO, "8:00 from MA" on the Type 89B CHI-RO: SK4 Japanese Vehicle Notes); otherwise it fires through the rear of the
   * turret, 6:00 (ASLRB D1.82).
   */
  /**
   * `aamgSecondary`: the FP of each secondary AAMG beside the MA AAMG (`aamg`), each a MG of its own that malfunctions and is
   * repaired, disabled and Removed on its own ("4MA&2" on the counter; ASLRB U.S. Multi-Applicable Vehicle Notes H, I).
   */
  mg: { bmg?: number; bmgFixed?: boolean; cmg?: number; aamg?: number; rmg?: number; rmgClock?: number; aamgSecondary?: number[] };
  /**
   * Full ASL: a vehicular MG's range where its Vehicle Note gives one other than the normal (BMG/AAMG/RMG 8, CMG 12): the SPW
   * 251/sMG's CMG "has a range of 16 (like its infantry SW counterpart)" (German Vehicle Note 58).
   */
  mgRange?: Partial<Record<'bmg' | 'cmg' | 'aamg' | 'rmg', number>>;
  /** "CMG: VCA Only" (or "MG: VCA only") on the counter back: that CMG may not attack in CC (ASLRB D1.82, A11.62). */
  cmgVcaOnly?: true;
  /** The MA is one of the vehicle's MGs (the Light Tank Mk VIB prints "*CMG" with a ROF box): that MG fires with the MA's ROF. */
  maMg?: { mg: 'bmg' | 'cmg' | 'aamg'; rof?: number };
  /** Open-Topped (SK4 7.13): the depiction on a white background. */
  openTopped?: boolean;
  /**
   * Vehicular smoke dispensers with their usage numbers (SK4 7.5). A dispenser with a superscripted date on the counter
   * ("sD5⁴⁺" is sD5 from 1944; "sN7⁴/8⁵" is sN7 from 1944, sN8 from 1945) lists its numbers by date in `steps`, as Special
   * Ammo does; `n` is then the first. Read it at the scenario date with `smokeDispenser`.
   */
  smoke?: { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number; steps?: SpecialAmmoDef['steps'] }[];
  /** The protective DRM of a Crew Exposed crew (SK4 7.7); 2 for every SK vehicle. */
  ceDrm: number;
  /** The inherent crew's morale: the nationality's best unbroken elite Infantry MMC (SK4 7.9). */
  crewMorale: number;
  /** Casualty Victory Points for its loss (0 until the ASLRB vehicle CVP table is adopted). */
  cvp: number;
  /** The vehicle's identifying letter or number on the counter. */
  unitId?: string;
  /** Crew Survival number (full ASL, ASLRB D5.6): a Final DR ≤ it after the vehicle's elimination puts its crew beneath the wreck. */
  cs?: number;
  /** The CS# is red (ASLRB D5.7 Brew Ups): -1 to the Final To Kill DR for Burning Wreck determination only (C7.7 note A). */
  csRed?: boolean;
  /** The CS# is printed in lower case (ASLRB D5.6): the vehicle has no Crew Survival; the number is for its Passengers/Riders. */
  csPassengersOnly?: boolean;
  /**
   * Full ASL: an Armored Cupola (ASLRB D9.5): a BU TCA counter whose armament, turret and AF a SSR defines, manned by the
   * inherent Infantry crew `crew` (D9.51); built at load by the content's `armored-cupola` SSR.
   */
  armoredCupola?: { crew: string };
  /**
   * The Vehicle Note number in the kit's notes booklet; a lettered or decimal note ("58b", "47.2": several vehicles share
   * the note's number, ASLRB Chapter H) is kept as printed.
   */
  note?: number | string;

  // ---- Full ASL Chapter D vehicle data (ASLRB Chapter H). Read by no Starter Kit rule: each is used by the Chapter D rule
  // ---- it cites once that rule is built. The counter's own values come from the VASL counter back (`info`); the rest from
  // ---- the Vehicle Listing and Vehicle Notes (`content/src/chapterH.ts`, each value with its citation).
  /**
   * The Vehicle Listing's Type (ASLRB Chapter H, Listings Key): Tt tankette, LT/MT/HT light/medium/heavy tank, AG assault
   * gun, TD tank destroyer, ht halftrack, SC scout car, AC armored car, SPA self-propelled artillery, SP self-propelled, AA
   * anti-aircraft, tr truck, APC armored personnel carrier, MC motorcycle; `wagon` horse-drawn transport (D12.1), `aerosan`
   * an Aerosan (D17). Rider capacity follows it (D6.2).
   */
  vehicleClass?: VehicleClass;
  /**
   * Its Vehicle Note makes the MA "not functioning" for an Overrun's base FP (ASLRB D7.11 fn 9: a weapon that may not attack in
   * OVR, e.g. U.S. Multi-Applicable Vehicle Note V): the base is 2, not 4.
   */
  ovrMaNotFunctioning?: true;
  /** The Listing's "v": a variant of the vehicle class (Chapter H Listings Key). */
  variant?: true;
  /** Combat weight in metric tons, rounded to the nearest half ton (the Listing's WGT). */
  weight?: number;
  /**
   * Amphibious (the Listing's "a" prefix, ASLRB D16): `amphibian` swims on its own (D16.2-D16.4), `DD` is a Duplex Drive
   * tank with its flotation screen (D16.1).
   */
  amphibious?: 'amphibian' | 'DD';
  /** The superscript beside the MP: the amphibious MP allotment, used in a Water Obstacle (ASLRB D1.1, D16.2). */
  waterMp?: number;
  /**
   * The vehicle's Secondary Armament as the Listing's SA column gives it (ASLRB D1.34: a weapon is SA only when that
   * column lists it), with what its Vehicle Note says of it (an optional bow FT, a Carrier's PIAT or mortar).
   */
  sa?: string;
  /**
   * The ordnance Secondary Armament printed above the MA (ASLRB D1.34: "T" turret-mounted, "B" bow-mounted), read from the
   * counter only where the Listing's SA column also lists it (the M3 Medium's "B75"). It fires as a Gun of its own, a held
   * weapon piece of the vehicle (`asl/secondaryArmament.ts`); `b` its Breakdown number where its Vehicle Note gives it.
   */
  saGun?: { mount: 'T' | 'B'; type: GunType; caliber: number; barrel?: 'L' | 'LL' | '*'; b?: number; ammo: { he: boolean; ap: boolean } };
  /**
   * An Inherent vehicular FT (ASLRB D1.8: its mounting B bow NT, T turret or S side-hull, FP and X# printed in red; an
   * underscored FP is a Normal Range of two hexes, A22.1). `ma` where the FT is the MA itself (D1.3: "the appropriate
   * acronym for its MA ... FT").
   */
  ft?: { mount: 'B' | 'T' | 'S'; fp: number; range: 1 | 2; x: number; ma?: true };
  /**
   * Optional armament (ASLRB D1.84): the weapon the Listing's "Opt" entry and its Vehicle Note allow, with its FP, dates
   * and Rarity Factor as printed; `bySSR` where the note makes it available only by SSR. `ma` where the optional weapon is
   * the vehicle's MA, with the MA's printed ROF (British Vehicle Note I: the M5(a)'s AAMG): the vehicle is armed, with an
   * Inherent crew and a CS#, only while it has it (`asl/inherentDriver.ts`).
   */
  optionalArmament?: { weapon: string; fp?: number; range?: number; x?: number; from?: string; to?: string; rf?: number; bySSR?: boolean; always?: boolean; ma?: true; rof?: number }[];
  /** What its Vehicle Note lets the crew or Passengers remove and use as a SW (ASLRB D6.631), in short. */
  removableArmament?: string;
  /**
   * The armament that may be Removed as a SW (ASLRB D6.631, D6.83 and its Vehicle Notes): the vehicle weapon (`carried`: an
   * inherent SW its counter says it carries, `carriedSw`), the SW type it becomes (of the vehicle's nationality; a MG
   * "counter with the same or less FP"), dismantled (`dm`, "in dm form if possible"), and whether a Passenger may Remove
   * it as part of the normal unloading cost (`passenger`; otherwise only an abandoning crew).
   */
  removable?: { weapon: 'MA' | 'BMG' | 'CMG' | 'AAMG' | 'AAMG2' | 'RMG' | 'carried'; sw: string; dm?: boolean; passenger?: boolean }[];
  /** The Multi-Applicable Vehicle Note letters the Listing names for it (their meaning differs per nationality). */
  noteLetters?: string[];
  /** The counter back's "MA: Rmvl NA": the MA may not be removed (ASLRB D6.631). */
  maNotRemovable?: true;
  /** The counter back's "dm" before the MA: the MA is a dismantled SW the vehicle carries (a Carrier's mortar, D6.631). */
  maDismantled?: true;
  /**
   * Rider capacity (ASLRB D6.2): `class` a Rider class (tanks, AG, TD, SPA: up to 14 PP within the time frames), `smcOnly`
   * one SMC (any other vehicle), `carrier` up to eight PP (D6.81), `aerosan` up to seven PP whatever the date (D17.3),
   * `crewOrHs` a crew or HS whatever the date (its Vehicle Note: the Kettenkrad), `motorcycle` its own Riders (D15).
   */
  riders?: 'class' | 'smcOnly' | 'carrier' | 'aerosan' | 'crewOrHs' | 'motorcycle';
  /** An OP tank (ASLRB H1.46, C1.2, D14.1): its Vehicle Note makes it an Observation Post tank with a radio. */
  opTank?: true;
  /** H1.464, H1.4641: the Sherman (U.K.)/Cromwell OP's extra radio, in counter form only when its Observer leaves with it. */
  opExtraRadio?: true;
  /** "G" on the counter back: it may be equipped with a Gyrostabilizer (ASLRB D11.1), in use only where an SSR grants it. */
  gyro?: true;
  /** "Sz" on the counter back: it may have Schuerzen (ASLRB D11.21), in use only where an SSR grants them. */
  schuerzen?: true;
  /** "R" on the counter back: a Radioless AFV (ASLRB D14.1); `radiolessNote` when its Vehicle Note qualifies it (the "*"). */
  radioless?: true;
  radiolessNote?: true;
  /**
   * Where its Vehicle Note dates the radio: radio-equipped from this date, radioless before it (Russian Multi-Applicable
   * Vehicle Note C "no radio in scenarios set prior to 1943", ASLRB D14.1). Absent: the ® applies whatever the date.
   */
  radioFrom?: { year: number; month?: number };
  /**
   * Partially armored (ASLRB D1.22): the ★ beneath the Side/Rear AF (`rear`), or ★T (`turretRear`: only the turret/upper
   * superstructure rear); `sideRear` where a ★ stands for the Side/Rear AF itself, the front alone armored (the NKL-26's
   * "0/★" in the Russian Listing).
   */
  partiallyArmored?: 'rear' | 'turretRear' | 'sideRear';
  /** Mine dischargers, the counter back's "M7*" (German Vehicle Note 30): usable in CC only, as a sN but with 12 FP. */
  mineDischargers?: number;
  /** The counter back's "ML:9": its crew's Morale Level when it differs from the rule's (German Vehicle Note K). */
  crewMoralePrinted?: number;
  /** "12:Stall" on the counter back: an Original 12 on its Mechanical Reliability/start DR stalls it (German Vehicle Note H, ASLRB D2.51). */
  stallOn12?: true;
  /** "REVx4" on the counter back: each hex it enters in Reverse costs four times the normal MP, not twice (ASLRB D2.2; U.S. Note W). */
  reverseCost?: number;
  /** ESB DRM by nationality of manufacture (ASLRB D2.5): 0, +1, +2 or +3, or as its Vehicle Note changes it. */
  esbDrm?: number;
  /** "AAMG: NA VCA" / "MG: NA VCA" on the counter back: that MG may not fire within the VCA (ASLRB D1.83). */
  aamgNotVca?: true;
  /**
   * "MG:VCA only" on the counter back of an AFV whose only MG is its AAMG (German Multi-Applicable Vehicle Note P, the StuG
   * IIIG): the AAMG may not fire outside the VCA, an AAMG with a restricted CA (ASLRB D1.83).
   */
  aamgVcaOnly?: true;
  /**
   * Where the "R#" Rear MG sits (ASLRB D1.81, D1.82): after the BMG FP a hull RMG, after the CMG FP a turret RMG. Absent on a
   * vehicle with no RMG; the Starter Kit reads every RMG of an NT vehicle as a hull RMG.
   */
  rmgMount?: 'hull' | 'turret';
  /** "Pays NT TCA DRM" on the counter back (KV-2): its turret change pays the NT Case A DRM (Russian Vehicle Note 24). */
  paysNtTcaDrm?: true;
  /** "2 TK DR" on the counter back (Light Tank Mk VIB): its MA and CMG each make a To Kill DR (British Vehicle Note 1). */
  twoTkDr?: true;
  /**
   * "4 TK DR" on the counter back (U.S. Vehicle Note 38, the M16 MGMC): the MA makes this many To Kill DR on its column of
   * the AP To Kill Table, "only one DR (firer's choice) is used".
   */
  tkDrCount?: number;
  /**
   * "VCA ≤ level NA" on the counter back (U.S. Multi-Applicable Vehicle Note V): "Neither the MA nor CMG may fire at a target
   * that lies within the VCA and is also at the same or a lower level than the firer [EXC: during CC]".
   */
  vcaLevelNa?: true;
  /**
   * "CE: +1SRT" on the counter back (U.S. Vehicle Note 38): the crew's CE DRM is this much only "when being fired on through
   * the turret's side/rear Target Facing" (ASLRB D5.31).
   */
  ceTurretSideRearDrm?: number;
  /** "MA: AA" (its Multi-Applicable Vehicle Note AA): the MA has AA capability, and so its CMG (ASLRB C2.6). */
  maAa?: true;
  /** "CE: +3F" on the counter back: a gunshield makes its CE DRM +3 against an attack through its front (U.S. Vehicle Notes). */
  ceFrontDrm?: number;
  /** "Always CE" on the counter back: it may never be BU (ASLRB D6.8 Carriers). */
  alwaysCe?: true;
  /** "Trailer AF:6" on the counter back: the AF of the trailer it tows (ASLRB C10.4, C10.41; British Vehicle Note 38). */
  trailerAf?: number;
  /**
   * The vehicle counter it becomes once it disconnects its trailer (British Vehicle Note 38: "replace the Crocodile counter
   * with a Churchill VII counter marked with a BMG Disabled counter"), and the weapons then Disabled.
   */
  trailerOff?: { defId: string; disabled: ('MA' | 'BMG' | 'CMG' | 'AAMG')[] };
  /** "Inf Crew" on the counter back: its inherent crew is Infantry when it leaves the vehicle (British Vehicle Note H). */
  infantryCrew?: true;
  /** The SW its counter back says it carries ("ATR; PSK 9/43+", "BAZ", "PIAT^J3+"), from the date given. */
  carriedSw?: { kind: string; from?: { year: number; month?: number } }[];
  /** "(un)load x2" on the counter back: loading and unloading Passengers costs twice the normal MP (ASLRB D6.4; U.S. DUKW note). */
  loadCostX2?: true;
  /** "Wrk Chk dr6=Elim": a Wreck Check dr of 6 eliminates it (ASLRB D12.4 Gallop, D17.22 Aerosans). */
  wreckCheck?: number;
  /**
   * Motorcycle counters (ASLRB D15.1): how many machines (1-3: a squad, a HS or crew, SMC), whether sidecars, the M# it is
   * Pushed with (D15.4), and the printed To Hit/IFT DRM against a mounted motorcyclist (D15.5: -1).
   */
  motorcycle?: { size: 1 | 2 | 3; sidecar: boolean; m: number; targetDrm: number };
  /**
   * Counter-back notes the importer recognises that no field models yet (an AAMG's split FP "4MA&2", an Aerosan's arcs):
   * the Chapter D rule that reads one moves it to a field of its own.
   */
  counterNotes?: string[];
}

/** The Vehicle Listing's Type codes (ASLRB Chapter H Listings Key), plus horse-drawn transport (D12) and Aerosans (D17). */
export type VehicleClass = 'Tt' | 'LT' | 'MT' | 'HT' | 'AG' | 'TD' | 'ht' | 'SC' | 'AC' | 'SPA' | 'SP' | 'AA' | 'tr' | 'APC' | 'SPDC' | 'MC' | 'wagon' | 'aerosan';

/**
 * A vehicle's US# (ASLRB A1.6): 4 for a 5/8" counter, 5 for one classified as large or very large (red H, AF or M#).
 */
export const vehicleUsNumber = (d: Pick<VehicleDef, 'targetSize'>): number => (d.targetSize === 'large' || d.targetSize === 'veryLarge' ? 5 : 4);

/**
 * A stand-in for pieces a viewer may not inspect: a redacted view (`redactState`) replaces an enemy's concealed
 * stack by one piece of this def, so the board shows a "?" counter where the stack is and nothing else about it.
 * `big` marks a 5/8" counter (the stack holds a Gun). No rule treats it as a unit: `mmc`/`smc`/`isPersonnelDef`
 * are false for it.
 */
export interface UnknownDef extends CounterBase {
  kind: 'unknown';
  big?: boolean;
}

/**
 * A Horse counter (ASLRB A13.1, A13.7): carries Personnel as Cavalry, 12 MF (16/20 when Galloping, A13.36). `size` is the
 * capacity it carries: 3 a squad, 2 a HS or crew, 1 a SMC (A13.32).
 */
export interface HorseDef extends CounterBase {
  kind: 'horse';
  size: 1 | 2 | 3;
  mf: number;
}

export type CounterDef = MmcDef | SmcDef | SwDef | GunDef | VehicleDef | HorseDef | UnknownDef;

/** The def id of the "?" stand-in (registered in every counter set). */
export const UNKNOWN_DEF_ID = '?';
export const UNKNOWN_DEF: UnknownDef = { id: UNKNOWN_DEF_ID, kind: 'unknown', nationality: '?' };

/** Terrain. Numbers are data; how they're used is decided by rule modules. */

export type LosEffect = 'none' | 'hindrance' | 'obstacle';

export interface TerrainDef {
  id: string;
  name: string;
  /** Infantry MF to enter. */
  mf: number;
  tem: number;
  los: LosEffect;
  /** Counts as Open Ground for FFMO/Interdiction. */
  openGround: boolean;
  /** Inherent terrain: the whole hex including hexsides has the effect. */
  inherent?: boolean;
  /** Valid rout destination ("building or woods"). */
  routShelter?: boolean;
  /** Building or woods for rally -1 DRM. */
  rallyCover?: boolean;
  /** Ambush may occur in it although it is no rally cover (ASLRB B24: rubble "is considered a building for Ambush"). */
  ambush?: boolean;
  /** A road through the hex is no road: entering costs the terrain's MF whatever the hexside (ASLRB B24.4 rubble). */
  blocksRoad?: boolean;
  /**
   * Height of the obstacle in levels (ASLRB A6.2: woods and a Single Story House 1, B13.2, B23.21; rubble ½, B10.1; an
   * orchard 1, but only in season and only to a LOS to/from a higher elevation, B14.2). Read only by the full ASL LOS
   * between heights (`GameMap.losAt`); a hex's `MapHex.obstacleHeight` overrides it.
   */
  height?: number;
  /**
   * Burnable Terrain (ASLRB B25.1, the Terrain Chart's Kindle #/Spread # column): the Final DR needed to Kindle a Flame
   * in it (B25.11) and for a Flame to become a Blaze or a Blaze to spread into it (B25.151, B25.6). Absent for terrain
   * that cannot burn (Open Ground, roads). Read only by the full ASL Fire rules.
   */
  fire?: { kindle: number; spread: number };
  // ---- SK4 8.2 PTO Terrain (the PTO Terrain Effects Chart); 8.3 Concealment Terrain.
  /** Concealment Terrain (SK4 8.3, the chart's red entries): a unit may set up or gain "?" in it. */
  concealment?: true;
  /** Mortar fire into it takes Air Bursts (SK4 1.1.1: woods; 8.2.1 jungle): -1 instead of the TEM, Residual FP a column up. */
  airBursts?: true;
  /** TEM a Mortar's fire gets instead of `tem` (Dense jungle -1 vs Infantry or CE vehicles, 8.2.1). */
  mortarTem?: number;
  /** TEM a DC or Ordnance HE attack gets instead of `tem` vs an unarmored target (bamboo -1, 8.2.1); its Residual FP is a column up. */
  heTem?: number;
  /** Infantry stacking limit in squad equivalents where it is below the usual 3 (Dense jungle and bamboo 2, unless a road or building is in the hex). */
  stackingSe?: number;
  /** No multi-hex Fire Group with a unit in another hex of this group (Dense jungle, kunai, bamboo: 8.2). */
  noMultiHexFg?: true;
  /** Recovery drm in the hex (jungle, kunai, bamboo +2, 8.2). */
  recoveryDrm?: number;
  /**
   * A Water Obstacle (ASLRB B21.1): a pond, river, canal or lake. Entry only by bridge, boat or amphibian (B21.4), fording a
   * river (B21.41), or over ice (B21.6). Read only by the full ASL water rules (`asl/water.ts`).
   */
  waterObstacle?: 'pond' | 'river' | 'canal' | 'lake';
  /** Ambush drm the ATTACKER (the side that advanced in) adds in the hex (jungle, kunai, bamboo +1, 8.2). */
  ambushAttackerDrm?: number;
  /** An obstacle to a LOS between two hexes at different levels (palm trees), a Hindrance to one on a level. */
  obstacleBetweenLevels?: true;
  /** Hinders only where the LOS crosses the hex's building depiction (huts): the rest of the hex is open. */
  artHindrance?: true;
  /** Counts as a building for Victory Conditions, Mortar fire, AFV entry (huts). */
  building?: true;
  /** Bamboo (8.2.1): entering costs all of an Infantry unit's MF and ends with CX and Pin. */
  allMf?: true;
}

/** One hex of an assembled scenario map. */
export interface MapHex {
  id: HexId;
  board: string;
  /** Column letter(s) and row as printed, e.g. "K", 2. */
  colLabel: string;
  row: number;
  cube: Cube;
  terrain: string;
  /** Extra features, e.g. "road:dirt", "road:paved", "woods-road". */
  features: string[];
  /** Building id for multi-hex buildings (Control, rout "same building"). */
  buildingId?: string;
  /**
   * A building's levels (ASLRB B23.21–23): `upper` is how many levels it has above ground, `stairwell`
   * whether the hex has a printed one or the inherent stairwell of a Two Story House. Absent for a
   * ground-level-only building. Full ASL only: the Starter Kit keeps one Location per hex (`'hex.locations'`).
   */
  building?: { upper: 0 | 1 | 2; stairwell?: 'printed' | 'inherent' };
  /**
   * The hex's obstacle height in levels where it differs from its terrain's (`TerrainDef.height`): a Two Story
   * House is a 1½-level obstacle, a Multi-Story Building 2½ (ASLRB B23.22–23). Filled by the importer.
   */
  obstacleHeight?: number;
  /**
   * Wooden building hexes: how many separate building depictions the hex holds and whether any of them continues
   * into another hex (from the importer). SK4 8.2: under PTO Terrain a wooden building hex with at least two separate
   * buildings and no partial depiction is a hut.
   */
  buildings?: number;
  partialBuilding?: true;
  /** Hexsides (0–5) its obstacle depiction touches (test maps; boards measure it from their art: `GameMap.bypassSides`). */
  bypassBlocked?: number[];
  /** Hexsides (0–5) closed to Vehicular Bypass (test maps; boards measure it: `GameMap.vbmSides`); `bypassBlocked` when absent. */
  vbmBlocked?: number[];
  /** Half hexes along the board edge. */
  halfHex?: boolean;
  /** Full-level elevation of the hex (SK4 1.1.1 Hills); ground level when absent. */
  elevation?: number;
  /** Virtual hex just off the map edge, where entering units set up (never part of `hexes()`). */
  offboard?: boolean;
  /** Board-local column index; only needed where there is no printed column (offboard hexes). */
  col?: number;
}

/** One end of a LOS with heights (ASLRB A6.2): a hex, the absolute height of the viewer in levels, and optionally a vertex. */
export interface LosEnd {
  hex: HexId;
  height: number;
  /**
   * A corner of the hex (0–5, see `hexCorners.ts`) the thread is traced to or from instead of the centre dot: a unit in
   * Bypass (ASLRB A4.34, A6.12). The hex's own terrain then blocks a thread crossing its interior (A6.2).
   */
  vertex?: number;
  /**
   * A hexside (0–5) whose road crossing the thread is traced to instead of the centre dot: a unit that entered a
   * non-Open Ground hex at the road rate (ASLRB A4.132 target point b). Where the LOS data knows the road depiction the
   * point is where it meets the hexside, else the middle of the hexside.
   */
  side?: number;
}

/**
 * A Half-Level obstacle along a hexside (full ASL: a roadblock, B29.2; walls and hedges, B9, when a board has them): the
 * hexside `k` of hex `a` (vertex `k` to vertex `k + 1`, numbered as `sideToward` does), `b` the hex across it, `level` its
 * base level (the higher of the two hexes' Base Levels: a Hillside wall, B9.6, B29.4), and the extension segments from a
 * vertex of the hexside (a corner index of `a`) to the centre dot of a woods/building hex at that vertex (B29.2).
 */
export interface HexsideObstacle {
  id: string;
  kind: 'roadblock' | 'wall' | 'hedge';
  a: HexId;
  b: HexId;
  k: number;
  level: number;
  /** The two hexes are at different Base Levels (B9.6): only the higher hex's units are behind it. */
  hillside: boolean;
  tem: number;
  extension: { hex: HexId; vertex: number }[];
}

/** How a LOS thread met a hexside obstacle (`LosResult.hexsides`): crossed it, ran along it, or ended at one of its vertices. */
export interface HexsideCrossing {
  id: string;
  /** The thread crosses the hexside (its vertices included) between its ends. */
  crossed: boolean;
  /** The thread runs exactly along the hexside (B9.2, B9.42). */
  along: boolean;
  /** The thread ends at a vertex of the hexside: the hex of the obstacle (`a` or `b`) on whose side the other end lies, or null when on the line (B9.42). */
  vertexFrom?: HexId | null;
  /** The thread crosses an extension segment (B29.2), whose hex is named. */
  extension?: HexId[];
}

/** What a LOS between heights needs to know beyond the map: the season makes an orchard an obstacle (ASLRB B14.2). */
export interface LosAtOptions {
  /** Orchards are in season (April–October, or as an SSR says): a one-level obstacle to a LOS to/from a higher elevation. */
  orchardInSeason?: boolean;
  /**
   * Blind Hex rules off (A6.4, B10.23): a Snap Shot is traced to a hexside "even if that hexside is part of a Blind hex"
   * (ASLRB A8.15); obstacles still block.
   */
  noBlind?: boolean;
  /**
   * Hexes rubbled during play (ASLRB B24.2), with the height in levels of the Inherent half-level obstacle the whole hex
   * now is (`hex`) and, when the building art still stands over an intact ground level, that art's own height (`art`).
   * The tracers treat such a hex as an Inherent obstacle of those heights whatever its printed terrain.
   */
  rubbled?: Record<HexId, { hex: number; art?: number }>;
  /** Full ASL: hexside obstacles to test the thread against (B9.2, B29.2). None in the Starter Kit. */
  hexsides?: HexsideObstacle[];
  /** Only whether the LOS is clear is wanted: a blocked thread is not traced again to see if it is blocked only just (`near`). */
  clearOnly?: boolean;
}

export interface LosResult {
  clear: boolean;
  /** Intervening hexes (not firer/target) whose terrain the thread crossed, in order. */
  crossed: { hex: HexId; terrain: string; inherentHexside?: boolean }[];
  /**
   * Blocked, but only just: a thread a few pixels to either side would be clear. A player may
   * reasonably believe such a LOS exists, so fire may be declared along it (and wasted).
   */
  near?: boolean;
  /** Blocked by higher ground: a hill in the way, or a second Crest Line between elevations (SK4 3.2.1). */
  crest?: boolean;
  /** Where the thread met the obstacle, in map pixels (pixel LOS only), for showing the player. */
  blockedAt?: { x: number; y: number };
  /**
   * What blocked a LOS between heights (`losAt`): the obstacle's hex and terrain ('hill' for higher ground), and
   * `blind` when the LOS passed over it but the lower end is in one of its Blind Hexes (ASLRB A6.4, B10.23).
   */
  obstacle?: { hex: HexId; terrain: string; blind?: boolean; hexside?: [HexId, HexId] };
  /** Full ASL: every hexside obstacle the thread crossed, ran along or ended at, blocked or not (B9.3, B9.42, A8.26). */
  hexsides?: HexsideCrossing[];
  /**
   * The firer's and target's own hexes whose woods depiction the thread crosses (pixel LOS only). A unit
   * that entered a Woods-Road hex along the road keeps the woods TEM against a LOS that crosses a green
   * woods symbol there (SK1 1.1.1 Woods-Road, ASLRB B13.31).
   */
  woods?: HexId[];
  /**
   * The firer's and target's own Orchard-Road hexes in which the thread leaves the road depiction. A unit that entered
   * such a hex along the road is subject to FFMO only against a LOS that stays on the road there (SK4 1.1.1
   * Orchard-Road, ASLRB B14.6). Grid LOS judges it by the road hexside the line leaves the hex through.
   */
  orchard?: HexId[];
}

/**
 * Assembled map for a scenario. Implementations come from the content package
 * (VASL-derived terrain + LOS); rules only rely on this interface.
 */
export interface GameMap {
  hex(id: HexId): MapHex | undefined;
  hexes(): Iterable<MapHex>;
  /** A hex with terrain but on no board, out of `hexes()` (S70's Connection Location; `HexGridMapOptions.hiddenHexes`). */
  isHidden?(id: HexId): boolean;
  neighbors(id: HexId): HexId[];
  distance(a: HexId, b: HexId): number;
  /** Center-dot to center-dot LOS against permanent terrain only (counters such as Smoke are rules-level). */
  los(from: HexId, to: HexId, opts?: { clearOnly?: boolean }): LosResult;
  /**
   * Intervening hexes (not `from`/`to`) along the straight line between two centre dots, one entry per
   * step: two hexes where the line runs exactly along their common hexside. For counters (Smoke).
   */
  lineSteps?(from: HexId, to: HexId): HexId[][];
  /** Pixel-accurate LOS (elevation under the thread is known) or the hex-level approximation. */
  losMode?: 'pixel' | 'grid';
  /** Hexes along a map edge, e.g. for entry/exit. */
  edge(edge: string): HexId[];
  /** True if the two hexes share a hexside crossed by a road. */
  roadHexside?(a: HexId, b: HexId): boolean;
  /** True if the two hexes share a hexside crossed by a path (SK4 8.2: a PTO Terrain Woods-Road). */
  pathHexside?(a: HexId, b: HexId): boolean;
  /** Virtual offboard hexes along an edge (scenario directions), where entering units set up. */
  offboard(edge: string): MapHex[];
  offboardHex(id: HexId): MapHex | undefined;
  /** Neighbours of an offboard hex: map hexes it can enter, and offboard hexes along the same edge. */
  offboardNeighbors(id: HexId): { onboard: HexId[]; offboard: HexId[] };
  /** Hexside terrain between two adjacent hexes (walls, hedges, bocage, rowhouse walls, cliffs); none on boards t–z. */
  hexside?(a: HexId, b: HexId): { kind: 'wall' | 'hedge' | 'bocage' | 'rowhouse' | 'cliff' }[] | undefined;
  /**
   * The Depression hexsides of a Depression hex (ASLRB A6.3: "a hexside along which a Depression is drawn"): bit k for
   * hexside k (`hexCorners.ts`); 0 for any other hex.
   */
  depressionSides?(hex: HexId): number;
  /** The cliff hexsides of the map (ASLRB B11.1), each with its higher hex `a` and that hex's hexside `k` toward `b`. */
  cliffSides?(): readonly { a: HexId; b: HexId; k: number }[];
  /** Every printed wall, hedge and bocage hexside of the map (ASLRB B9.1, B9.51); none on boards t–z. */
  hexsideFeatures?(): readonly { a: HexId; b: HexId; kind: 'wall' | 'hedge' | 'bocage' }[];
  /** The hexsides of a woods/building hex open to Bypass (ASLRB A4.3): bit k for hexside k (`hexCorners.ts`); 0 otherwise. */
  bypassSides?(hex: HexId): number;
  /** The hexsides of a woods/building hex open to Vehicular Bypass (ASLRB D2.3): bit k for hexside k; 0 otherwise. */
  vbmSides?(hex: HexId): number;
  /**
   * The lower-level Crest Line hexsides of a hill hex (ASLRB D4.22: "contiguous, completely-lower-level Crest Line
   * hexsides"): bit k for hexside k (`hexCorners.ts`) when the ground all along it, just beyond the hex, is lower than the
   * hex's level. 0 for a hex below level 1 or with no lower hexside.
   */
  crestSides?(hex: HexId): number;
  /**
   * LOS between two ends at given heights (full ASL: ASLRB A6.2, A6.4–A6.43, B10.2–B10.23, B14.2). Obstacles have
   * heights, a higher end may see over them (subject to Blind Hexes) and Hindrances count only between same-level
   * ends. `crossed` lists only the Hindrances that apply. The Starter Kit never calls it: it keeps `los()`.
   */
  losAt?(from: LosEnd, to: LosEnd, opts?: LosAtOptions): LosResult;
}

/** Fire tables. Columns are FP values; rows are final DR results. */
export interface IftResult {
  kind: 'KIA' | 'K' | 'MC' | 'NMC' | 'PTC' | 'none';
  /** KIA count, K/# MC modifier, #MC modifier. */
  n?: number;
}

export interface Tables {
  /** IFT columns in ascending FP order, e.g. [1, 2, 4, 6, 8, 12, 16, 20, 24, 30, 36]. */
  iftColumns: number[];
  /** iftResult(column, finalDR) */
  ift(column: number, finalDr: number): IftResult;
  /** CC kill number for an odds column label such as "1:2", "3:2", "2:1". */
  ccKill(odds: string): number;
  /** Hand-to-Hand Close Combat Chart kill number for the same columns (SK4 8.1.8.4: each two higher). */
  ccKillHth(odds: string): number;
  /** Ordered list of odds columns (worst to best); "<a:b" / ">a:b" mark the open-ended ends. */
  ccOddsColumns: string[];
  /**
   * Leader Creation Table: original dr (the table applies its own drms) -> leader def id (or null).
   * `ccColumnsBelowEven`: for a promotion from a CC attack, how many odds columns below 1:1 it was
   * made at (-1 drm each; SK4 CC example). `extraDrm`: further drm a ruleset adds (full ASL: A18.2's Morale Level ≥ 8).
   */
  leaderCreation(nationality: string, unitMorale: number, dr: number, broken?: boolean, ccColumnsBelowEven?: number, extraDrm?: number): string | null;
  /**
   * To Hit Chart (SK4 3.2.4): the Gun's row (by counter def) at a range and Target Type, or null when
   * the Gun has no entry (beyond its range, or a Target Type it cannot use, e.g. AP-only on the ATT).
   */
  toHit(def: GunDef, targetType: 'ITT' | 'ATT' | 'VTT', range: number): ToHitEntry | null;
  /** IFT column the Gun's HE/AP attacks are resolved on (the chart's "FP Column"); null when it cannot fire that way. */
  gunColumn(def: GunDef, targetType: 'ITT' | 'ATT' | 'CH'): number | null;
  /** To Kill number (SK4 7.9) of a hit by this weapon with this ammunition at this range, before Armor Factors; null when the tables have none. */
  toKill(def: GunDef, ammo: 'AP' | 'APCR' | 'APDS' | 'HEAT' | 'HE', range: number): number | null;
}

/** One cell of the To Hit Chart: black and (when listed) red TH#, with the Critical Hit numbers. */
export interface ToHitEntry {
  black: number;
  ch: number;
  red?: number;
  chRed?: number;
}

export interface SideSetup {
  side: SideId;
  nationality: string;
  /** Every nationality the side fields when it mixes counter sets (e.g. British and Allied Minor); `nationality` is the first. */
  nationalities?: string[];
  elr: number;
  /** A nationality's own ELR where the card prints one per group (S9: Americans 5, British 3); others use `elr`. */
  elrs?: Record<string, number>;
  /**
   * Full ASL: the country the side's Allied Minor counters stand for (ASLRB A25.9: Greek or Yugoslav forces opposing an
   * all-Italian OB have their broken MMC's Morale one higher).
   */
  minorNation?: MinorNation;
}

/** The minor countries whose forces the Allied Minor counters represent (ASLRB A25.9, footnote 43). */
export type MinorNation = 'polish' | 'belgian' | 'dutch' | 'norwegian' | 'greek' | 'yugoslav';

export interface Statics {
  map: GameMap;
  counters: Record<string, CounterDef>;
  terrain: Record<string, TerrainDef>;
  tables: Tables;
  scenario: ScenarioDef;
}

/** What falls or hangs in the air (ASL E3): clear skies, overcast, rain, falling snow, fog or mist. */
export type Sky = 'clear' | 'overcast' | 'rain' | 'fallingSnow' | 'fog' | 'mist';
/** The ground's condition (ASL E3): as printed, mud, Ground Snow (E3.72) or Deep Snow (E3.73). */
export type Ground = 'normal' | 'mud' | 'snow' | 'deepSnow';
/** Scenario (card compass) direction the wind blows from. */
export type WindFrom = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
/** How hard the wind blows (ASL E3.5): none, a mild breeze, heavy winds, or gusts. */
export type WindForce = 'calm' | 'breeze' | 'heavy' | 'gusts';

/** Environmental Conditions (ASLRB B25.5, the EC Chart): the ground's dryness, a DRM to Kindling and Spreading Fire. */
export type Ec = 'snow' | 'mud' | 'wet' | 'moist' | 'moderate' | 'dry' | 'veryDry';

/** The weather in play: sky, ground and wind. Kept in the game state, shown on the HUD, changed by rules. */
export interface Weather {
  sky: Sky;
  ground: Ground;
  /**
   * `dir`: the hexside of the hex grid the wind blows toward, numbered as a Random Direction dr (ASLRB B.8: 1 is the
   * hexside holding the grid coordinate, clockwise from there), where a card fixes it. Read by the full ASL wind rules.
   */
  wind: { from: WindFrom; force: WindForce; dir?: number };
  /**
   * Full ASL: the precipitation has grown heavier (a second Wind Change DR ≥ 10 while it falls, ASLRB E3.51, E3.71): the
   * Mist DRM is +1 at six hexes or less too, and one more beyond. Off when it stops.
   */
  intense?: true;
}

/**
 * The rulebook a scenario plays under: the Starter Kit rules, or full ASL (the SK modules plus the
 * ASL modules that extend, suppress or replace them). The lobby offers each in its own room;
 * @asl/platform's `RulesetId` names the same two.
 */
export type ScenarioRuleset = 'starter-kit' | 'full-asl';

/** The rulebook a scenario plays under, its default filled in. */
export const scenarioRuleset = (s: Pick<ScenarioDef, 'ruleset'>): ScenarioRuleset => s.ruleset ?? 'starter-kit';

/** The theatres of the war, as the service decorations group scenarios. */
export type Theatre = 'nw-europe' | 'eastern-front' | 'mediterranean' | 'pacific';

/**
 * The US Army's WW2 campaigns (the battle stars on the campaign medals), named for the campaign a scenario's date and
 * place fall in.
 */
export type Campaign =
  | 'sicily' | 'rome-arno' | 'normandy' | 'northern-france' | 'southern-france' | 'rhineland' | 'ardennes-alsace'
  | 'guadalcanal' | 'india-burma' | 'western-pacific' | 'luzon';

/** Battles with a decoration of their own, beyond the campaigns. */
export type Battle = 'stalingrad' | 'market-garden';

/** The army a side fields. Several share a counter nationality: the Free French and Canadians use the British counters. */
export type Army =
  | 'american' | 'german' | 'russian' | 'british' | 'canadian' | 'free-french' | 'italian' | 'greek' | 'dutch' | 'japanese' | 'chinese';

/**
 * Where a scenario stands in the war, for the service decorations: its theatre, the US campaign its date and place
 * fall in, a battle with its own decoration, and each side's army where its counter nationality does not settle it.
 */
export interface ScenarioService {
  theatre: Theatre;
  campaign?: Campaign;
  battle?: Battle;
  armies?: Record<SideId, Army>;
  /** A Campaign Game: its campaign key, which the campaign decorations count when it is played to its end. */
  campaignGame?: string;
}

/** Scenario data (the card's content encoded as data; never the card image). */
export interface ScenarioDef {
  id: string;
  title: string;
  /** The rulebook it plays under; left out, the Starter Kit rules. */
  ruleset?: ScenarioRuleset;
  /** The product the scenario card comes from (a ProductDef id in @asl/content), e.g. 'sk1'. */
  product?: string;
  /** The card's scenario number as printed, e.g. 'S1' or 'A23'. */
  number?: string;
  /**
   * 'coming-soon' catalogues a scenario whose content the engine cannot play yet (another
   * Starter Kit's counters, boards or rules); `needs` says what, for the lobby. Such a scenario
   * carries its card's facts (title, dateline, designer, sides) but no forces or victory data.
   */
  status?: 'playable' | 'coming-soon';
  /** Kept from players: out of the lobby and atlas in production and refused by the production server; a build against the emulators lists and plays it (the test beds, a demo not ready yet). */
  devOnly?: true;
  needs?: string[];
  /** `columns` limits the playable hexrows of a board, e.g. ['A', 'V']. */
  /** `rows`: the playable hex numbers when the card cuts a board across ("hexes A-Q numbered ≤ 6"). */
  /**
   * `art`: board art this scenario's map draws beyond what its rules pick (packages/content/src/boardArt.ts): `base`, a
   * whole other drawing of the board (a scenario map with a river drawn in); `overlays`, transparent layers laid on it in
   * order (woods drawn as rubble). Each names one of the board's art layers.
   */
  boards: { board: string; position: string; shape?: BoardShape; rotation?: 0 | 180; columns?: [string, string]; rows?: [number, number]; art?: { base?: string; overlays?: string[] } }[];
  /**
   * Which board-relative side (row 1 = N, column A = W) each scenario direction names, when the
   * card's north arrow is not the boards' own north. Edges in forces / VC use scenario directions.
   */
  compass?: Record<'N' | 'E' | 'S' | 'W', 'N' | 'E' | 'S' | 'W'>;
  turns: number;
  /**
   * Online clock scale per decision class (1 = the pace's own; @asl/platform `ClockProfile`): a scenario or campaign
   * date that sets up a great many units gets more time for its setup.
   */
  clock?: Partial<Record<'turn' | 'interrupt' | 'setup' | 'refit', number>>;
  /** True when the final turn is half (only the first mover plays). */
  halfFinalTurn: boolean;
  /** Month number (for grain season etc.). */
  month: number;
  /**
   * Weather at the start, where the card sets it; what is left out takes the default (clear,
   * dry ground, a mild breeze from the west). Special rules change it during play.
   */
  weather?: Partial<Weather>;
  /** Environmental Conditions where the card states them (ASLRB B25.5); otherwise the EC Chart dr decides. Full ASL only. */
  ec?: Ec;
  firstSide: SideId;
  /**
   * "Roll Die to Determine Who Moves First" (Turn Record Chart): one dr as the set-up ends, seen by both players, so each
   * sets up without knowing who moves first (`sk1/firstSideRoll.ts`); the side it gives is then `firstSide`. Until then
   * `firstSide` is the card's first-listed side, and nothing played may depend on it.
   */
  firstSideRoll?: true;
  /**
   * `san`: the side's Sniper Activation Number (ASLRB A14.1), as the card prints it, never more than 7. In full ASL a SAN
   * of 2 or more gives the side a Sniper (A14.01, `asl/sniper.ts`); the Starter Kit has none (a card's sniper is the
   * `sniper-attack` SSR).
   */
  sides: (SideSetup & { name: string; setupFirst?: boolean; san?: number })[];
  /**
   * "Simultaneous Set Up" (Turn Record Chart): neither side sees where the other's units are placed until both have set up
   * (ASLRB A2.9; online the server shows a side's placed units to the other only once the setup is over).
   */
  simultaneousSetup?: true;
  /** How the card names a nationality's units when it differs from the counter set's name, e.g. { al: 'Greek' }. */
  nationalityNames?: Record<string, string>;
  forces: ScenarioForce[];
  victory: VictoryCondition[];
  /**
   * Scenario special rules: module ids (+params) added to the ruleset. The module 'text' is a
   * rule the engine does not enforce, shown to the players as written.
   */
  /**
   * The card's special rules in order, each applied by its module. `part`: a further effect of the rule listed
   * before it (S17 SSR 2: Assault Fire, then no Cower), with no text of its own and no number on the card.
   */
  ssr: { module: string; params?: Record<string, unknown>; text?: string; part?: boolean }[];
  /**
   * Where a side may leave the map (besides the edge of its exitVp condition): along an edge, or
   * through listed hexes, from a turn on. Exiting is only possible where a rule here allows it.
   */
  exits?: ExitRule[];
  /** Hexes a side Controls at the start ("All hill hexes are controlled by the Germans at the beginning of the game"). */
  initialControl?: { side: SideId; hexes: HexId[] }[];
  /** Balance options (one per side); applied before the game starts with `applyBalance`. */
  balance?: ScenarioBalance[];
  /** Balance options in effect in this game (filled in by `applyBalance`). */
  appliedBalance?: ScenarioBalance[];
  /** Scenario designer, as credited on the card. */
  designer?: string;
  /** The card's credit line verbatim when it is not "Scenario Design", e.g. "Scenario Concept: …". */
  credit?: string;
  /** The card's victory conditions, word for word. `victory` is the engine's reading of them. */
  victoryText?: string;
  /**
   * "Any other result is a draw" (B): when conditions of both sides hold at game end the game is a draw (by default the first
   * met in card order wins).
   */
  victoryTies?: 'draw';
  /** "Any other result is an American victory" (I): the winner when no condition holds, whatever conditions each side has. */
  defaultWinner?: SideId;
  /**
   * A combined scenario (C: "Victory is based upon satisfying the Victory Conditions of ASL Scenarios A and B"): each part is
   * the conditions of `victory` at those indexes, judged as a scenario of its own (a win for one side or a draw); the side
   * with more parts won wins, a draw otherwise; a side winning every part has a decisive ("double") victory.
   */
  victoryParts?: { label: string; of: number[]; ties?: 'draw'; defaultWinner?: SideId }[];
  /** Where and when the action takes place, as the card's dateline gives them, e.g. "Vierville, France" and "7 June 1944". */
  place?: string;
  date?: string;
  /** The ground the map covers, as longitude/latitude corners (approximate), for the atlas to outline. */
  mapArea?: [number, number][];
  /** Theatre, campaign, battle and armies, for the service decorations. Every scenario players can play has one. */
  service?: ScenarioService;
  /** The card's historical introduction and aftermath. Paragraphs are separated by blank lines. */
  history?: string;
  aftermath?: string;
  /**
   * The card's photograph, as a path under the asset base (served from `assets-local/` in
   * development; the photographs are not in the repo, see README). Hidden when the file is missing.
   */
  photo?: { src: string; caption?: string; credit?: string };
  /** Other notes from the card that are not rules: board configuration remarks and the like. */
  notes?: string[];
  /**
   * A Campaign Game played as one game (`campaign/`): its CG Dates, Refit Phase and purchases. The scenario's own turns,
   * sides and first side are the first date's; each later date's are `statics(env).scenario` once it begins.
   */
  campaign?: CampaignDef;
}

export interface ScenarioBalance {
  side: SideId;
  /** The card's balance provision, word for word. */
  text: string;
  /** Set when the engine cannot offer this provision yet (and why); it is shown but cannot be chosen. */
  unavailable?: string;
  changes: (
    | { op: 'removeVictoryHex'; hex: HexId }
    /** Replace the hexes (and their label) of the victory condition at `index` ("Change the Victory Conditions to read ≤ 3 hexes from S6"). */
    | { op: 'setVictoryHexes'; index: number; hexes: HexId[]; hexesLabel?: string }
    /** "Change the number of buildings in the Victory Conditions to 8 instead of 9" (S26): the `atLeast` of victory condition `index`. */
    | { op: 'setVictoryAtLeast'; index: number; atLeast: number }
    | { op: 'addUnits'; force: string; def: string; count: number }
    /**
     * "Add one Hero to any German group" (ASLRB A15.2's hero as a balance): a force of its own that joins one of `forces`
     * (`ScenarioForce.joinsAnyOf`): its units set up with the group the player places them with, in that group's setup
     * step and area. `group` names it in the setup tray.
     */
    | { op: 'addUnitsToAnyForce'; forces: string[]; def: string; count: number; group?: string }
    /** Take `count` counters of a def out of a force (ones carrying no SW first). */
    | { op: 'removeUnits'; force: string; def: string; count: number }
    /** Replace `count` counters of one def in a force with another def (units, or the SW they carry). */
    | { op: 'swapUnits'; force: string; from: string; to: string; count: number }
    /** "Add four “?” counters to the Japanese OB" (S70): more concealment counters for a force (`ForceDef.concealment`). */
    | { op: 'addConcealment'; force: string; count: number }
    /** Give `count` more SW of def `sw` to units of def `to` in a force. */
    | { op: 'addSw'; force: string; sw: string; to: string; count: number }
    /** Change the game length. */
    | { op: 'setTurns'; turns: number; halfFinalTurn: boolean }
    /** Change the victory points a side must exit. */
    | { op: 'setExitVp'; side: SideId; vp: number }
    /** "Increase British VP requirements to 11" (S17): the `vp` of victory condition `index`. */
    | { op: 'setVictoryVp'; index: number; vp: number }
    /** Take `count` SW of def `sw` away from the units of a force that carry them. */
    | { op: 'removeSw'; force: string; sw: string; count: number }
    /** Delete the scenario's special rule at `index` (0-based, as numbered on the card minus one). */
    | { op: 'removeSsr'; index: number }
    /** Add a special rule ("Allow Sewer Movement by Russian units": the `sewers` module with the granted sides, ASLRB B8.1). */
    | { op: 'addSsr'; module: string; params?: Record<string, unknown>; text?: string }
    /** Move an entering force's entry turn ("The Turn 4 reinforcements enter on Turn 3"). */
    /** `noRoll`: the force no longer rolls to enter (LMA7 balance: "the reinforcements arrive from the first turn"). */
    /** `orLater`: the force may now enter "on/after" that turn (a balance moving reinforcements earlier, on/after). */
    | { op: 'setEntryTurn'; force: string; turn: number; noRoll?: boolean; orLater?: true }
    /** Change the entry dr a provisional force needs on one turn ("Change the entry DR to 3 on Turn 2"). */
    | { op: 'setEntryDr'; force: string; turn: number; dr: number }
    /** Change the playable hexrows of a board ("Reduce the playing area to A-Y"). */
    | { op: 'setColumns'; board: string; columns: [string, string] }
    /** "The Russians may use their full MP on Turn 1": the force enters with `mp` MP already expended (0 = none). */
    | { op: 'setMpSpent'; force: string; mp: number | 'half' }
    /** Merge parameters into the special rule at `index` ("Reduce all VP values on Chart 1 by 2" → `{ vpAdd: -2 }`). */
    | { op: 'patchSsr'; index: number; params: Record<string, unknown> }
    /** Merge fields into the victory condition at `index` (S31: "Delete 'and same hex fire counts triple'" → `{ tpbf: false }`). */
    | { op: 'patchVictory'; index: number; params: Record<string, unknown> }
    /** "Increase the U.S. ELR to 4", "Lower Russian ELR to 2": the side's ELR (ASLRB A19.1). */
    | { op: 'setElr'; side: SideId; elr: number }
    /** "Add one Russian 8-1 armor leader to the Russian OB": an Armor Leader (ASLRB D3.4) for a force's AFV. */
    | { op: 'addArmorLeader'; force: string; def: string }
    /** "Replace the 9-1 armor leader with a 10-2 armor leader": one of a force's Armor Leaders exchanged. */
    | { op: 'swapArmorLeader'; force: string; from: string; to: string }
  )[];
}

export interface ScenarioForce {
  /** Optional id, referenced by balance options. */
  id?: string;
  /**
   * The card's heading for this group of units (e.g. "Elements of 1058th Grenadier Regiment").
   * When a scenario provides these, the setup tray lays its counters out group by group, each
   * under its own heading and setup instruction, like the card; otherwise it shows one flat list.
   */
  group?: string;
  side: SideId;
  /**
   * "Set up last": the force is placed in a second setup decision of its side, after every side's
   * first (S16: the Free French 2nd Company sets up after the Germans, who set up after the 3rd).
   * A number places the forces of both sides in numbered steps, lowest first, each step of a side its own decision ("Elements
   * of the 308th Rifle Division set up first ... 389th Infantry Division set up second ... 295th Rifle Division set up
   * last": 1, 2, 3); a force without one is in step 0, before every numbered step, and 'last' after all of them.
   */
  setupStage?: 'last' | number;
  /**
   * "Add one Hero to any German group": the forces (by id) this one joins, one of them, the player's pick. Its units set up
   * with the group they are placed with, in that group's setup step and area: offered in the earliest of the groups'
   * steps, and a unit left unplaced there waits for the next of them (placed by the last). `setupStage` is the earliest.
   */
  joinsAnyOf?: string[];
  /** Counter def id → count. */
  units: { def: string; count: number; withSw?: string[] }[];
  /**
   * A Campaign Game force: the CG Date whose start brings it (0: brought only by a rule, a purchased group's template),
   * the Reinforcement Group it is the template of, and how its units may come in (`campaign/types.ts`).
   */
  cg?: { date: number; rg?: string; arrive?: 'areas' | 'enter' | 'areasOrEnter' };
  /**
   * Full ASL: the force's Armor Leaders (ASLRB D3.4, D3.41), by counter def id. Never placed: each is assigned to one of the
   * force's AFV on a side record, after its setup (or as the force is placed or due to enter, for a reinforcement).
   */
  armorLeaders?: string[];
  /** Concealment counters the card gives this force (SK4 8.3: "a concealment counter provided in its OB"): one per stack set up in Concealment Terrain. */
  concealment?: number;
  /**
   * Full ASL: weapons of these defs the card's OB shows on their dm side ("dm HMG"): they start the scenario dismantled, the
   * owner's option of ASLRB A9.8 taken by the card.
   */
  dm?: string[];
  /**
   * Full ASL: "The dm .50-cal HMG must set up as a Passenger in the Jeep" (SSR): the force's unpossessed weapons of `defs`
   * start aboard its vehicle of def `vehicle` in their hex, loose in it (ASLRB D6.4: an unarmored vehicle may hold a SW with
   * no Passenger beside it). A fixed setup only.
   */
  aboard?: { defs: string[]; vehicle: string };
  /** The setup instruction mandates concealment, regardless of terrain or enemy LOS (e.g. S68). */
  setupConcealed?: boolean;
  /** Setup constraint, e.g. on board in listed hexes / rows, or entering on a turn. */
  /** `description` is the card's setup instruction, word for word, where the data form paraphrases it. */
  /**
   * `provisional` marks provisional (SSR) reinforcements (SK1 3.1 a): from `turn` on, the
   * ATTACKER rolls a dr at the start of each of their Rally Phases and the force is due to enter
   * that Player Turn only on a success. 'drBelowTurn': the card's "enter on a dr < the current
   * Turn number". `{ drAtMost }`: the card's circled numbers on the Turn Record Chart, the force
   * entering on a dr ≤ that turn's number (no roll on a turn without one). 'ssr': due only when a special rule
   * releases it (LMA5 SSR 4: a replacement leader who enters the turn after the leader he replaces fails a MC).
   * `{ drBelowTurnTimes }`: "if it is less than twice the number of the current turn" (LMA7 SSR 4), a dr < that
   * multiple of the Game Turn.
   * `mfSpent`: the force enters "having already expended" that many MF (counted against each unit's MF
   * on the move that enters).
   */
  setup:
    | {
        kind: 'hexes';
        hexes: HexId[];
        description?: string;
        constraints?: SetupConstraint[];
        /**
         * Full ASL: the units set up at this building level of the listed hexes (a card's "3M2 (2nd Level)": `level: 2`;
         * ASLRB B23.421). The Location must exist; the setup is refused anywhere else in those hexes.
         */
        level?: number;
        /** Vehicles of a fixed setup: their Vehicle Covered Arc (hexspine 0-5, default 0), whether they start Crew Exposed, and whether they start in Motion (SK3). */
        vca?: number;
        ce?: boolean;
        motion?: true;
      }
    | { kind: 'area'; description: string; hexes: HexId[]; maxMmcPerHex?: number; constraints?: SetupConstraint[] }
    | {
        kind: 'enter';
        turn: number;
        edge: string;
        hexes?: HexId[];
        description?: string;
        provisional?: 'drBelowTurn' | { drAtMost: Record<number, number> } | 'ssr' | { drBelowTurnTimes: number };
        mfSpent?: number;
        /**
         * "Prior to German setup, the Russians must set up for entry from offmap along hexrows 5I/5Q/5Y in the order they
         * will enter. All Russian units enter on Turn 1 on hexes 5I10/5Q10/5Y10 respectively": the force is set up offboard
         * in the setup phase, in its side's setup step (not as its entry turn's RPh begins, ASLRB A2.51), one column behind
         * each of `hexes`, in the order its units are placed (`SetupAction.queue`). Each unit enters only on its column's hex,
         * only after every unit ahead of it in that column has, and with `mpPerHex` (default 1) MP/MF already expended for
         * each unit ahead of it: the offboard road hexes it crosses (A2.51: "the standard road movement rate").
         */
        queue?: { mpPerHex?: number };
        /**
         * "German armor may delay entry one game turn and thereafter enter on any southern or eastern mapboard edge hex"
         * (SSR): a unit that has not entered by the end of its APh on its entry turn is due again the next Player Turn (up to
         * `turns` Game Turns late), then entering along any hex of `edges` (set up offboard there anew, ASLRB A2.51).
         */
        delayEntry?: { turns: number; edges: string[] };
        /** Vehicles enter "having already expended" that many MP, or half their MP allowance ('half'). */
        mpSpent?: number | 'half';
        /**
         * The force appears on `hexes` (map hexes) rather than moving on from an edge ("appears as a reinforcement ... on
         * the X0-CC3 row"): its owner sets it up there as the first act of the RPh it is due, as entering units set up
         * offboard then (ASLRB A2.51); if none of them can take it, it comes a Game Turn later (A2.5). `edge` is only where
         * it waits until then.
         */
        appear?: boolean;
        /**
         * The card lets the force enter "on/after" `turn`: a unit that has not entered by the end of an APh of its side is
         * due again the next Player Turn instead of being eliminated (ASLRB A2.5 otherwise requires entry on that turn).
         */
        orLater?: true;
      }
    /**
     * Placed by a dice roll from a chosen hex (S22 SSR 1: stacks scattered around a "rendezvous" hex); the
     * `scatter-setup` SSR module does the placing. Until then the counters wait offboard (`edge: 'scatter'`).
     */
    | { kind: 'scatter'; description: string };
}

/**
 * Extra placement rules a card puts on a force's setup, checked against the whole side's setup
 * (`defs` name the counters they apply to; weapons count where the unit possessing them is placed).
 */
export type SetupConstraint =
  /** "each AA gun ≥ 3 hexes from all buildings" */
  | { kind: 'awayFromBuildings'; defs: string[]; atLeast: number }
  /** "≤ 5 hexes from at least one other gun but not adjacent to any other gun": `atLeast` apart, `withinOfAnother` near one. */
  | { kind: 'spacing'; defs: string[]; atLeast?: number; withinOfAnother?: number }
  /** "set up in hexes with no British or Australian units": no unit of these counter nationalities in the hex. */
  | { kind: 'notWithNationalities'; nationalities: string[] }
  /** "set up first in building P9 or O6" where that building is fortified (SSR): every unit of the force in a fortified building. */
  | { kind: 'inFortifiedBuilding' }
  /** "[EXC: not in the Free French controlled building]": no hex the enemy Controls when the force sets up. */
  | { kind: 'notEnemyControlled' }
  /** "A total of 2 MMC may set up in any building hexes": at most `atMost` of the force's MMC in `hexes` (`label` names them). */
  | { kind: 'maxMmcIn'; hexes: HexId[]; atMost: number; label: string }
  /** "Leaders and SW must set up with any MMC": every SMC of the force (and so the SW it holds) in a hex with a friendly MMC. */
  | { kind: 'withMmc' }
  /** "It may setup only in road, open ground or shellhole hexes" (S35): these counters only on these terrains (as played), or a road hex when `road`. */
  | { kind: 'onTerrain'; defs: string[]; terrains: string[]; road?: boolean }
  /**
   * "He must set up a minimum of 4 MMC, 1 leader and 1 SW within two hexes of each deployment hex (K8, Q3, W7)" (LMA9
   * SSR 1): for every anchor hex, at least that many of the force's MMC, leaders (SMC) and SW (where their possessor
   * stands) within `range` hexes of it. Judged once everything is placed; `setupAnchorProgress` reports the counts.
   */
  | { kind: 'minWithin'; anchors: HexId[]; range: number; mmc?: number; smc?: number; sw?: number }
  /**
   * "The infantry must set up adjacent to the tanks" (LMA4 SSR 3): every unit of the force (SW where their possessor
   * is) within `atMost` hexes of a vehicle of its side, and at least `atLeast` from it (1 = adjacent, not in its hex).
   */
  | { kind: 'nearVehicle'; atMost: number; atLeast?: number }
  /** These counters (a Gun where its possessor is) not on a paved road: a Gun set up hidden by SSR (SK4 6.4, LMA4 SSR 2). */
  | { kind: 'notOnPavedRoad'; defs: string[] }
  /** At most `atMost` squad-equivalents of the force's MMC in any one hex (a squad 1, a half-squad or crew ½). */
  | { kind: 'maxSquadEquivalentsPerHex'; atMost: number }
  /**
   * No MMC of the force in a hex adjacent to another MMC of its side, unless both hexes are among `exceptHexes` (a card's
   * exception for one building: `exceptLabel` names them, "within building X").
   */
  | { kind: 'notAdjacentMmc'; exceptHexes?: HexId[]; exceptLabel?: string };

export interface ExitRule {
  side: SideId;
  edge?: string;
  hexes?: HexId[];
  /** First turn the side may exit (default 1). */
  fromTurn?: number;
  /** Only Infantry may exit here (S28: "Infantry may also exit from hexes adjacent to uI10 and/or uQ10"). */
  infantryOnly?: boolean;
}

/**
 * A victory condition names the side that wins by achieving it. `all` and `any` compose
 * conditions (the children's `side` is the side each is about; the composite's names the winner).
 * Every condition is judged at game end unless the card says otherwise: `immediate` only where it
 * says "win immediately", whatever the kind (an exit or CVP goal is no exception).
 */
export type VictoryCondition =
  /**
   * `perEnemyExit` raises `atLeast` by that much for every enemy MMC that has exited the map.
   * `immediate`: the card says "win immediately", so the game ends the moment the condition holds.
   */
  /** `moreThanEnemy`: "Controlling more buildings on board o than the Japanese" (S68): more of them than the enemy Controls. */
  | { kind: 'controlBuildings'; side: SideId; buildings: string[]; atLeast: number; perEnemyExit?: number; immediate?: boolean; moreThanEnemy?: boolean; buildingsLabel?: string }
  /**
   * Control of hexes (a hex of a Controlled building counts). `hexesLabel` names the set the way
   * the card does ("building hexes on board z") for the briefing and the map. `atEndOfTurn`: the
   * card's "win automatically at the end of Game Turn 4 if ...": judged then only, not at game end.
   */
  /**
   * `meleeNeutral`: "A hex containing a Melee is controlled by neither player" (B): such a hex counts for nobody.
   * `allLocations`: the card names Locations ("Control all stone building locations on board 3", D): a hex counts only
   * when `side` Controls every building Location in it, its ground Location and each level (A26.11), not the hex alone
   * (A26.13: Hex Control is gained at ground level only).
   */
  | { kind: 'controlHexes'; side: SideId; hexes: HexId[]; atLeast: number; immediate?: boolean; hexesLabel?: string; atEndOfTurn?: number; meleeNeutral?: boolean; allLocations?: boolean }
  /** `side` wins by exiting `vp` victory points off `edge`, through `hexes` of it when the card limits the stretch. */
  /** `leaderVp`: the card values every exited leader at this ("each half-squad and leader is worth 1VP"), whatever its leadership. */
  /**
   * `afvVp`: what an exited AFV is worth (S23: "Each AFV with a functioning MA exited is worth 7 VPs (6 VPs if
   * exited without a functioning MA)"): `ma` with a Main Armament neither malfunctioned nor disabled, else `noMa`.
   */
  /**
   * `vehicleVp`: what an exited vehicle of each counter type is worth (S28: "Each PzVG is worth 8VP, and each JgPz 38(t) is
   * worth 7VP"); `{ ma, noMa }` where it is worth less without a working MA (S36: "each is worth 1 VP less if its MA is
   * malfunctioned").
   */
  /** `afvVpAtLeast`: so many of the VP must come from exited AFV (S30: "at least 6 VP of which must be from exited armor"). */
  /** `excludePrisoners`: "Exiting ≥ 20 VP (excluding prisoners)": the rows of prisoners exited with their Guard (A26.23) count nothing. */
  | { kind: 'exitVp'; side: SideId; edge: string; hexes?: HexId[]; vp: number; immediate?: boolean; leaderVp?: number; afvVp?: { ma: number; noMa: number }; vehicleVp?: Record<string, number | { ma: number; noMa: number }>; afvVpAtLeast?: number; excludePrisoners?: boolean }
  /**
   * `side` wins by exiting infantry: `hsEquivalents` half-squad equivalents (a squad counts 2) and
   * `smc` leaders, through the scenario's exit rules. `perEnemyHsExit` raises the half-squad
   * requirement by that much for every enemy half-squad equivalent that has exited.
   */
  /** `from`: only units that exited from these hexes count, the enemy's too ("exited ... from Q10. For every German HS-equivalent that exits via Q10 ..."). */
  | { kind: 'exitForce'; side: SideId; hsEquivalents: number; smc: number; perEnemyHsExit?: number; immediate?: boolean; from?: HexId[] }
  /** `side` wins at game end if no Good Order enemy unit (MMC only when `mmcOnly`) is in any of the hexes (whole buildings when `buildings`). */
  /**
   * `unbroken`: the card says "no unbroken enemy" (a unit in Melee still counts) rather than Good Order.
   * `hexesLabel` names a large area the way the card does ("hexes ≤ 7 hexes from S6").
   */
  /** `atMost`: "≤ 1 Good Order American MMC in any Level 1 hex" (S64 SSR 4) allows that many; none by default. */
  /** `allUnits`: any enemy unit counts, Good Order or not ("no Japanese units on/adjacent to ...", S67). */
  /** `ownPresent`: and `side` has such a unit there itself ("If only one player has an unbroken unit in the building at game end, that player is the winner", B). */
  | { kind: 'noGoodOrderEnemyIn'; side: SideId; hexes: HexId[]; buildings?: boolean; mmcOnly?: boolean; unbroken?: boolean; hexesLabel?: string; atMost?: number; allUnits?: boolean; ownPresent?: boolean }
  /**
   * `side` wins at game end if at least `atLeast` of the `areas` hold no Good Order enemy unit (LMA7: "no Good Order German
   * unit on 3 of the 4 hills of each board": one condition per board). `areasLabel` names the areas the card's way
   * ("hills of board v"); each area's `label` names it on the map and in the HUD.
   */
  | { kind: 'clearAreas'; side: SideId; areas: { label: string; hexes: HexId[] }[]; atLeast: number; areasLabel?: string; mmcOnly?: boolean; unbroken?: boolean }
  /** `side` has lost fewer squad equivalents than the enemy (LMA7: "while losing fewer squads (or equivalent) than the German"). */
  | { kind: 'fewerLosses'; side: SideId; measure: 'squadEquivalents' }
  /**
   * `side` wins on amassing `cvp` casualty VP of enemy losses (a special rule may set the number in play: `vc.cvp`),
   * at game end, or the moment it is reached when the card says "win immediately" (`immediate`).
   */
  | { kind: 'eliminateCvp'; side: SideId; cvp: number; immediate?: boolean }
  /** Holds while `side` has lost fewer than `cvp` casualty victory points. */
  | { kind: 'cvpBelow'; side: SideId; cvp: number }
  /**
   * `atEndOfPhase`: judged only as that phase of `side`'s own Player Turn ends, and never at game end (LMA5: "at the
   * end of any of his MPh"); the side wins then and there.
   */
  /**
   * `atEndOfPlayerTurn`: judged as each Player Turn ends, either side's ("win at the end of any Player Turn if ..."), and at
   * game end; the side wins then and there.
   */
  | { kind: 'all'; side: SideId; of: VictoryCondition[]; immediate?: boolean; atEndOfPhase?: string; atEndOfPlayerTurn?: true }
  | { kind: 'any'; side: SideId; of: VictoryCondition[]; immediate?: boolean; atEndOfPhase?: string; atEndOfPlayerTurn?: true }
  /**
   * `side` has a unit (MMC or SMC, in any state) of every group in the same building (LMA5: "a unit of each company in
   * the same building"). Each group lists the scenario forces whose units count, and names them the card's way.
   */
  | { kind: 'forcesInBuilding'; side: SideId; groups: { forces: string[]; label: string }[] }
  /** `side` has lost fewer MMC (squads, half-squads and crews eliminated) than the other side (LMA5). */
  | { kind: 'fewerMmcLost'; side: SideId }
  /** `side` wins when every Gun of `of` (its `defs`, or all its Guns) is eliminated or captured (possessed by `side`). */
  /** `eliminatedOnly`: the card says "eliminating" (S32), so a captured Gun does not count. */
  | { kind: 'gunsEliminatedOrCaptured'; side: SideId; of: SideId; defs?: string[]; immediate?: boolean; eliminatedOnly?: boolean }
  /** `side` wins when it alone occupies every hex holding a non-captured Gun of `of`: its personnel there, none of `of`. */
  | { kind: 'occupyGunHexes'; side: SideId; of: SideId; defs?: string[]; immediate?: boolean }
  /**
   * `side` wins at game end if it has eliminated more enemy AFV than it has lost (SK3 S21). With
   * `exitedCountAsEliminated`, each of its own AFV exited off that edge counts as an eliminated enemy AFV.
   */
  | { kind: 'afvLead'; side: SideId; exitedCountAsEliminated?: { edge: string; hexes?: HexId[] } }
  /** At least `atLeast` of `side`'s AFV are on the map and still mobile, "neither eliminated nor immobile" (SK3 S25). */
  /**
   * `side` has at least `atLeast` unbroken squad equivalents of MMC in the area, each mobile AFV with a functioning MA
   * counting `afvSe` more (S69: "≥ 6 unbroken squad equivalents within 2 hexes of I7. Each mobile tank with functioning
   * MA counts as 2 squad equivalents").
   */
  | { kind: 'squadEquivalentsIn'; side: SideId; hexes: HexId[]; atLeast: number; afvSe?: number; hexesLabel?: string }
  | { kind: 'mobileAfv'; side: SideId; atLeast: number }
  /**
   * `side` wins at game end with at least `vp` victory points summed from `sources` (S32: "+2 VP per building hex
   * Controlled within 6 hexes of vN9", "+3 VP for each Russian ART Gun eliminated"); `label` names each the card's way.
   * `casualtyVp`: the Casualty VP `side` has lost (S71: "VP are earned for eliminating American units as follows").
   * `immediate` (S71: "win immediately upon amassing ≥ 25 VP"): judged throughout, counting only the sources not
   * marked `atGameEnd` ("1 VP for each building hex ... they Control at game end") until the game ends.
   */
  | {
      kind: 'vpTally';
      side: SideId;
      vp: number;
      immediate?: boolean;
      sources: (
        | { kind: 'controlledHexes'; hexes: HexId[]; vp: number; label: string; atGameEnd?: boolean }
        | { kind: 'eliminated'; defs: string[]; vp: number; label: string }
        | { kind: 'casualtyVp'; side: SideId; label: string }
      )[];
    }
  /**
   * `side` wins at game end if its Good Order units with a LOS to any of `hexes` can together apply at
   * least `fp` FP in hypothetical attacks against them (S22: the road vGG5-...-tA6, ≥ 15 FP). Each unit
   * counts its best attack on one of those hexes: its own FP and its non-captured SW as it may use them,
   * halved at long range, with no ROF, B# or PBF/TPBF. `noSmoke`: LOS disregards Smoke hindrances.
   * `mortarFp`: a Light Mortar in range counts this much; `latw`: a LATW within `maxRange` counts `fp`.
   */
  | {
      kind: 'losFirepower';
      side: SideId;
      hexes: HexId[];
      fp: number;
      hexesLabel?: string;
      noSmoke?: boolean;
      mortarFp?: number;
      latw?: { fp: number; maxRange: number };
      /**
       * S31: "No form of Area Fire (including Long Range Fire) counts but adjacent fire counts double (point blank
       * fire) and same hex fire counts triple (triple point blank fire)". `noAreaFire`: no long range and no pinned
       * (halved) unit; `pbf`: Infantry, MG and ATR FP doubled at an adjacent hex; `tpbf`: tripled in the same hex.
       */
      noAreaFire?: boolean;
      pbf?: boolean;
      tpbf?: boolean;
      /**
       * A card may count only Good Order Infantry MMC within Normal Range of the hexes, by their Inherent FP, less one
       * factor for each Hindrance DRM (Smoke aside) on the LOS. `mmcOnly`: MMC alone count (no leader); `inherentOnly`:
       * the unit's own FP, no SW; `normalRange`: only within its Normal Range (no Long Range Fire; a pinned unit still
       * fires, halved); `hindranceReduces`: each Hindrance DRM other than Smoke on the LOS takes 1 FP off that unit (to 0).
       */
      mmcOnly?: boolean;
      inherentOnly?: boolean;
      normalRange?: boolean;
      hindranceReduces?: boolean;
      /**
       * Judged against the enemy rather than a fixed `fp`: `side`'s total must be at least `margin` more than what the
       * enemy's units, counted the same way, can apply, that total less `perControlledHex` for each of `hexes`
       * Controlled by `side` (never below 0). `fp` is then the margin.
       */
      versus?: { margin: number; perControlledHex?: number };
    }
  /**
   * `side` wins at game end with at least `vp` victory points of Good Order Infantry in `hexes` (S17: "≥ 9 VP of
   * Good Order infantry on/east-of hexrow xK"): a squad or crew 2, a half-squad 1, a leader 1 plus 1 for each minus
   * of its leadership modifier. `hexesLabel` names the area the way the card does.
   */
  /** `leaders`: at least that many of the counted units are leaders (S66: "including ≥ 1 leader"). */
  /** `immediate`: the card says the side wins immediately on having the VP there (judged throughout, not only at game end). */
  | { kind: 'goodOrderVp'; side: SideId; hexes: HexId[]; vp: number; hexesLabel?: string; leaders?: number; immediate?: boolean }
  /**
   * `side` Controls at least `margin` more of `taken` (buildings the enemy held at the start) than the enemy Controls of
   * `held` (`side`'s own starting buildings): "Control ≥ 2 more buildings initially occupied by the Germans than they lose of
   * their own initially-held stone buildings to German Control". `takenLabel`/`heldLabel` name the sets the card's way.
   */
  | { kind: 'controlSwing'; side: SideId; taken: string[]; held: string[]; margin: number; takenLabel?: string; heldLabel?: string }
  /**
   * `side`'s unbroken Infantry on the map outnumber the enemy's at least `ratio` to 1 ("a favorable 3:1 ratio (Russian to
   * German) of unbroken squad-equivalents"; ASLRB A5.5: a squad is one, a HS or crew ½). `measure: 'squads'` counts squads
   * alone ("a favorable 3:1 ratio of unbroken squads").
   */
  | { kind: 'squadRatio'; side: SideId; ratio: number; measure?: 'squadEquivalents' | 'squads' }
  /**
   * `side` has eliminated at least `margin` more CVP than it has lost ("amassing ≥ 20 CVP more than the Germans", ASLRB
   * A26.2): the enemy's Casualty VP less its own.
   */
  | { kind: 'cvpLead'; side: SideId; margin: number; immediate?: boolean }
  /**
   * `side` has a path of contiguous road hexes from one of `from` to one of `to` (road hexsides, ASLRB B3.1) with no Good
   * Order enemy MMC on or ADJACENT to any hex of it ("clearing a path of contiguous road hexes from the east edge of Board 2 to
   * the west edge of Board 4 free of Good Order German MMC on/ADJACENT-to any hex of the road"). `fromLabel`/`toLabel` name
   * the ends the card's way.
   */
  | { kind: 'roadPath'; side: SideId; from: HexId[]; to: HexId[]; fromLabel?: string; toLabel?: string }
  /**
   * `side` has exited at least `atLeast` of its AFV with a functioning MA off `edge` (through `hexes` when listed): "exiting
   * ≥ seven AFV with functioning MA off the west edge". With `noEnemyMobileAfvIn`, only an AFV that exited in a Player Turn
   * during which no mobile enemy AFV was on those hexes counts ("provided there are no mobile German AFV on board 2 during the
   * Player Turn in which the Russian AFV exits"): judged as that Player Turn begins and again as the AFV exits (`boardLabel`
   * names the area).
   */
  | { kind: 'exitAfv'; side: SideId; edge: string; hexes?: HexId[]; atLeast: number; immediate?: boolean; noEnemyMobileAfvIn?: HexId[]; boardLabel?: string }
  /**
   * `side` ends with more VP than the enemy, each side scoring `perAfv` for every enemy AFV eliminated, Immobilized or
   * Abandoned and `perExit` for every friendly AFV with a functioning MA exited through its `exits` hexes (T2: "Both sides
   * receive one VP for each enemy AFV eliminated/Immobilized/Abandoned. The Russians receive two VP for each friendly AFV with
   * functioning MA exiting from 22A6 or 4A6").
   */
  | { kind: 'afvVpRace'; side: SideId; perAfv: number; perExit: number; exits: Partial<Record<SideId, HexId[]>> }
  /**
   * No Gun of `of` (its `defs`, or every one) is functioning (neither malfunctioned nor disabled) and possessed by a Good Order
   * crew: "Provided that neither German Gun is functioning and possessed by a Good Order 2-2-8".
   */
  | { kind: 'gunsSilenced'; side: SideId; of: SideId; defs?: string[] }
  | { kind: 'custom'; side: SideId; module: string; params?: Record<string, unknown> };
