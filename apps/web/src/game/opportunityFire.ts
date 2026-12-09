import type { Action, Piece, PieceId, QueryEnv } from '@asl/engine';
import { defOf, fireMarker, isVehicleDef, pieceLabel, swHeldBy } from '@asl/rules';

/*
 * Full ASL Opportunity Fire in the app (ASLRB A7.25): the PFPh wheel entries that designate, the end-of-AFPh reminder of
 * Opportunity Firers that have not fired, and the log line of a designation. The rules decide every refusal; these only
 * word what the engine says.
 */

export interface OppEntry {
  label: string;
  units: PieceId[];
  disabled: boolean;
  hint: string;
}

const ENABLED_HINT = 'Place it under the Bounding Fire counter with its weapons: no Prep Fire and no movement now; in the AFPh it fires at full FP, keeps Multiple ROF and may use Intensive Fire (ASLRB A7.25)';

/**
 * The wheel entries for designating Opportunity Firers among `here` (the units of a hex) in the owner's PFPh: one per
 * Infantry unit (and per vehicle, disabled: "a vehicle may not use Opportunity Fire"), and one for every unit that may be
 * designated, when there are two or more. `check` is the engine's validation of an action (null: legal).
 */
export function oppEntries(env: QueryEnv, owner: string, here: Piece[], check: (a: Omit<Action, 'side' | 'decisionId'>) => string | null): OppEntry[] {
  const s = env.state;
  if (s.phase !== 'PFPh' || s.attacker !== owner) return [];
  const mine = here.filter((p) => p.side === owner && p.loc.kind === 'hex' && defOf(env, p).kind !== 'sw' && defOf(env, p).kind !== 'gun').sort((a, b) => (a.id < b.id ? -1 : 1));
  const out: OppEntry[] = [];
  const ok: PieceId[] = [];
  // Two units of one name in a hex are told apart by their place in the stack's list.
  const names = mine.map((p) => unitName(env, p));
  const nth = (k: number) => (names.filter((n) => n === names[k]).length > 1 ? ` (${names.slice(0, k + 1).filter((n) => n === names[k]).length} of ${names.filter((n) => n === names[k]).length})` : '');
  for (const [k, p] of mine.entries()) {
    // A unit already designated shows on its counter; it needs no entry.
    if (fireMarker(p) === 'opp') continue;
    const why = check({ type: 'fire.opportunity', units: [p.id] });
    if (!why) ok.push(p.id);
    // Vehicles show their refusal (ASLRB D3.3), Infantry every reason; nothing else is listed.
    const vehicle = isVehicleDef(defOf(env, p));
    out.push({ label: `Opportunity Fire (A7.25): ${unitName(env, p)}${nth(k)}`, units: [p.id], disabled: !!why, hint: why ?? ENABLED_HINT + (vehicle ? '' : weaponsNote(env, p)) });
  }
  if (ok.length > 1) out.unshift({ label: 'Opportunity Fire (A7.25): all here that may', units: ok, disabled: false, hint: ENABLED_HINT });
  return out;
}

const unitName = (env: QueryEnv, p: Piece) => pieceLabel(env, p).replace(/^\S+ /, '');

function weaponsNote(env: QueryEnv, p: Piece): string {
  const w = swHeldBy(env.state, p.id);
  return w.length ? `. With it: ${w.map((x) => unitName(env, x)).join(', ')}` : '';
}

/** The attacker's units and weapons still under the Bounding Fire counter in the AFPh: they lose the chance when it ends (A3.5). */
export function unfiredOpportunityFirers(env: QueryEnv): PieceId[] {
  const s = env.state;
  if (s.phase !== 'AFPh') return [];
  return Object.values(s.pieces)
    .filter((p) => p.side === s.attacker && p.loc.kind !== 'eliminated' && fireMarker(p) === 'opp' && !p.tags['broken'])
    .map((p) => p.id)
    .sort();
}

/** The log line of a designation: "4-6-7 and MMG designated Opportunity Fire (A7.25)". */
export function oppDesignatedText(name: (id: PieceId) => string, units: PieceId[], weapons: PieceId[]): string {
  const all = [...units, ...weapons].map(name);
  const list = all.length <= 1 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
  return `${list} designated Opportunity Fire: no Prep Fire or movement; full FP in the AFPh (ASLRB A7.25)`;
}
