import type { Piece, QueryEnv } from '@asl/engine';
import { comeOutIllegal, comeOutUnits, defOf, isWeaponDef, locOf } from '@asl/rules';

/** The wheel entry that brings a Location's hidden units out beneath a "?" (ASLRB A12.31), offered or greyed with the reason. */
export interface ComeOutEntry {
  label: string;
  hint: string;
  disabled: boolean;
  action: { type: 'hip.comeOut'; units: string[] };
}

const HINT = 'Free, and no activity: your hidden units here are placed beneath a "?", showing nothing more; the "?" stays until a cause of the Concealment Table costs it (ASLRB A12.31, A12.14)';

/**
 * "Come out beneath a '?'" for `owner`'s hidden units among `here` (the pieces of one hex), one entry per Location holding
 * any: its hidden Infantry (with the weapons they hold) and vehicles (beneath a 5/8" "?", A12.2) come out together; a
 * Location with nothing that may come out (a Gun whose crew is elsewhere) shows the entry greyed with the engine's reason.
 * `check` is the engine's verdict on the action (null: legal).
 */
export function comeOutEntries(env: QueryEnv, owner: string, here: Piece[], check: (a: Record<string, unknown>) => string | null): ComeOutEntry[] {
  const mine = here.filter((p) => p.side === owner && p.tags['hip'] === true && p.loc.kind === 'hex' && !isWeaponDef(defOf(env, p)));
  const locs = [...new Set(mine.map((p) => locOf(env.state, p)!))].sort();
  return locs.map((loc) => {
    const units = comeOutUnits(env, owner, loc);
    const where = locs.length > 1 ? ` (${loc.includes(':') ? `${loc.split(':')[1]}` : 'ground'})` : '';
    const label = `Come out beneath a "?"${where}`;
    const action = { type: 'hip.comeOut' as const, units };
    if (!units.length) {
      const first = mine.find((p) => locOf(env.state, p) === loc)!;
      return { label, hint: comeOutIllegal(env, owner, first.id) ?? HINT, disabled: true, action };
    }
    const why = check(action);
    // While a "?" window waits for its owner, nothing else is done; its own answer brings hidden units out where it applies.
    const shown = why && /cannot answer a "asl\.cz\.window" decision/.test(why) ? 'Answer the open "?" window first: its choices bring your hidden units out where they apply (ASLRB A12.32)' : why;
    return { label, hint: shown ?? HINT, disabled: !!why, action };
  });
}
