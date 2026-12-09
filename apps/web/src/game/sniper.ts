import type { Decision, GameState, HexId, QueryEnv, SideId } from '@asl/engine';
import { CZ_ORDER_DEFAULTS, CZ_SIDE_KEY, fortCounters, fortifiedState, sniperPinned, type CzOrders, type CzPrefs, SNIPER_CHOICE_DECISION, SNIPER_EXT, SNIPER_PLACE_DECISION, SNIPER_RANDOM, SNIPER_REPOSITION_DECISION, SNIPER_REACH, currentSan, hasSniper, hexOfLoc, levelOfLoc, pieceLabel, printedSan, sniperPlacement, sniperView, statics, type SniperState } from '@asl/rules';

/*
 * The full ASL Sniper on the board and the HUD (ASLRB A14.01, A14.1, A14.2): the counters drawn on their hexes, the
 * placement before play (the legal hexes lit, the six-hex reach of the one pointed at or chosen, a handle that places
 * it), and each side's current SAN.
 */

/** A side's Sniper counter on the map: its hex and its VASL art (`sniper-<nationality>`; pinned, `SniperBS`). */
export interface SniperCounter {
  side: SideId;
  hex: HexId;
  art: string;
  /** A14.31: pinned for the rest of the Player Turn, its counter on its red-on-white side. */
  pinned: boolean;
}

/** The Sniper counters on the map (A14.2): drawn on top of their hex's stack, as a marker. */
export function sniperCounters(state: Pick<GameState, 'ext'>, sides: { side: SideId; nationality: string }[]): SniperCounter[] {
  const st = state.ext[SNIPER_EXT] as SniperState | undefined;
  const out: SniperCounter[] = [];
  for (const [side, r] of Object.entries(st?.sides ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!r.hex) continue;
    const nat = sides.find((s) => s.side === side)?.nationality ?? side;
    // A14.31: "A pinned Sniper has its counter flipped to its red-on-white side" (VASL's generic pinned Sniper face).
    out.push({ side, hex: r.hex, art: r.pinned ? 'SniperBS' : `sniper-${nat}`, pinned: !!r.pinned });
  }
  return out;
}

/** The SAN as the HUD shows it: the card's and the current one (A14.1, A14.4). */
export function sanShown(env: QueryEnv, side: SideId): { printed: number | undefined; now: number | undefined; sniper: boolean } {
  return { printed: printedSan(env, side), now: currentSan(env, side), sniper: hasSniper(env, side) };
}

/** The HUD's SAN tooltip (A14.01, A14.1). */
export function sanTitle(printed: number | undefined, now: number | undefined, fullAsl: boolean): string {
  if (printed === undefined) return 'Sniper Activation Number: the Starter Kit has no snipers, so there is none to roll against';
  if (!fullAsl) return `Sniper Activation Number ${printed} (ASLRB A14.1)`;
  if (printed < 2) return `Sniper Activation Number ${printed}: below 2, so this side has no Sniper (ASLRB A14.01, A14.1)`;
  if (now !== undefined && now < 2) return `Sniper Activation Number ${now} (${printed} on the card): its Sniper was eliminated until the SAN fell below 2, so the counter is removed and this side makes no further Sniper attacks (ASLRB A14.1, A14.4)`;
  const reduced = now !== undefined && now !== printed ? `; ${printed} on the card, now ${now} (ASLRB A14.4)` : '';
  return `Sniper Activation Number ${now ?? printed}${reduced}: a TH, MC, TC, IFT or Entrenching Original DR equal to it, made by the other side in a fire phase or the MPh, calls for a Sniper attack (ASLRB A14.1)`;
}

export interface SniperPlaceUi {
  /** Whether the viewer places the counter now. */
  mine: boolean;
  /** The action that answers: the placement before play, or the repositioning after a forfeit (A14.2). */
  action: 'sniper.place' | 'sniper.reposition';
  /** The hexes the counter may go in (the placer's own). */
  lit: HexId[];
  /** How many enemy-occupied hexes each lit hex reaches (A14.2's "≥ six ... if possible"). */
  need: number;
  /** The lit hex pointed at or chosen, whose reach is shown. */
  focus: HexId | null;
  /** The enemy-occupied hexes within six hexes of `focus`. */
  reach: HexId[];
  /** The hexes exactly six hexes from `focus`: the edge of its reach. */
  edge: HexId[];
  /** The placing handle, on the chosen hex. */
  confirm: { hex: HexId; hint: string } | null;
  /** The read-only line for the panel. */
  note: string;
}

/**
 * The placement decision as a seat sees it (A14.2), before play or when repositioning after a forfeited effective dr
 * ("within the same placement requirements"). The placer: the lit hexes (from his own view, as the engine works them
 * out), the reach of the one pointed at or chosen, and the handle that places it. The other seat: who is placing.
 */
