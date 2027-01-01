import type { VehicleDef } from '@asl/rules';
import data from './chapterH.json';

/**
 * Per-vehicle data the Chapter D rules read that the counter does not print (ASLRB Chapter H: the Vehicle Listings and
 * Vehicle Notes), reviewed by hand against the eASLRB v3.14 text, each value with its citation:
 * `H-<section> <note> (<line>)` for a Vehicle Note or a Multi-Applicable Note letter, `H-<section> listing <line>` for a
 * Listing row (`p.<page>` where the Listing is read from the page image), `D<rule>` where the rule itself decides. ESB DRM
 * (D2.5) is given for tracked vehicles only; a halftrack's carries its nation's DRM, D2.5 being silent on halftracks. Line numbers are those of the eASLRB
 * v3.14 text. The counter's own values (smoke dispensers, G, Sz, R…) come from the VASL counter back; `listing` holds the
 * Listing's values for those, only to check the two against each other.
 */
export interface Cited<T> {
  value: T;
  cite: string;
}

export interface ChapterHEntry {
  /** The Vehicle Note: its section (nationality), number as printed, and heading line. */
  note?: { section: string; n: string; line: number };
  vehicleClass?: Cited<NonNullable<VehicleDef['vehicleClass']>> & { variant?: boolean; amphibious?: boolean };
  weight?: Cited<number>;
  /** No Chapter H Vehicle Note or Listing row exists for it (the shared Wagon, Sledge and Motorcycle counters): why. */
  noteMissing?: string;
  /** The Multi-Applicable Vehicle Note letters the Listing names. */
  letters?: Cited<string[]>;
  /** What else its notes say that a later rule will read, in short. */
  other?: { what: string; cite: string }[];
  sa?: Cited<NonNullable<VehicleDef['sa']>>;
  /** The ordnance SA's Breakdown number where its Vehicle Note gives it one (D3.7: a printed B# < 12 is otherwise the MA's alone). */
  saB?: Cited<number>;
  optionalArmament?: Cited<NonNullable<VehicleDef['optionalArmament']>>;
  removableArmament?: Cited<NonNullable<VehicleDef['removableArmament']>>;
  /** The armament that may be Removed as a SW, structured (D6.631, D6.83): weapon, SW type, dm, by a Passenger. */
  removable?: Cited<NonNullable<VehicleDef['removable']>>;
  /** A vehicular MG's range where its Vehicle Note sets one (German Vehicle Note 58: the sMG carriers' CMG has 16). */
  mgRange?: Cited<NonNullable<VehicleDef['mgRange']>>;
  /**
   * An AAMG whose printed FP is two MG ("4MA&2"): the MA AAMG's FP and each secondary AAMG's (U.S. Multi-Applicable Vehicle
   * Notes E, H, I).
   */
  aamgSplit?: Cited<{ ma: number; secondary: number[] }>;
  /** The counter it becomes once it disconnects its trailer, and the weapons then Disabled (British Vehicle Note 38). */
  trailerOff?: Cited<NonNullable<VehicleDef['trailerOff']>>;
  riders?: Cited<NonNullable<VehicleDef['riders']>>;
  opTank?: Cited<true>;
  /** The date its Vehicle Note makes a radioless (®) AFV radio-equipped (D14.1; Russian Note C, Japanese Note C). */
  radioFrom?: Cited<{ year: number; month?: number }>;
  amphibious?: Cited<NonNullable<VehicleDef['amphibious']>>;
  esbDrm?: Cited<number>;
  /** A Gyrostabilizer the counter back omits but the Listing's letter gives (D11.1). */
  gyro?: Cited<true>;
  /**
   * Its notes make the MA not "functioning" for an Overrun's base FP (D7.11): the German Sturmtiger's Vehicle Note, the British
   * Multi-Applicable Note S 94* (and a 76* out of HE), a U.S. Note V weapon (Q&A [J1]). No vehicle in the game has one yet.
   */
  ovrMaNotFunctioning?: Cited<true>;
  /** Its Target Size To Hit DRM while IN a Water Obstacle where its Vehicle Note raises D16.3's +2 (German Note 95: +3). */
  waterTargetDrm?: Cited<number>;
  /** Vehicles and Guns may be Passengers by its rear ramp (U.S. Vehicle Note 51, the LVT4). */
  rampPassengers?: Cited<true>;
  /**
   * Where its Vehicle Note restricts the AAMG's arc (an Aerosan's, Russian Notes 47.2 and 47.3): `notRearVca` not within the
   * "rear" VCA, `sideCenterlines` only between the centerlines of the port and starboard Target Facings.
   */
  aamgArc?: Cited<NonNullable<VehicleDef['aamgArc']>>;
  /** Russian Multi-Applicable Vehicle Note Q: Stunned, it may not regain CE nor fire, and is Recalled (D5.341). */
  stunRecall?: Cited<true>;
  /** British Vehicle Note 64: the Carrier A's 2 FP BMG MA may be repositioned as a normal MA AAMG (AA counter). */
  bmgAsAamg?: Cited<true>;
  /** A MG MA's maximum range for To Hit purposes (ASLRB A9.61; the M16 MGMC's "[16]TH", U.S. Vehicle Note 38). */
  maThMaxRange?: Cited<number>;
  /** The MA has AA capability ("MA:AA"; U.S. Multi-Applicable Vehicle Note AA), which the counter's MA type does not say. */
  maAa?: Cited<true>;
  /** Open-Topped where the Listing marks it OT and the counter does not (the NKL-26). */
  openTopped?: Cited<true>;
  /** The Listing's own values for what the counter also prints, to check them against each other. */
  listing?: { gyro?: boolean; schuerzen?: boolean; radioless?: boolean; openTopped?: boolean; partiallyArmored?: boolean; unarmored?: boolean; gt?: string; ta?: string; ppTow?: string; sD?: string; cs?: string; mp?: string; af?: string; cite: string; [more: string]: unknown };
}

