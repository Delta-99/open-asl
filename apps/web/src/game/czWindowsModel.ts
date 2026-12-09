import type { Decision, HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import { CZ_WINDOW, czAt, czStandingChoice, czWindowData, defOf, fortCounters, fortKindName, hexOfLoc, isDummyStack, isVehicleDef, pieceLabel, sniperCheckDrm, type CzChoice, type CzOrders, type CzPrefs, type LocId } from '@asl/rules';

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
  /** The handle's label on the map. */
  tag: string;
  hint: string;
  choice: CzChoice;
  /**
   * A toggle that builds the answer rather than giving it (the Sniper Check's units): online it is held on the server as
   * any answer is; in a hotseat or computer game it is kept in the prompt until a handle that answers is clicked.
   */
  hold?: boolean;
}

const WHAT: Record<string, string> = {
  strip: 'An enemy "?" acted where your concealed or hidden unit sees it',
  deny: 'The enemy may gain "?" now',
  checks: 'Your "?" stack is attacked out of every enemy Good Order LOS',
  paatc: 'An enemy vehicle enters the Location of your "?" or hidden units',
  wa: 'An enemy claims Wall Advantage against your "?" stack',
  interdict: 'Enemy units rout in the LOS of your "?" stacks or of where you may hide units',
  searchCasualty: 'The enemy Searched or Mopped Up: you may make a Search Casualty dr',
  forceOut: 'Your concealed or hidden units may see an enemy hidden Gun or concealed vehicle out of Concealment Terrain, or a hidden vehicle along a road',
  sniperForfeit: 'Your Sniper dr is effective: attack, or forfeit it to reposition the Sniper counter',
  sniperReveal: 'An enemy Sniper chooses among equidistant hexes by their TEM: you may reveal hidden Fortifications there',
  sniperCheck: 'The enemy Sniper attack is resolved: your eligible units here may make a Sniper Check (they become TI)',
};

/** The same, as the side waiting on the window reads it: only that the enemy may answer something about a "?" here. */
const WAITING: Record<string, string> = {
  strip: 'The enemy may unmask a "?" or hidden unit seeing this',
  deny: 'The enemy may give up hidden units to deny your "?" gain',
  checks: 'The enemy declares the checks of the "?" stack attacked',
  paatc: 'The enemy may reveal units here or take a PAATC',
  wa: 'The enemy "?" stack: show a unit or forfeit Wall Advantage',
  interdict: 'The enemy "?" stacks or hidden units may unmask to Interdict or force a re-route',
  searchCasualty: 'The enemy may make a Search Casualty dr',
  forceOut: 'The enemy may unmask a "?" or hidden unit to force your hidden or concealed units out',
  sniperForfeit: 'The enemy Sniper dr is effective: the enemy attacks, or forfeits it to reposition his Sniper counter',
  sniperReveal: 'Your Sniper compares the TEM of equidistant hexes: the enemy may reveal hidden Fortifications there',
  sniperCheck: 'Your Sniper attack is resolved: the enemy may make a Sniper Check against your Sniper',
};

/** The same, as a spectator reads it: each side by name (`o` the window's owner, `e` the other side). */
const SPECTATOR: Record<string, (o: string, e: string) => string> = {
  sniperForfeit: (o) => `The ${o} Sniper dr is effective: the ${o} side attacks, or forfeits it to reposition its Sniper counter`,
  sniperReveal: (o, e) => `The ${e} Sniper compares the TEM of equidistant hexes: the ${o} side may reveal hidden Fortifications there`,
  sniperCheck: (o, e) => `The ${e} Sniper attack is resolved: the ${o} side may make a Sniper Check against it`,
};

/** Who reads a window's words: its owner, the side waiting on it, or a spectator, told each side by name. */
export type CzReader = 'owner' | 'waiting' | { owner: string; enemy: string };

/**
 * Windows whose prompt is shown to their owner in either mode: the Sniper Check (A14.4), whose standing order makes no Check
 * (its units would become TI), so the choice is put to the player each time; left unanswered, the standing order applies.
 */
