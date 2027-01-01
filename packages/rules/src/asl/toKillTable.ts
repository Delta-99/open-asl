import type { RuleModule } from '@asl/engine';
import type { GunDef } from '../common/statics';
import { statics } from '../common/pieces';

/*
 * The To Kill numbers of full ASL (ASLRB C7.11, C7.2, C7.24, C7.31, C7.32, C7.33, C7.34).
 *
 * "The Basic TK# of an ordnance hit vs a vehicle ... is then increased/decreased by all applicable TK modifications (Cases
 * A-D) to reach a Modified TK#" (C7.11). Case D: "The Basic TK# of any non-aerial hit vs an armored Target Facing on the AP
 * or APCR/APDS To Kill Tables is modified according to the range charts on those tables. Range has no effect on the Basic TK#
 * of a HEAT or HE hit" (C7.24, C7.332, C7.341).
 *
 * The Starter Kit's To Kill Table prints, per Gun Type, the TK# with Case D already applied in six bands up to 24 hexes. Every
 * Case D row of the C7.31/C7.32 charts changes nothing at 7-12 hexes, so a Gun's Basic TK# is its 7-12 cell; full ASL adds
 * the chart's change for the range, to 79 hexes and beyond (where the chart says NA, no To Kill is possible: the shot is
 * refused). The numbers up to 24 hexes are the Starter Kit's own (a test holds them equal). A MG, 12.7mm or ATR keeps its
 * Starter Kit row: "must be within Normal Range" (C7.31 note @), which no such weapon reaches beyond 24 hexes. HEAT and HE
 * have no Case D. The German 28LL/40LL (C7.32: always the APCR table) are not in the counter set. Where the charts give a Gun a
 * Basic TK# the Starter Kit table lacks or prints otherwise, the chart's is used (`chartBasic`).
 */

/** The C7.31 range bands (the last open-ended): 0-1, 2, 3-6, 7-12, 13-18, 19-24, 25-30 … 73-78, 79+. */
const AP_BANDS: [number, number][] = [[0, 1], [2, 2], [3, 6], [7, 12], [13, 18], [19, 24], [25, 30], [31, 36], [37, 42], [43, 48], [49, 54], [55, 60], [61, 66], [67, 72], [73, 78], [79, Infinity]];
/** The C7.32 range bands: as C7.31 to 43-48, then 49+. */
const SPECIAL_BANDS: [number, number][] = [[0, 1], [2, 2], [3, 6], [7, 12], [13, 18], [19, 24], [25, 30], [31, 36], [37, 42], [43, 48], [49, Infinity]];
const NA = null;
/** C7.31 Case D TK# change by caliber row (≤ 25mm, 37-57mm, ≥ 65mm). */
const AP_CASE_D: Record<'small' | 'medium' | 'large', (number | null)[]> = {
  small: [2, 1, 1, 0, 0, -1, -2, -3, -4, -5, NA, NA, NA, NA, NA, NA],
  medium: [1, 1, 0, 0, 0, -1, -2, -2, -3, -4, -4, -5, NA, NA, NA, NA],
  large: [1, 0, 0, 0, 0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -5, NA],
};
/** C7.32 Case D TK# change: APCR ≤ 57mm, APCR ≥ 75mm, APDS. */
const APCR_SMALL = [3, 2, 1, 0, -2, -4, -6, NA, NA, NA, NA];
const APCR_LARGE = [3, 2, 1, 0, -1, -3, -4, -5, -6, -7, NA];
const APDS = [1, 0, 0, 0, 0, 0, -1, -2, -3, -4, NA];

/** The index of the band holding `range`. */
const bandOf = (bands: [number, number][], range: number) => bands.findIndex(([a, b]) => range >= a && range <= b);

/** The C7.31/C7.32 Case D change for an AP/APCR/APDS hit at `range` by a Gun of `caliber`, or null where the chart says NA. */
export function caseD(ammo: 'AP' | 'APCR' | 'APDS', caliber: number, range: number): number | null {
  if (ammo === 'AP') return AP_CASE_D[caliber <= 25 ? 'small' : caliber <= 57 ? 'medium' : 'large'][bandOf(AP_BANDS, range)] ?? null;
  const row = ammo === 'APDS' ? APDS : caliber <= 57 ? APCR_SMALL : APCR_LARGE;
  return row[bandOf(SPECIAL_BANDS, range)] ?? null;
}

/** The 7-12 hex band, where Case D changes nothing: the Starter Kit cell there is the Basic TK#. */
const BASIC_RANGE = 7;

/**
 * The Basic TK# the C7.31/C7.32 charts give where the Starter Kit table has no row for the Gun or prints another 7-12 hex
 * cell: the British 25-pounder (the light-blue "88", C7.31) 13 and a 105mm Gun 14 firing AP; the 47L firing APCR 13 (C7.32
 * lists it with the 45LL; the Starter Kit row, shared with the 50, has 14).
 */
function chartBasic(def: Pick<GunDef, 'caliber'> & Partial<Pick<GunDef, 'nationality' | 'barrel'>>, ammo: string): number | undefined {
  const size = `${def.caliber}${def.barrel ?? ''}`;
  if (ammo === 'AP' && size === '88' && def.nationality === 'br') return 13;
  if (ammo === 'AP' && size === '105') return 14;
  if (ammo === 'APCR' && size === '47L') return 13;
  return undefined;
}

/** The full ASL TK# of a Gun's ammunition at `range` (Basic TK# plus Case D), or null when none. */
export function fullTkNumber(
  tkAt: (range: number) => number | null,
  def: Pick<GunDef, 'type' | 'caliber'> & Partial<Pick<GunDef, 'nationality' | 'barrel'>>,
  ammo: string,
  range: number,
): number | null {
  if (def.type === 'MG' || def.type === 'ATR' || (ammo !== 'AP' && ammo !== 'APCR' && ammo !== 'APDS')) return tkAt(range);
  const basic = chartBasic(def, ammo) ?? tkAt(BASIC_RANGE);
  if (basic === null) return null;
  const d = caseD(ammo, def.caliber, range);
  return d === null ? null : basic + d;
}

export const toKillTableModule: RuleModule = {
  id: 'asl.toKillTable',
  ref: 'ASLRB C7.11, C7.24, C7.31, C7.32',
  summary: 'The To Kill number by the Basic TK# and the Case D range charts, beyond 24 hexes too.',
  install(r) {
    r.contribute({
      id: 'asl.tk.caseD',
      query: 'ordnance.tkNumber',
      ref: 'ASLRB C7.11, C7.24',
      apply: (_v, { def, ammo, range }, env) => fullTkNumber((x) => statics(env).tables.toKill(def, ammo, x), def, ammo, range),
    });
    // Where the Case D chart says NA there is no To Kill number: a Vehicle Target Type shot with that ammunition is refused.
    r.contribute({
      id: 'asl.tk.caseDNa',
      query: 'ordnance.ammoRangeIllegal',
      ref: 'ASLRB C7.24',
      apply(v, sc) {
        if (v || sc.shot.targetType !== 'VTT' || (sc.ammo !== 'AP' && sc.ammo !== 'APCR' && sc.ammo !== 'APDS')) return v;
        if (sc.def.type === 'MG' || sc.def.type === 'ATR' || sc.range <= 24) return v;
        return caseD(sc.ammo, sc.def.caliber, sc.range) === null ? `${sc.ammo} has no To Kill number at ${sc.range} hexes (the Case D range chart says NA, ASLRB C7.24)` : null;
      },
    });
  },
};