export const CHAPTER_H = data as unknown as Record<string, ChapterHEntry>;

/** A vehicle def without the ordnance SA its counter prints unless its Listing's SA column lists it (ASLRB D1.34). */
export function withListedSa<T extends Pick<VehicleDef, 'saGun'>>(id: string, def: T): T {
  if (!def.saGun || CHAPTER_H[id]?.sa) return def;
  const { saGun: _unlisted, ...rest } = def;
  return rest as T;
}

/** An optional MG that is the MA (British Vehicle Note I): the MA MG and its printed ROF, as a counter's `maMg` gives them. */
function optionalMaMg(h: ChapterHEntry): Partial<VehicleDef> {
  const o = h.optionalArmament?.value.find((x) => x.ma);
  const mg = o && ({ AAMG: 'aamg', BMG: 'bmg', CMG: 'cmg' } as const)[o.weapon.split(' ')[0] as 'AAMG' | 'BMG' | 'CMG'];
  return mg ? { maMg: { mg, ...(o.rof ? { rof: o.rof } : {}) } } : {};
}

/**
 * The `VehicleDef` fields a vehicle takes from Chapter H (none for a vehicle with no entry). `counter` is the counter's own
 * definition: an ordnance SA printed on it (D1.34) is kept only where the Listing's SA column lists it, with its B#.
 */
export function chapterHFields(id: string, counter?: Pick<VehicleDef, 'saGun'> & Partial<Pick<VehicleDef, 'mg' | 'ma'>>): Partial<VehicleDef> {
  const h = CHAPTER_H[id];
  if (!h) return {};
  return {
    ...(counter?.saGun && h.sa ? { saGun: { ...counter.saGun, ...(h.saB ? { b: h.saB.value } : {}) } } : {}),
    ...(h.vehicleClass ? { vehicleClass: h.vehicleClass.value } : {}),
    ...(h.vehicleClass?.variant ? { variant: true as const } : {}),
    ...(h.weight ? { weight: h.weight.value } : {}),
    ...(h.letters ? { noteLetters: h.letters.value } : {}),
    ...(h.sa ? { sa: h.sa.value } : {}),
    ...(h.optionalArmament ? { optionalArmament: h.optionalArmament.value } : {}),
    ...optionalMaMg(h),
    ...(h.removableArmament ? { removableArmament: h.removableArmament.value } : {}),
    ...(h.removable ? { removable: h.removable.value } : {}),
    ...(h.mgRange ? { mgRange: h.mgRange.value } : {}),
    ...(h.trailerOff ? { trailerOff: h.trailerOff.value } : {}),
    ...(h.riders ? { riders: h.riders.value } : {}),
    ...(h.opTank ? { opTank: true as const } : {}),
    ...(h.radioFrom ? { radioFrom: h.radioFrom.value } : {}),
    ...(h.amphibious ? { amphibious: h.amphibious.value } : {}),
    ...(h.esbDrm !== undefined ? { esbDrm: h.esbDrm.value } : {}),
    ...(h.gyro ? { gyro: true as const } : {}),
    ...(h.ovrMaNotFunctioning ? { ovrMaNotFunctioning: true as const } : {}),
    ...(h.waterTargetDrm ? { waterTargetDrm: h.waterTargetDrm.value } : {}),
    ...(h.rampPassengers ? { rampPassengers: true as const } : {}),
    ...(h.aamgArc ? { aamgArc: h.aamgArc.value } : {}),
    ...(h.stunRecall ? { stunRecall: true as const } : {}),
    ...(h.bmgAsAamg ? { bmgAsAamg: true as const } : {}),
    ...(h.openTopped ? { openTopped: true as const } : {}),
    ...(h.maThMaxRange && counter?.ma ? { ma: { ...counter.ma, maxRange: h.maThMaxRange.value } } : {}),
    ...(h.maAa ? { maAa: true as const } : {}),
    ...(h.aamgSplit && counter?.mg ? { mg: { ...counter.mg, aamg: h.aamgSplit.value.ma, aamgSecondary: h.aamgSplit.value.secondary } } : {}),
  };
}