export const czAlwaysAsks = (d: Decision | undefined | null): boolean => !!d && d.kind === CZ_WINDOW && czWindowData(d).window === 'sniperCheck';

/** What a window asks, in one line (the prompt's title, the log), as `reader` reads it (`true`: the side waiting on it). */
export const czWindowTitle = (d: Decision, reader: boolean | CzReader = 'owner'): string => {
  const r: CzReader = reader === true ? 'waiting' : reader === false ? 'owner' : reader;
  const w = czWindowData(d).window;
  if (typeof r === 'object') return SPECTATOR[w]?.(r.owner, r.enemy) ?? `The ${r.owner} side's choice about "?"`;
  return (r === 'waiting' ? WAITING : WHAT)[w] ?? (r === 'waiting' ? 'A fixed wait for a choice about "?"' : 'A choice about your "?"');
};

/** The Sniper's windows (ASLRB A14.2, A14.21, A14.4): about a Sniper attack, not about a "?". */
const SNIPER_WINDOWS = new Set(['sniperForfeit', 'sniperReveal', 'sniperCheck']);
const isSniperWindow = (d: Decision) => SNIPER_WINDOWS.has(czWindowData(d).window);

/** The badge over a window's Location: a "?" window marked as one; a Sniper window by what it is about. */
export const czWindowBadge = (d: Decision, reader: boolean | CzReader): string => `${isSniperWindow(d) ? '' : '? '}${czWindowTitle(d, reader).split(':')[0]}`;

/**
 * The match bar while a window's fixed wait runs: whose choice it is, by its kind alone (never by what the owner holds).
 * `mine`: this seat owns it; `ownerName`: a spectator's, the owner's side by name.
 */
export const czWindowBar = (d: Decision | undefined, mine: boolean, ownerName?: string): string => {
  const sniper = !!d && d.kind === CZ_WINDOW && isSniperWindow(d);
  if (ownerName) return sniper ? `A fixed wait for the ${ownerName} side's Sniper choice` : `A fixed wait for the ${ownerName} side's choice about "?"`;
  return sniper ? (mine ? 'A fixed wait for your Sniper choice' : "A fixed wait for the other side's Sniper choice") : 'A fixed wait for a choice about "?"';
};