export function sniperPlaceUi(env: QueryEnv, decision: Decision | null | undefined, viewer: SideId | null, chosen: HexId | null, hover: HexId | null, label: (h: HexId) => string = (h) => h): SniperPlaceUi | null {
  if (decision?.kind !== SNIPER_PLACE_DECISION && decision?.kind !== SNIPER_REPOSITION_DECISION) return null;
  const moving = decision.kind === SNIPER_REPOSITION_DECISION;
  const action = moving ? 'sniper.reposition' : 'sniper.place';
  const who = statics(env).scenario.sides.find((s) => s.side === decision.owner)?.name ?? decision.owner;
  if (viewer !== decision.owner) {
    const note = moving
      ? `${who} forfeited an effective Sniper dr and is repositioning the Sniper counter, in an unoccupied hex within six hexes of as many enemy-occupied hexes as it can, up to six (ASLRB A14.2).`
      : `${who} is placing the Sniper counter, in an unoccupied hex within six hexes of as many enemy-occupied hexes as it can, up to six. It appears on the map once placed (ASLRB A14.2).`;
    return { mine: false, action, lit: [], need: 0, focus: null, reach: [], edge: [], confirm: null, note };
  }
  const map = statics(env).map;
  const { hexes, need } = sniperPlacement(env, decision.owner);
  const lit = new Set(hexes);
  const pick = chosen && lit.has(chosen) ? chosen : null;
  const focus = hover && lit.has(hover) ? hover : pick;
  const enemy = [...sniperView(env, decision.owner).enemy];
  const reach = focus ? enemy.filter((h) => map.distance(focus, h) <= SNIPER_REACH).sort() : [];
  const count = (h: HexId) => enemy.filter((e) => map.distance(h, e) <= SNIPER_REACH).length;
  const edge = focus ? [...map.hexes()].map((h) => h.id).filter((h) => map.distance(focus, h) === SNIPER_REACH).sort() : [];
  // A14.2: within six hexes of as many enemy-occupied hexes as possible, up to six.
  const rule = need === 0 ? 'any unoccupied hex, as no enemy unit is on the map' : `an unoccupied hex within six hexes of ${need} enemy-occupied hex${need === 1 ? '' : 'es'}${need < 6 ? ', the most any hex has' : ''}`;
  const verb = moving ? 'Move' : 'Place';
  return {
    mine: true,
    action,
    lit: hexes,
    need,
    focus,
    reach,
    edge,
    confirm: pick ? { hex: pick, hint: `${verb} the Sniper counter ${moving ? 'to' : 'in'} ${label(pick)}: within six hexes of ${count(pick)} enemy-occupied hex${count(pick) === 1 ? '' : 'es'} (ASLRB A14.2)` } : null,
    note: moving
      ? `Your effective Sniper dr is forfeited: move your Sniper counter to a green hex, ${rule} (ASLRB A14.2). Pick one, then press ✓ MOVE SNIPER.`
      : `Place your Sniper counter in a green hex, ${rule} (ASLRB A14.2). Pick one, then press ✓ PLACE SNIPER.`,
  };
}

/** One handle of a Sniper target choice, on the map at `hex`. */
export interface SniperChoiceHandle {
  choice: string;
  hex: HexId;
  glyph: string;
  tag: string;
  hint: string;
}
export interface SniperChoiceUi {
  mine: boolean;
  step: 'hex' | 'location' | 'pick' | 'tie';
  /** Step `hex`: the equidistant hexes tied at the lowest TEM, lit; a click chooses one (A14.21). */
  lit: HexId[];
  /** The other steps: a handle per choice at the target hex. */
  handles: SniperChoiceHandle[];
  /** The read-only line for the panel, for either seat. */
  note: string;
}

/**
 * A Sniper target by its public token (A14.2, A14.23), as a handle or a line names it. The enemy Sniper counter (A14.31) is
 * named by its side when the attacking side is given (a spectator, or the other seat in hotseat, reads whose it is).
 */
export function sniperTargetName(env: QueryEnv, t: string, attacker?: SideId): string {
  if (t === 'sniper') return enemySniperName(env, attacker);
  if (t === 'cz') return 'the "?" stack';
  if (t === SNIPER_RANDOM) return 'Random Selection';
  if (t.startsWith('cz:')) return `concealed unit ${t.slice(3)}`;
  if (t.startsWith('u:')) return `unseen unit ${t.slice(2)}`;
  const p = env.state.pieces[t];
  return p ? pieceLabel(env, p) : t;
}

