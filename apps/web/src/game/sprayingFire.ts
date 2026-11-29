import type { QueryEnv } from '@asl/engine';
import { sprayPartners, type FireDeclaration } from '@asl/rules';

/*
 * Full ASL Spraying Fire in the app (ASLRB A9.5, A9.52, A7.34): the wheel entries that spray the declared group at the
 * chosen target and a second Location, each enabled or disabled with the engine's reason, and the words of the log line.
 * The rules decide every refusal; these only word what the engine says.
 */

export interface SprayEntry {
  /** The second Location. */
  spray: string;
  label: string;
  disabled: boolean;
  hint: string;
}

const ENABLED_HINT =
  'One Original DR attacks both Locations: each at half FP (always Area Fire), with its own range, TEM and Hindrance; breakdown, ROF and the fire markers once (ASLRB A9.5, A7.34)';

/**
 * The Spraying Fire entries for the declaration `base` (the declared group at its target): one per Location that may pair
 * with the target (A9.5: sharing a hexside, two levels of one building hex, a pillbox and its hex), disabled with the
 * engine's reason (`check`: null when legal). `name` words a Location, `occupants` what the viewer sees in it.
 */
export function sprayEntries(env: QueryEnv, base: FireDeclaration, name: (loc: string) => string, occupants: (loc: string) => string, check: (d: FireDeclaration) => string | null): SprayEntry[] {
  if (base.spray !== undefined || base.snap || base.vsVehicle) return [];
  return sprayPartners(env, base.target).map((spray) => {
    const why = check({ ...base, spray });
    const who = occupants(spray);
    return {
      spray,
      label: `Spray ${name(base.target)} and ${name(spray)}${who ? `: ${who}` : ''}`,
      disabled: !!why,
      hint: why ?? ENABLED_HINT,
    };
  });
}

/**
 * The one reason every entry is disabled for, when they all share it (the group cannot spray at all: "the 4-4-7 cannot use
 * Spraying Fire (no underlined Range ...)"), so the wheel shows one disabled entry instead of a list; null otherwise.
 */
export function sprayRefusal(entries: SprayEntry[]): string | null {
  if (entries.length === 0) return 'No Location next to the target may be sprayed with it (ASLRB A9.5)';
  if (entries.some((e) => !e.disabled)) return null;
  const reasons = new Set(entries.map((e) => e.hint));
  return reasons.size === 1 ? entries[0]!.hint : null;
}

/** The log's words for a Spraying Fire attack: " (Spraying Fire at K5 and K6)", or nothing for any other attack. */
export const sprayText = (spray: string[] | undefined, label: (loc: string) => string): string =>
  spray && spray.length === 2 ? ` (Spraying Fire at ${label(spray[0]!)} and ${label(spray[1]!)})` : '';