/** The choices of a window prompt, each placed on the map where it applies. */
export function czPromptChoices(env: QueryEnv, d: Decision, held: CzChoice | null): CzPromptChoice[] {
  const w = czWindowData(d);
  const at = (w.loc ?? w.stacks?.[0]) as LocId | undefined;
  const hex = at ? hexOfLoc(at) : undefined;
  const yesNo = (yes: string, no: string): CzPromptChoice[] =>
    hex
      ? [
          { id: 'yes', hex, glyph: '✓', tag: 'YES', hint: yes, choice: { yes: true } },
          { id: 'no', hex, glyph: '✕', tag: 'NO', hint: no, choice: { yes: false } },
        ]
      : [];
  switch (w.window) {
    case 'checks':
      return hex
        ? Array.from({ length: Math.max(1, w.max ?? 1) }, (_, k) => ({
            id: `n${k + 1}`,
            hex,
            glyph: String(k + 1),
            tag: `${k + 1} CHECK${k ? 'S' : ''}`,
            hint: `Roll ${k + 1} Morale Level 7 check${k ? 's' : ''}; a Dummy stack goes on the first failure or Pin (A12.14); a real stack rolls for its units`,
            choice: { n: k + 1 },
          }))
        : [];
    case 'strip':
      return yesNo('Unmask momentarily: your unit is shown, keeps its "?", and the enemy "?" comes off (A12.14)', 'Keep your "?": the enemy keeps his');
    case 'paatc':
      return yesNo('Reveal the stack and the hidden units here rather than take the PAATC (A12.41); nothing happens where nothing would take it', 'Take the combined PAATC (a Dummy stack at Morale Level 7); hidden units that pass stay hidden (A12.41, A12.3); nothing is rolled where nothing would take it');
    case 'wa':
      return yesNo('Show a non-Dummy unit momentarily and keep Wall Advantage (B9.324)', 'Forfeit Wall Advantage (B9.324)');
    case 'forceOut':
      return yesNo('Unmask momentarily: a unit of yours that sees an enemy hidden Gun out of Concealment Terrain, a concealed vehicle or unemplaced Gun out of it or in Motion, or a hidden vehicle along a woods-road or orchard-road, is shown (it keeps its "?"; a hidden one goes beneath a "?") and the enemy comes out (A12.14, A12.34, A12.2, A12.3)', 'Keep your "?" and hidden units as they are');
    case 'sniperForfeit':
      return hex
        ? [
            { id: 'attack', hex, glyph: '◎', tag: 'ATTACK', hint: 'Use the effective dr: the Sniper attacks (A14.2, A14.3)', choice: { yes: false } },
            { id: 'forfeit', hex, glyph: '⇄', tag: 'FORFEIT · MOVE THE SNIPER', hint: 'Forfeit this attack and reposition the Sniper counter, within the same placement requirements (A14.2)', choice: { yes: true } },
          ]
        : [];
    case 'searchCasualty':
      return yesNo('Roll the Search Casualty dr: a Final dr ≤ 1 Casualty Reduces a searching unit (A12.154); nothing is rolled where nothing entitles it', 'Make no Casualty dr');
    case 'deny': {
      const chosen = new Set(held?.units ?? []);
      const out: CzPromptChoice[] = (w.units ?? []).flatMap((u: PieceId) => {
        const p = env.state.pieces[u];
        if (!p || p.loc.kind !== 'hex') return [];
        const next = chosen.has(u) ? [...chosen].filter((x) => x !== u) : [...chosen, u];
        return [{ id: `deny-${u}`, hex: p.loc.hex, glyph: chosen.has(u) ? '●' : '○', tag: chosen.has(u) ? 'STAY HIDDEN' : 'DENY', hint: chosen.has(u) ? 'Stay hidden after all' : 'Give up HIP beneath a "?" to deny the enemy "?" gain (A12.32)', choice: { units: next } }];
      });
      // Declining is a choice too: every hidden unit stays hidden and the enemy may gain "?".
      if (out.length) out.push({ id: 'deny-none', hex: out[0]!.hex, glyph: '✕', tag: 'ALL STAY HIDDEN', hint: 'Every hidden unit stays hidden; the enemy may gain "?" (A12.32)', choice: { units: [] } });
      return out;
    }
    case 'sniperReveal': {
      // A14.21: each hidden Fortification of the owner in the compared hexes toggles; keeping all hidden is a choice too.
      const chosen = new Set(held?.forts ?? []);
      const out: CzPromptChoice[] = (w.forts ?? []).flatMap((f) => {
        const c = f.startsWith('fortified:') ? null : fortCounters(env).find((x) => x.id === f);
        const at = f.startsWith('fortified:') ? hexOfLoc(f.slice('fortified:'.length)) : c?.hex;
        if (!at) return [];
        const what = c ? fortKindName(c) : 'Fortified Building Location';
        const next = chosen.has(f) ? [...chosen].filter((x) => x !== f) : [...chosen, f];
        return [{ id: `reveal-${f}`, hex: at, glyph: chosen.has(f) ? '●' : '○', tag: chosen.has(f) ? 'KEEP HIDDEN' : 'REVEAL', hint: chosen.has(f) ? `Keep the ${what} hidden after all` : `Reveal the ${what}: its TEM then counts in the Sniper's comparison (A14.21, A12.33)`, choice: { forts: next } }];
      });
      if (hex) out.push({ id: 'reveal-none', hex: out[0]?.hex ?? hex, glyph: '✕', tag: 'KEEP ALL HIDDEN', hint: 'Reveal nothing: the comparison uses what the enemy sees (A14.21)', choice: { forts: [] } });
      return out;
    }
    case 'sniperCheck': {
      // A14.4: each eligible unit in the target Location toggles; the Check is made with those chosen, or none is made.
      const chosen = (held?.units ?? []).filter((u) => (w.units ?? []).includes(u));
      const out: CzPromptChoice[] = (w.units ?? []).flatMap((u: PieceId) => {
        const p = env.state.pieces[u];
        if (!p || p.loc.kind !== 'hex') return [];
        const on = chosen.includes(u);
        const next = on ? chosen.filter((x) => x !== u) : [...chosen, u];
        const name = pieceLabel(env, p);
        return [{ id: `check-${u}`, hex: p.loc.hex, glyph: on ? '●' : '○', tag: on ? 'LEAVE OUT' : 'JOIN CHECK', hint: on ? `${name} makes no Sniper Check after all` : `${name} joins the Sniper Check and becomes TI (A14.4, A4.8); a "?" is lost in a Good Order enemy LOS (A12.141)`, choice: { units: next }, hold: true }];
      });
      if (!hex) return out;
      if (chosen.length) {
        const { drm, explain } = sniperCheckDrm(env, chosen);
        out.push({ id: 'check-go', hex, glyph: '✓', tag: `SNIPER CHECK · DRM ${drm > 0 ? '+' : ''}${drm}`, hint: `One combined DR${explain.length ? ` (${explain.join(', ')})` : ''}: a Final DR ≤ 2 eliminates the enemy Sniper, a 3 pins it; every unit taking part becomes TI (A14.4)`, choice: { units: chosen } });
      }
      out.push({ id: 'check-none', hex, glyph: '✕', tag: 'NO CHECK', hint: 'Make no Sniper Check: no unit becomes TI (A14.4)', choice: { units: [] } });
      return out;
    }
    case 'interdict': {
      const chosen = new Set(held?.locs ?? []);
      const units = new Set(held?.units ?? []);
      const stacks: CzPromptChoice[] = (w.stacks ?? []).map((l) => {
        const next = chosen.has(l) ? [...chosen].filter((x) => x !== l) : [...chosen, l];
        return { id: `int-${l}`, hex: hexOfLoc(l), glyph: chosen.has(l) ? '●' : '○', tag: chosen.has(l) ? 'KEEP "?"' : 'UNMASK', hint: chosen.has(l) ? 'Keep this "?"' : 'Forfeit this "?" to Interdict or force a re-route (A10.533)', choice: { locs: next, units: [...units] } };
      });
      // A hidden unit gives up HIP beneath a "?" and forfeits it at once (A12.32 "to affect an enemy unit during that unit's RtPh").
      const hidden: CzPromptChoice[] = (w.units ?? []).flatMap((u: PieceId) => {
        const p = env.state.pieces[u];
        if (!p || p.loc.kind !== 'hex') return [];
        const next = units.has(u) ? [...units].filter((x) => x !== u) : [...units, u];
        return [{ id: `int-${u}`, hex: p.loc.hex, glyph: units.has(u) ? '●' : '○', tag: units.has(u) ? 'STAY HIDDEN' : 'UNMASK', hint: units.has(u) ? 'Stay hidden after all' : 'Give up HIP and become Known to Interdict or force a re-route (A12.32, A10.533)', choice: { locs: [...chosen], units: next } }];
      });
      const all = [...stacks, ...hidden];
      // Declining is a choice too: every "?" kept and every hidden unit left hidden; the rout goes on (A10.533).
      if (all.length) all.push({ id: 'int-none', hex: hex ?? all[0]!.hex, glyph: '✕', tag: 'KEEP ALL', hint: 'Keep every "?" and leave every hidden unit hidden: no Interdiction or re-route from them (A10.533)', choice: { locs: [], units: [] } });
      return all;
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
 * Interdict", and for a hidden unit "Unmask to strip '?'", "Unmask to force out", "Unmask to Interdict", "Reveal to deny '?' gain" and (Personnel) "Reveal
 * rather than PAATC".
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
    const force = get(keys, 'forceOut') ?? true;
    out.push({ key, label: 'Unmask to force out', active: force, hint: `${force ? 'On' : 'Off'}: at the start of each RPh a real unit here that sees an enemy hidden Gun out of Concealment Terrain, or a concealed vehicle out of it or in Motion, ${force ? 'is shown momentarily (it keeps its "?") and forces it out' : 'stays masked'} (A12.14, A12.34, A12.2)`, patch: { forceOut: !force } });
    const int = get(keys, 'interdict') ?? false;
    out.push({ key, label: 'Unmask to Interdict', active: int, hint: `${int ? 'On' : 'Off'}: in the enemy's rout step, and as each enemy rout in its LOS ends, this stack ${int ? 'gives up its "?" to Interdict and force re-routes' : 'keeps its "?"'} (A10.533)`, patch: { interdict: !int } });
  }
  // Each hidden unit's orders carry its name (two of one name told apart by their place in the list).
  const names = hidden.map((u) => (env.state.pieces[u] ? pieceLabel(env, env.state.pieces[u]!).replace(/^\S+ /, '') : u));
  const nameOf = (k: number) => `${names[k]}${names.filter((n) => n === names[k]).length > 1 ? ` (${names.slice(0, k + 1).filter((n) => n === names[k]).length})` : ''}`;
  for (const [k, u] of hidden.entries()) {
    const who = nameOf(k);
    const at = out.length;
    const strip = get([u], 'strip') ?? false;
    const deny = get([u], 'deny') ?? false;
    out.push({ key: u, label: 'Unmask to strip "?"', active: strip, hint: `${strip ? 'On' : 'Off'}: this hidden unit ${strip ? 'goes beneath a "?" and is shown momentarily' : 'stays hidden'} when an enemy "?" it sees acts (A12.14; Q&A to A12.31 & A12.32)`, patch: { strip: !strip } });
    const force = get([u], 'forceOut') ?? false;
    out.push({ key: u, label: 'Unmask to force out', active: force, hint: `${force ? 'On' : 'Off'}: at the start of each RPh this hidden unit ${force ? 'goes beneath a "?", is shown momentarily and forces out' : 'stays hidden from'} an enemy hidden Gun out of Concealment Terrain, or a concealed vehicle out of it or in Motion, that it sees (A12.14, A12.34)`, patch: { forceOut: !force } });
    const int = get([u], 'interdict') ?? false;
    out.push({ key: u, label: 'Unmask to Interdict', active: int, hint: `${int ? 'On' : 'Off'}: in the enemy's rout step, and as each enemy rout in its LOS ends, this hidden unit ${int ? 'gives up HIP and becomes Known to Interdict and force re-routes' : 'stays hidden'} (A12.32, A10.533)`, patch: { interdict: !int } });
    out.push({ key: u, label: 'Reveal to deny "?" gain', active: deny, hint: `${deny ? 'On' : 'Off'}: at the end of the enemy's Player Turn this hidden unit ${deny ? 'gives up HIP beneath a "?" to deny the enemy "?" gain' : 'stays hidden'} (A12.32)`, patch: { deny: !deny } });
    // A hidden Personnel unit takes A12.41's PAATC (A12.3); a vehicle never does (Q&A to A12.15 & A12.2).
    if (!isVehicleDef(defOf(env, env.state.pieces[u]!))) {
      const paatc = get([u], 'revealPaatc') ?? false;
      out.push({ key: u, label: 'Reveal rather than PAATC', active: paatc, hint: `${paatc ? 'On' : 'Off'}: an enemy vehicle entering here ${paatc ? 'finds this hidden unit revealed' : 'makes this hidden unit take the combined PAATC; passed, it stays hidden'} (A12.41, A12.3)`, patch: { revealPaatc: !paatc } });
    }
    for (let i = at; i < out.length; i++) out[i] = { ...out[i]!, label: `${who}: ${out[i]!.label}` };
  }
  return out;
}

export const isWindow = (d: Decision | undefined): boolean => d?.kind === CZ_WINDOW;
