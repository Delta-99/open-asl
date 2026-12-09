import { SUSPENDED, type Action, type Ctx, type Decision, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import type { LocId } from '../common/location';

/*
 * The owner's choices about a "?" or a hidden unit made while the other side waits (ASLRB A12.1 footnote 18: the referee
 * "reports to the opponent only those moves and attacks which he judges the opponent will be able to see"). At the table
 * the opponent learns nothing from how long such a choice takes; online a pause is information. So each such choice is
 * a window:
 *
 * - it opens on a condition the waiting side can know, never on whether the owner has a real unit, a Dummy or a hidden
 *   unit able to make the choice;
 * - it lasts a fixed time and closes on time, the same whether the owner was asked ("Ask each time") or a standing order
 *   answers ("Don't ask"), and is charged to no clock (`deadlineClass: 'window'`);
 * - one recorded action answers it, carrying the choice, in either mode.
 *
 * The window is a suspension of the resolution that raised it (`ctx.suspend`): the action resolves again with the answer.
 * The mode and the standing orders are kept off the recording (the server, per seat; the browser in a hotseat game), and
 * the answer they give is worked out by `czStandingChoice`. Hotseat and computer games have no remote opponent, so there
 * the prompt or the standing order applies at once.
 */

export const CZ_WINDOW = 'asl.cz.window';

/**
 * - `strip`: a concealed watcher momentarily forfeits its "?" (or a hidden one is placed beneath a "?") so that an enemy
 *   "?" whose loss activity it sees comes off (A12.14 last case; Q&A to A12.31 & A12.32);
 * - `deny`: hidden units give up HIP to deny the enemy's "?" gain at the end of its Player Turn (A12.32);
 * - `checks`: how many Morale Level 7 checks a Dummy stack makes (A12.14 "the owner declares how many DRs");
 * - `paatc`: a "?" stack, or the hidden units of a Location, entered by an enemy vehicle reveal themselves or take the combined
 *   PAATC (A12.41, A12.3);
 * - `wa`: a "?" stack claimed over for Wall Advantage shows a non-Dummy unit or forfeits WA (B9.324);
 * - `interdict`: "?" stacks forfeit their "?", and hidden units their HIP, in the RtPh to Interdict or force a re-route
 *   (A10.533, A12.32): at the start of a side's rout step, and as each router's rout ends (`loc`: where it stands);
 * - `searchCasualty`: the DEFENDER "may make one Casualty dr" after a Search or a Mopping Up (A12.154). It opens on a
 *   public condition (every Mopping Up; a Search that showed an entitlement, or a card's Booby Trap capability), so its
 *   pause never tells that a hidden minefield or an unseen unit entitles it.
 * - `forceOut`: a concealed watcher momentarily forfeits its "?" (or a hidden one is placed beneath a "?") so that an enemy
 *   whose mere presence in a Good Order LOS costs it its hidden or concealed status comes out: a hidden Gun out of
 *   Concealment Terrain (A12.34), a concealed vehicle or unemplaced Gun out of it or in Motion (A12.2) (A12.14 last case).
 * - `sniperForfeit`: the Sniper player may forfeit an effective Sniper dr to reposition his Sniper counter (A14.2). It
 *   hides nothing (the dr is public, and it opens on every effective dr); `loc` is the counter's hex. Its standing order
 *   attacks.
 * - `sniperReveal`: the target side may reveal hidden Fortifications in the equidistant hexes an enemy Sniper's Alternate
 *   Target is chosen among, so their TEM counts in the comparison (A14.21). It opens whenever the Sniper side cannot rule
 *   one out there (a public condition), whatever the owner holds; `stacks` are those hexes, `forts` the owner's hidden
 *   Fortifications in them. Its standing order reveals nothing.
 * - `sniperCheck`: the side attacked by an effective Sniper attack may make a Sniper Check with any of its eligible units in
 *   the target Location (A14.4). It opens whenever the Sniper side cannot tell that no such unit is there (a public
 *   condition), whatever the owner holds; `loc` is the target Location, `units` the owner's eligible units. Its standing
 *   order makes no Check.
 */
export type CzWindowKind = 'strip' | 'deny' | 'checks' | 'paatc' | 'wa' | 'interdict' | 'searchCasualty' | 'forceOut' | 'sniperForfeit' | 'sniperReveal' | 'sniperCheck';

/**
 * An answer: `yes` for the two-way windows, `n` for checks, `units` (hidden units) for deny, `locs` ("?" stacks) and `units`
 * for interdict, `forts` (hidden Fortifications) for sniperReveal, `units` (the participants) for sniperCheck.
 */
export interface CzChoice {
  yes?: boolean;
  n?: number;
  units?: PieceId[];
  locs?: LocId[];
  forts?: string[];
}

/** What a window shows its owner. The other side sees only `window` and `loc` (`redactDecision`). */
export interface CzWindowData {
  window: CzWindowKind;
  /** The Location the window is about, public: the enemy stack that acted, the stack attacked, entered or claimed over. */
  loc?: LocId;
  /** The owner's: the stacks ("?" Locations) or hidden units the choice can apply to, and the choice's range. */
  stacks?: LocId[];
  units?: PieceId[];
  /** The owner's hidden Fortifications the choice can reveal (`sniperReveal`): counter ids, `fortified:<loc>`. */
  forts?: string[];
  max?: number;
  /** The choice made when nothing else answers (the engine's own standing order). */
  fallback: CzChoice;
  /**
   * A window asked as a decision of its own rather than inside a suspended resolution (the first RPh's force-out windows,
   * A12.34): its place in the series, answered through `CZ_START_ANSWER`.
   */
  start?: number;
}

/** The answer to a window asked as a decision of its own (`start` set): the ruleset that asked it applies it. */
export const CZ_START_ANSWER = 'asl.cz.window.startAnswer';
export type CzStartAnswerFn = (ctx: Ctx, d: Decision, choice: CzChoice) => void;

export type CzWindowAction = Action & { type: 'cz.window'; choice: CzChoice };

/**
 * Standing orders, per "?" stack (keyed by any of its "?" piece ids) or per hidden unit (its id). Unset orders take the
 * defaults of `CZ_ORDER_DEFAULTS`.
 */
export interface CzOrders {
  /** "Unmask to strip '?'". */
  strip?: boolean;
  /** "Reveal to deny '?' gain" (hidden units). */
  deny?: boolean;
  /** "Rolls as N units" (a Dummy stack; a real stack rolls for its units). */
  rollsAs?: number;
  /** "Reveal rather than PAATC" (a "?" stack or a hidden unit). */
  revealPaatc?: boolean;
  /** "Show to keep WA". */
  showWa?: boolean;
  /** "Unmask to Interdict" (a "?" stack or a hidden unit). */
  interdict?: boolean;
  /** "Roll for Search casualties": side-wide, kept under the key `CZ_SIDE_KEY` (A12.154). */
  searchCasualty?: boolean;
  /** "Unmask to force hidden or concealed units out" (A12.14 with A12.34, A12.2). */
  forceOut?: boolean;
  /** "Forfeit to reposition" an effective Sniper dr: side-wide, kept under the key `CZ_SIDE_KEY` (A14.2). */
  sniperForfeit?: boolean;
  /** "Reveal Fortifications for an enemy Sniper's Alternate Target": side-wide, under `CZ_SIDE_KEY` (A14.21). */
  sniperReveal?: boolean;
  /** "Sniper Check with every eligible unit" after an effective enemy Sniper attack: side-wide, under `CZ_SIDE_KEY` (A14.4). */
  sniperCheck?: boolean;
}

/** The key of the standing orders that belong to the whole side rather than to one stack or unit. */
export const CZ_SIDE_KEY = '*';

/** The two modes a seat may play windows in. */
export type CzMode = 'auto' | 'ask';
export interface CzPrefs {
  mode?: CzMode;
  orders?: Record<string, CzOrders>;
}

/**
 * Defaults: a "?" stack strips and forces out (the watcher keeps its "?" afterwards, a momentary showing); a hidden unit does
 * not give up HIP for either unless told to; no HIP is given up to deny gain; a "?" stack takes the PAATC rather than reveal itself;
 * it shows a unit to keep WA; it keeps its "?" in the RtPh; it rolls for Search casualties; a Sniper attacks rather than
 * forfeit an effective dr; no hidden Fortification is revealed for an enemy Sniper's comparison; no Sniper Check is made
 * (every unit making one becomes TI, so it is asked each time). A Dummy stack rolls as its height less one.
 */
export const CZ_ORDER_DEFAULTS = { strip: true, stripHidden: false, deny: false, revealPaatc: false, showWa: true, interdict: false, searchCasualty: true, forceOut: true, forceOutHidden: false, sniperForfeit: false, sniperReveal: false, sniperCheck: false } as const;

/**
 * Ask a window of `owner` (or take its answer, when the resolution is being resolved again with it). Returns the choice.
 */
export function askCzWindow(ctx: Ctx, owner: SideId, data: CzWindowData): CzChoice {
  const a = (ctx.answer() ?? ctx.suspend({ kind: CZ_WINDOW, owner, deadlineClass: 'window', data: data as unknown as Record<string, unknown> })) as CzWindowAction;
  return a.choice ?? data.fallback;
}

export const czWindowData = (d: Decision): CzWindowData => d.data as unknown as CzWindowData;

/** Why a choice cannot answer a window, or null. */
export function czChoiceIllegal(d: Decision, c: CzChoice | undefined): string | null {
  if (!c || typeof c !== 'object') return 'Give a choice';
  const w = czWindowData(d);
  switch (w.window) {
    case 'checks':
      if (!Number.isInteger(c.n) || c.n! < 1 || c.n! > Math.max(1, w.max ?? 1)) return `Roll at least one DR and at most ${Math.max(1, w.max ?? 1)} (A12.14)`;
      return null;
    case 'deny':
      if (!Array.isArray(c.units) || c.units.some((u) => !(w.units ?? []).includes(u))) return 'Choose among your hidden units that could deny the "?"';
      return null;
    case 'interdict':
      if (!Array.isArray(c.locs) || c.locs.some((l) => !(w.stacks ?? []).includes(l))) return 'Choose among your "?" stacks';
      if (c.units !== undefined && (!Array.isArray(c.units) || c.units.some((u) => !(w.units ?? []).includes(u)))) return 'Choose among your hidden units in the LOS of the routing units';
      return null;
    case 'sniperReveal':
      if (!Array.isArray(c.forts) || c.forts.some((f) => !(w.forts ?? []).includes(f))) return 'Choose among your hidden Fortifications in those hexes (A14.21)';
      return null;
    case 'sniperCheck':
      if (!Array.isArray(c.units) || c.units.some((u) => !(w.units ?? []).includes(u))) return 'Choose among your units in the target Location that may make a Sniper Check (A14.4)';
      return null;
    default:
      return typeof c.yes === 'boolean' ? null : 'Answer yes or no';
  }
}

/** The order set for a stack or unit: the first of `keys` that has the field. */
function orderOf<K extends keyof CzOrders>(prefs: CzPrefs | undefined, keys: string[], field: K): CzOrders[K] | undefined {
  for (const k of keys) {
    const v = prefs?.orders?.[k]?.[field];
    if (v !== undefined) return v;
  }
  return undefined;
}

/**
 * The answer the standing orders give a window (the "Don't ask" mode, and an "Ask each time" prompt left unanswered).
 * `keysOf(loc)` lists the order keys of the owner's stack in a Location (its "?" ids).
 */
export function czStandingChoice(d: Decision, prefs: CzPrefs | undefined, keysOf: (loc: LocId) => string[]): CzChoice {
  const w = czWindowData(d);
  const stackKeys = (w.stacks ?? []).flatMap(keysOf);
  switch (w.window) {
    case 'checks': {
      const n = orderOf(prefs, stackKeys, 'rollsAs');
      return n === undefined ? w.fallback : { n: Math.min(Math.max(1, n), Math.max(1, w.max ?? 1)) };
    }
    case 'deny':
      return { units: (w.units ?? []).filter((u) => orderOf(prefs, [u], 'deny') ?? CZ_ORDER_DEFAULTS.deny) };
    case 'interdict':
      return {
        locs: (w.stacks ?? []).filter((l) => orderOf(prefs, keysOf(l), 'interdict') ?? CZ_ORDER_DEFAULTS.interdict),
        units: (w.units ?? []).filter((u) => orderOf(prefs, [u], 'interdict') ?? CZ_ORDER_DEFAULTS.interdict),
      };
    case 'strip': {
      const stack = orderOf(prefs, stackKeys, 'strip');
      const hidden = (w.units ?? []).some((u) => orderOf(prefs, [u], 'strip') ?? CZ_ORDER_DEFAULTS.stripHidden);
      return { yes: (stackKeys.length > 0 && (stack ?? CZ_ORDER_DEFAULTS.strip)) || hidden || (!stackKeys.length && !(w.units ?? []).length && !!w.fallback.yes) };
    }
    case 'forceOut': {
      const stack = orderOf(prefs, stackKeys, 'forceOut');
      const hidden = (w.units ?? []).some((u) => orderOf(prefs, [u], 'forceOut') ?? CZ_ORDER_DEFAULTS.forceOutHidden);
      return { yes: (stackKeys.length > 0 && (stack ?? CZ_ORDER_DEFAULTS.forceOut)) || hidden };
    }
    case 'paatc':
      // The stack's order, else that of a hidden unit there (A12.41 with A12.3): any of them set to reveal reveals.
      return { yes: orderOf(prefs, stackKeys, 'revealPaatc') ?? ((w.units ?? []).some((u) => orderOf(prefs, [u], 'revealPaatc') === true) || CZ_ORDER_DEFAULTS.revealPaatc) };
    case 'wa':
      return { yes: orderOf(prefs, stackKeys, 'showWa') ?? CZ_ORDER_DEFAULTS.showWa };
    case 'searchCasualty':
      return { yes: orderOf(prefs, [CZ_SIDE_KEY], 'searchCasualty') ?? CZ_ORDER_DEFAULTS.searchCasualty };
    case 'sniperForfeit':
      return { yes: orderOf(prefs, [CZ_SIDE_KEY], 'sniperForfeit') ?? CZ_ORDER_DEFAULTS.sniperForfeit };
    case 'sniperReveal':
      return { forts: (orderOf(prefs, [CZ_SIDE_KEY], 'sniperReveal') ?? CZ_ORDER_DEFAULTS.sniperReveal) ? [...(w.forts ?? [])] : [] };
    case 'sniperCheck':
      return { units: (orderOf(prefs, [CZ_SIDE_KEY], 'sniperCheck') ?? CZ_ORDER_DEFAULTS.sniperCheck) ? [...(w.units ?? [])] : [] };
  }
}

/**
 * The windows no secret can shape: their owner holds nothing hidden the answer could bear on, and the window opens on public
 * dice alone. Only the Sniper's own forfeit (A14.2): the Sniper player decides about his own public dr and his own counter.
 * Every other window is owned by a side that may hold a "?", a hidden unit or a hidden Fortification it bears on (A12.1
 * footnote 18), and the Sniper Check's eligible units may be unseen (A14.4), so they keep the fixed wait in every mode: a
 * window that closed at once whenever a standing order answered would tell the waiting side which mode the owner plays,
 * and a player could keep "Ask each time" for the moments he holds something.
 */
export const CZ_SECRET_FREE: readonly CzWindowKind[] = ['sniperForfeit'];

/** Whether a window is one no secret can shape (`CZ_SECRET_FREE`). */
export const czSecretFree = (d: Decision): boolean => d.kind === CZ_WINDOW && CZ_SECRET_FREE.includes(czWindowData(d).window);

/**
 * Whether an open window is answered at once online, without its fixed wait: a window no secret can shape whose owner
 * plays "Don't ask", so his standing order answers it. Worked out from the window and the owner's own settings alone, never
 * from what either side holds, so the wait is the same whatever is hidden. In "Ask each time" the prompt is shown and the
 * window waits for its answer (an early answer then closes it, `czSecretFree`).
 */
export const czClosesAtOnce = (d: Decision, prefs: CzPrefs | undefined): boolean => czSecretFree(d) && (prefs?.mode ?? 'auto') !== 'ask';

/** The ways a window may be answered (the legal list: random play, the computer opponent). */
/** The most items whose every subset a window lists as a choice; beyond it: none, all, and each alone. */
const SUBSETS_MAX = 8;
/** The subsets of `xs` a window offers, in a fixed order: none, all, each alone, then the rest by size. */
function subsetsOf(xs: readonly string[]): string[][] {
  if (!xs.length) return [[]];
  const head = [[], [...xs], ...(xs.length > 1 ? xs.map((x) => [x]) : [])];
  if (xs.length > SUBSETS_MAX || xs.length < 3) return head;
  const rest: string[][] = [];
  for (let m = 1; m < (1 << xs.length) - 1; m++) {
    const sub = xs.filter((_, k) => m & (1 << k));
    if (sub.length > 1) rest.push(sub);
  }
  return [...head, ...rest.sort((a, b) => a.length - b.length)];
}

function choicesOf(d: Decision): CzChoice[] {
  const w = czWindowData(d);
  switch (w.window) {
    case 'checks':
      return Array.from({ length: Math.max(1, w.max ?? 1) }, (_, k) => ({ n: k + 1 }));
    case 'deny':
      return [{ units: [] }, ...(w.units?.length ? [{ units: [...w.units] }] : [])];
    case 'interdict':
      return [{ locs: [], units: [] }, ...(w.stacks?.length || w.units?.length ? [{ locs: [...(w.stacks ?? [])], units: [...(w.units ?? [])] }] : [])];
    case 'sniperReveal':
      // Any of the hidden Fortifications there may be revealed (A14.21), each apart from the others.
      return subsetsOf(w.forts ?? []).map((forts) => ({ forts }));
    case 'sniperCheck':
      // No Check, or any set of the eligible units (A14.4: "any ... unit ... may attempt"; the set decides the DRM).
      return subsetsOf(w.units ?? []).map((units) => ({ units }));
    default:
      return [{ yes: true }, { yes: false }];
  }
}

/** A window is a fixed wait whose existence and shape are public; what it offers its owner is not. */
export const czWindowModule: RuleModule = {
  id: 'asl.czWindow',
  ref: 'ASLRB A12.1 footnote 18, A12.14',
  install(r) {
    // A module installed earlier that asks its windows as decisions of their own (the Sniper's, A14.2-A14.4) answers them.
    r.procedure<CzStartAnswerFn>(
      CZ_START_ANSWER,
      (next) =>
        next ??
        (() => {
          throw new Error('no ruleset asks this window as a decision');
        }),
    );
    r.action<CzWindowAction>({
      type: 'cz.window',
      decisionKinds: [CZ_WINDOW],
      legal: (_env, d) => choicesOf(d).map((choice) => ({ type: 'cz.window', choice }) as CzWindowAction),
      validate: (_env, a, d) => czChoiceIllegal(d, a.choice),
      resolve: (ctx, a, d) => {
        if (czWindowData(d).start === undefined) throw new Error('answered through the suspended resolution');
        ctx.proc<CzStartAnswerFn>(CZ_START_ANSWER)(ctx, d, a.choice);
      },
    });
    // A window left open past its time (a computer opponent's, a test's) takes the engine's own standing order.
    r.autoResolver({ id: 'asl.cz.window.timeout', decisionKind: CZ_WINDOW, resolve: (_env, d, reason) => (reason === 'timeout' ? { type: 'cz.window', choice: czWindowData(d).fallback } : null) });
    r.redact({
      id: 'asl.cz.window.redact',
      redactDecision: (d0: Decision, viewer: SideId | null) => {
        // A suspended resolution carries the answers given so far, the other side's window answers among them: no view
        // holds it (the server resolves from its own state).
        let d = d0;
        if (d.data && SUSPENDED in d.data) {
          const { [SUSPENDED]: _s, ...data } = d.data;
          void _s;
          d = { ...d, data };
        }
        if (d.kind !== CZ_WINDOW || viewer === d.owner) return d;
        const w = czWindowData(d);
        return { ...d, data: { window: w.window, ...(w.loc ? { loc: w.loc } : {}) } };
      },
    });
  },
};

/** Whether a decision is a window (for the interface and the server). */
export const isCzWindow = (d: Decision | undefined): boolean => d?.kind === CZ_WINDOW;

export type { QueryEnv };
