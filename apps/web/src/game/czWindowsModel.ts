import type { Decision, HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import { CZ_WINDOW, czAt, czStandingChoice, czWindowData, hexOfLoc, isDummyStack, type CzChoice, type CzOrders, type CzPrefs, type LocId } from '@asl/rules';

/* The pure part of the window UI: the prompt's choices, the standing-order wheel entries, the standing answer. */

/** The keys a stack's standing orders are kept under: its "?" ids. */
export const czKeys = (env: QueryEnv, loc: LocId, side: SideId): string[] => czAt(env, loc, side).map((p) => p.id);

/** The answer the standing orders give an open window. */
export const standingChoice = (env: QueryEnv, d: Decision, prefs: CzPrefs) => czStandingChoice(d, prefs, (loc) => czKeys(env, loc, d.owner));

/** One choice of a window prompt, drawn as a handle on the map at `hex`. */
export interface CzPromptChoice {
  id: string;
  hex: HexId;
  glyph: string;
  hint: string;
  choice: CzChoice;
}

const WHAT: Record<string, string> = {
  strip: 'An enemy "?" acted where your concealed or hidden unit sees it',
  deny: 'The enemy may gain "?" now',
  checks: 'Your "?" stack is attacked out of every enemy Good Order LOS',
  paatc: 'An enemy vehicle enters your "?" Location',
  wa: 'An enemy claims Wall Advantage against your "?" stack',
  interdict: 'Enemy units rout in the LOS of your "?" stacks',
  searchCasualty: 'The enemy Searched or Mopped Up: you may make a Search Casualty dr',
};

/** The same, as the side waiting on the window reads it: only that the enemy may answer something about a "?" here. */
const WAITING: Record<string, string> = {
  strip: 'The enemy may unmask a "?" or hidden unit seeing this',
  deny: 'The enemy may give up hidden units to deny your "?" gain',
  checks: 'The enemy declares the checks of the "?" stack attacked',
  paatc: 'The enemy "?" stack: reveal or PAATC',
  wa: 'The enemy "?" stack: show a unit or forfeit Wall Advantage',
  interdict: 'The enemy "?" stacks may unmask to Interdict',
  searchCasualty: 'The enemy may make a Search Casualty dr',
};

/** What a window asks, in one line (the prompt's title, the log); `waiting`: as the side waiting on it reads it. */
export const czWindowTitle = (d: Decision, waiting = false): string => (waiting ? WAITING : WHAT)[czWindowData(d).window] ?? (waiting ? 'A fixed wait for a choice about "?"' : 'A choice about your "?"');

/** The choices of a window prompt, each placed on the map where it applies. */
export function czPromptChoices(env: QueryEnv, d: Decision, held: CzChoice | null): CzPromptChoice[] {
  const w = czWindowData(d);
  const at = (w.loc ?? w.stacks?.[0]) as LocId | undefined;
  const hex = at ? hexOfLoc(at) : undefined;
  const yesNo = (yes: string, no: string): CzPromptChoice[] =>
    hex
      ? [
          { id: 'yes', hex, glyph: '✓', hint: yes, choice: { yes: true } },
          { id: 'no', hex, glyph: '✕', hint: no, choice: { yes: false } },
        ]
      : [];
  switch (w.window) {
    case 'checks':
      return hex
        ? Array.from({ length: Math.max(1, w.max ?? 1) }, (_, k) => ({
            id: `n${k + 1}`,
            hex,
            glyph: String(k + 1),
            hint: `Roll ${k + 1} Morale Level 7 check${k ? 's' : ''}; a Dummy stack goes on the first failure or Pin (A12.14); a real stack rolls for its units`,
            choice: { n: k + 1 },
          }))
        : [];
    case 'strip':
      return yesNo('Unmask momentarily: your unit is shown, keeps its "?", and the enemy "?" comes off (A12.14)', 'Keep your "?": the enemy keeps his');
    case 'paatc':
      return yesNo('Reveal the stack rather than take the PAATC (A12.41)', 'Take the combined PAATC; a Dummy stack at Morale Level 7 (A12.41)');
    case 'wa':
      return yesNo('Show a non-Dummy unit momentarily and keep Wall Advantage (B9.324)', 'Forfeit Wall Advantage (B9.324)');
    case 'searchCasualty':
      return yesNo('Roll the Search Casualty dr: a Final dr ≤ 1 Casualty Reduces a searching unit (A12.154); nothing is rolled where nothing entitles it', 'Make no Casualty dr');
    case 'deny': {
      const chosen = new Set(held?.units ?? []);
      return (w.units ?? []).flatMap((u: PieceId) => {
        const p = env.state.pieces[u];
        if (!p || p.loc.kind !== 'hex') return [];
        const next = chosen.has(u) ? [...chosen].filter((x) => x !== u) : [...chosen, u];
        return [{ id: `deny-${u}`, hex: p.loc.hex, glyph: chosen.has(u) ? '●' : '○', hint: chosen.has(u) ? 'Stay hidden after all' : 'Give up HIP beneath a "?" to deny the enemy "?" gain (A12.32)', choice: { units: next } }];
      });
    }
    case 'interdict': {
      const chosen = new Set(held?.locs ?? []);
      return (w.stacks ?? []).map((l) => {
        const next = chosen.has(l) ? [...chosen].filter((x) => x !== l) : [...chosen, l];
        return { id: `int-${l}`, hex: hexOfLoc(l), glyph: chosen.has(l) ? '●' : '○', hint: chosen.has(l) ? 'Keep this "?"' : 'Forfeit this "?" to Interdict or force a re-route (A10.533)', choice: { locs: next } };
      });
    }
  }
}

/** A wheel toggle for a standing order of an own stack or hidden unit. */
export interface CzOrderEntry {
  key: string;
  label: string;
  active: boolean;
  hint: string;
  patch: CzOrders;
}

/**
 * The standing orders of the owner's "?" stack in a Location (keyed by its first "?"), or of its hidden units there:
 * "Unmask to strip '?'", "Rolls as N units" (a Dummy stack), "Reveal rather than PAATC", "Show to keep WA", "Unmask to
 * Interdict", and for a hidden unit "Unmask to strip '?'" and "Reveal to deny '?' gain".
 */
export function czOrderEntries(env: QueryEnv, loc: LocId, side: SideId, prefs: CzPrefs, hidden: PieceId[]): CzOrderEntry[] {
  const out: CzOrderEntry[] = [];
  const keys = czKeys(env, loc, side);
  const get = <K extends keyof CzOrders>(ks: string[], f: K): CzOrders[K] | undefined => {
    for (const k of ks) if (prefs.orders?.[k]?.[f] !== undefined) return prefs.orders[k]![f];
    return undefined;
  };
  if (keys.length) {
    const key = keys[0]!;
    const strip = get(keys, 'strip') ?? true;
    out.push({ key, label: 'Unmask to strip "?"', active: strip, hint: `${strip ? 'On' : 'Off'}: when an enemy "?" this stack sees within 16 hexes acts, a real unit here is shown momentarily (it keeps its "?") so the enemy's comes off (A12.14)`, patch: { strip: !strip } });
    if (isDummyStack(env, loc, side)) {
      const max = Math.max(1, keys.length - 1);
      const n = Math.min(max, get(keys, 'rollsAs') ?? max);
      const nextN = n >= max ? 1 : n + 1;
      out.push({ key, label: `Rolls as ${n} unit${n === 1 ? '' : 's'}`, active: true, hint: `Attacked out of every enemy LOS, this Dummy stack declares ${n} Morale Level 7 check${n === 1 ? '' : 's'} (A12.14); click for ${nextN}`, patch: { rollsAs: nextN } });
    }
    const paatc = get(keys, 'revealPaatc') ?? false;
    out.push({ key, label: 'Reveal rather than PAATC', active: paatc, hint: `${paatc ? 'On' : 'Off'}: an enemy vehicle entering here ${paatc ? 'finds the stack revealed' : 'makes the stack take the combined PAATC (a Dummy stack at Morale Level 7)'} (A12.41)`, patch: { revealPaatc: !paatc } });
    const wa = get(keys, 'showWa') ?? true;
    out.push({ key, label: 'Show to keep WA', active: wa, hint: `${wa ? 'On' : 'Off'}: an enemy claiming Wall Advantage against this stack is ${wa ? 'shown a non-Dummy unit and refused' : 'given it'} (B9.324)`, patch: { showWa: !wa } });
    const int = get(keys, 'interdict') ?? false;
    out.push({ key, label: 'Unmask to Interdict', active: int, hint: `${int ? 'On' : 'Off'}: in the enemy's rout step this stack ${int ? 'gives up its "?" to Interdict and force re-routes' : 'keeps its "?"'} (A10.533)`, patch: { interdict: !int } });
  }
  for (const u of hidden) {
    const strip = get([u], 'strip') ?? false;
    const deny = get([u], 'deny') ?? false;
    out.push({ key: u, label: 'Unmask to strip "?"', active: strip, hint: `${strip ? 'On' : 'Off'}: this hidden unit ${strip ? 'goes beneath a "?" and is shown momentarily' : 'stays hidden'} when an enemy "?" it sees acts (A12.14; Q&A to A12.31 & A12.32)`, patch: { strip: !strip } });
    out.push({ key: u, label: 'Reveal to deny "?" gain', active: deny, hint: `${deny ? 'On' : 'Off'}: at the end of the enemy's Player Turn this hidden unit ${deny ? 'gives up HIP beneath a "?" to deny the enemy "?" gain' : 'stays hidden'} (A12.32)`, patch: { deny: !deny } });
  }
  return out;
}

export const isWindow = (d: Decision | undefined): boolean => d?.kind === CZ_WINDOW;