/** The Sniper counter of the side `attacker` attacks: "the German Sniper" (without a side, "the enemy Sniper"). */
export function enemySniperName(env: QueryEnv, attacker?: SideId | null): string {
  const enemy = attacker ? statics(env).scenario.sides.find((s) => s.side !== attacker) : undefined;
  return enemy ? `the ${enemy.name} Sniper` : 'the enemy Sniper';
}

/**
 * A unit a Sniper attack hit, named as it was when hit (`def`: its counter then, ASLRB A14.3): a squad later Reduced by a
 * LLMC is still the squad that was broken. Without `def`, as it stands now.
 */
export function sniperUnitName(env: QueryEnv, unit: string, def?: string): string {
  const p = env.state.pieces[unit];
  if (!p) return unit;
  return pieceLabel(env, def && env.statics && (statics(env).counters as Record<string, unknown>)[def] ? { ...p, defId: def } : p);
}

const locName = (loc: string, label: (h: HexId) => string) => `${label(hexOfLoc(loc))}${levelOfLoc(loc) ? ` level ${levelOfLoc(loc)}` : loc.includes(':') ? ` (${loc.slice(loc.indexOf(':') + 1)})` : ' ground level'}`;

/**
 * The Sniper player's choices of an attack's target (A14.2, A14.21) as a seat sees them: the tied hexes lit (A14.21), or
 * handles at the target hex for a Location (A14.2), the enemy Sniper or a CE crew before Random Selection (A14.2 EXC), and
 * the targets tied in Random Selection ("concealed unit 1/2" for a "?" stack's, A14.23). The other seat: a note only.
 */
export function sniperChoiceUi(env: QueryEnv, decision: Decision | null | undefined, viewer: SideId | null, label: (h: HexId) => string = (h) => h): SniperChoiceUi | null {
  if (decision?.kind !== SNIPER_CHOICE_DECISION) return null;
  const cur = (env.state.ext[SNIPER_EXT] as SniperState | undefined)?.current;
  if (!cur) return null;
  const who = statics(env).scenario.sides.find((s) => s.side === decision.owner)?.name ?? decision.owner;
  const mine = viewer === decision.owner;
  const at = label(cur.hex);
  const what =
    cur.step === 'hex'
      ? `the hex to attack among ${cur.choices.map(label).join(', ')}, equidistant with the lowest TEM (ASLRB A14.21)`
      : cur.step === 'location'
        ? `the Location to attack in ${at} (ASLRB A14.2)`
        : cur.step === 'pick'
          ? `the enemy Sniper or a CE crew as the target, or Random Selection, in ${locName(cur.loc!, label)} (ASLRB A14.2)`
          : `which tied target takes the Sniper dr; each other gets a new Sniper dr (ASLRB A14.2)`;
  if (!mine) return { mine, step: cur.step, lit: [], handles: [], note: `The ${who} Sniper chooses ${what}.` };
  // The tied hexes lit, each with a handle of its own over its counters (as the Search's hexes are), so a busy hex is found.
  if (cur.step === 'hex')
    return {
      mine,
      step: cur.step,
      lit: [...cur.choices],
      handles: cur.choices.map((h) => ({ choice: h, hex: h as HexId, glyph: '◎', tag: 'ATTACK', hint: `The Sniper attacks ${label(h as HexId)}: equidistant, with the lowest TEM (ASLRB A14.21)` })),
      note: `Choose ${what}: click a green hex, or its ◎ ATTACK handle.`,
    };
  const handles: SniperChoiceHandle[] = cur.choices.map((c) => {
    if (cur.step === 'location') return { choice: c, hex: cur.hex, glyph: '▤', tag: levelOfLoc(c) ? `LEVEL ${levelOfLoc(c)}` : c.includes(':') ? c.slice(c.indexOf(':') + 1).toUpperCase() : 'GROUND', hint: `Attack ${locName(c, label)} (ASLRB A14.2)` };
    if (c === SNIPER_RANDOM) return { choice: c, hex: cur.hex, glyph: '⚄', tag: 'RANDOM SELECTION', hint: 'A dr for each eligible target in the Location; the highest is attacked, all who tie are (ASLRB A.9, A14.2)' };
    const name = sniperTargetName(env, c, decision.owner);
    return { choice: c, hex: cur.hex, glyph: '◎', tag: name.toUpperCase(), hint: cur.step === 'pick' ? `Attack ${name} (ASLRB A14.2)` : `${name} takes the Sniper dr; the others each take a new one (ASLRB A14.2)` };
  });
  return { mine, step: cur.step, lit: [], handles, note: `Choose ${what}.` };
}

/** A standing order of a Sniper window, as a toggle on a Sniper counter's wheel. */
export interface SniperOrderEntry {
  /** The side whose order it is. */
  side: SideId;
  label: string;
  active: boolean;
  /** Why it does not apply now (the entry is greyed with it), or null. */
  disabled: string | null;
  hint: string;
  patch: CzOrders;
}

const orderOf = (prefs: CzPrefs, f: 'sniperForfeit' | 'sniperReveal' | 'sniperCheck'): boolean => prefs.orders?.[CZ_SIDE_KEY]?.[f] ?? CZ_ORDER_DEFAULTS[f];

/** Whether `side` holds a Fortification the enemy has not been shown (A12.33): its reveal could count for a Sniper (A14.21). */
function hiddenFortificationOf(env: QueryEnv, side: SideId): boolean {
  if (fortCounters(env).some((c) => c.side === side && c.hidden && !c.revealed && (c.kind === 'foxhole' || c.kind === 'trench' || c.kind === 'ditch' || c.kind === 'pillbox'))) return true;
  const st = fortifiedState(env);
  if (!st || st.side !== side) return false;
  return st.locations ? st.locations.some((l) => !(st.revealedLocs ?? []).includes(l)) : st.buildings.some((b) => !st.revealed.includes(b));
}

/**
 * The standing orders a player reaches on a Sniper counter's wheel (A14.2, A14.21, A14.4), for the sides he plays:
 * - on his own Sniper's counter, "Forfeit an effective dr to reposition" (the `sniperForfeit` window; default off: attack);
 * - on the enemy Sniper's counter, the orders of the side it attacks: "Reveal hidden Fortifications for its Alternate Target"
 *   (`sniperReveal`; default off) and "Sniper Check with every eligible unit" (`sniperCheck`; default off; the Check is put
 *   to him each time, the order answers a window he lets close).
 * Each is greyed with the reason when it cannot apply now. Spectators get none.
 */
export function sniperOrderEntries(env: QueryEnv, hex: HexId, mySides: SideId[], prefs: (side: SideId) => CzPrefs): SniperOrderEntry[] {
  const out: SniperOrderEntry[] = [];
  const sides = statics(env).scenario.sides;
  for (const c of sniperCounters(env.state, sides)) {
    if (c.hex !== hex) continue;
    if (mySides.includes(c.side)) {
      const on = orderOf(prefs(c.side), 'sniperForfeit');
      const pinned = sniperPinned(env, c.side);
      out.push({
        side: c.side,
        label: 'Forfeit an effective dr to reposition',
        active: on,
        disabled: pinned ? 'Pinned: this Sniper forfeits every further attack and repositioning this Player Turn (ASLRB A14.31); the order applies again once it is unpinned' : null,
        hint: `${on ? 'On' : 'Off'}. Standing order for the forfeit window when it is not put to you ("Ask each time" puts it to you). On: an effective Sniper dr (1 or 2) is forfeited and the counter repositioned. Off: an effective Sniper dr attacks (ASLRB A14.2)`,
        patch: { sniperForfeit: !on },
      });
      continue;
    }
    for (const mine of mySides) {
      if (mine === c.side) continue;
      const reveal = orderOf(prefs(mine), 'sniperReveal');
      const forts = hiddenFortificationOf(env, mine);
      out.push({
        side: mine,
        label: 'Reveal Fortifications for its Alternate Target',
        active: reveal,
        disabled: forts ? null : 'You hold no hidden Fortification (entrenchment, pillbox or Fortified Building Location) whose TEM a reveal could add (ASLRB A14.21, A12.33)',
        hint: `${reveal ? 'On' : 'Off'}. Standing order for the reveal window when it is not put to you. On: when this Sniper compares equidistant hexes, every hidden Fortification of yours among them is revealed and its TEM counts. Off: your hidden Fortifications stay hidden; the comparison uses what the enemy sees (ASLRB A14.21, A12.33)`,
        patch: { sniperReveal: !reveal },
      });
      const check = orderOf(prefs(mine), 'sniperCheck');
      out.push({
        side: mine,
        label: 'Sniper Check with every eligible unit',
        active: check,
        disabled: null,
        hint: `${check ? 'On' : 'Off'}. Standing order for a Sniper Check left unanswered: the Check is put to you after each effective attack of this Sniper. On: every eligible unit in the target Location makes it (each becomes TI). Off: no Check is made (ASLRB A14.4)`,
        patch: { sniperCheck: !check },
      });
    }
  }
  return out;
}

/** The HUD's Sniper state of a side (A14.31, A14.1): pinned this Player Turn, or its counter removed. */
export function sniperHudMark(env: QueryEnv, side: SideId): { pinned: boolean; removed: boolean } {
  const rec = (env.state.ext[SNIPER_EXT] as SniperState | undefined)?.sides[side];
  return { pinned: !!rec?.pinned && !!rec.hex, removed: !!rec && !rec.hex };
}
