import { sha256Hex, type Action, type Ctx, type Decision, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { byId, defOf, hexOf, isVehicleDef, otherSide, statics, swHeldBy } from '../common/pieces';
import { hexOfLoc, locKey, locOf, locationsOf, type LocId } from '../common/location';
import { UNKNOWN_DEF_ID, type UnknownDef } from '../common/statics';
import { FP, areaFireColumn, type ApplyResultFn, type FireAttackCtx } from '../sk1/fire';
import { hasLos, isVisibleTo, knownEnemyAt } from '../sk1/known';
import { FIRST_FIRE, MOVE_ENTER, MOVE_ENTERED, MOVE_FINISH, type MoveEnteredFn, moveInternals, moveState, type MoveEnterFn, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { OFFBOARD_SETUP_DECISION, SETUP_PLACED, placementHexes, type SetupAction, type SetupPlacedFn } from '../sk1/scenario';
import { P as MP, type CasualtyFn } from '../sk1/morale';
import { ROUT_ENTER, ROUT_START_SIDE, type RoutEnterFn, type RoutStartSideFn } from '../sk1/rout';
import { CCP, ccStateOf, type CcFn, type CcRunFn } from '../sk1/closeCombat';
import { isWoodsRoad } from '../sk1/terrain';
import { BYPASS_CZ, type BypassCzFn } from './bypass';
import { WA_CONTEST, forfeitWa, hasWa, waUnseenAcross, type WaContestFn } from './wallAdvantage';
import { gun, inMelee, isBroken, isGoodOrder, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { volBreakEnabler } from './volBreak';
import { blazeAt } from './fire';
import { T2, isHidden } from '../sk2/status';
import { T4, isConcealed } from '../sk4/status';
import { CZ_CASE_G, CZ_UNSEEN_LOSS, concealmentActive, type CaseGFn, dropConcealment, gainConcealment, type UnseenLossFn } from '../sk4/concealment';
import { hiddenUnitsParams } from '../sk2/hiddenUnits';
import { askCzWindow } from './czWindow';
import { ovrEnter, ovrIllegal, ovrTarget } from './infantryOvr';
import { concealmentTerrainAt, isPillboxLoc, minefieldAt } from './fortifications';
import { usNumber } from './prisoners';
import { isLax, isStealthy } from './stealth';

/*
 * Full ASL concealment, "?" counters and Dummies (ASLRB A12.1-A12.16 with A.9; the Concealment Loss/Gain Table, A12.121,
 * for Infantry). The Starter Kit's module (`sk4/concealment.ts`) keeps the `concealed` tag on each concealed unit and
 * its hooks for the activities that cost a "?"; this module adds what full ASL has beyond it:
 *
 * - every "?" counter is a piece (def `asl.cz`): a side's concealed stack in a Location is its "?" pieces with its
 *   concealed units, and a Dummy stack is "?" pieces with no concealed unit beneath (A12.11). The other side sees one
 *   stand-in per stack whose height counts every counter in it, "?" included (footnote 18: no lone "?");
 * - the "?" arithmetic: a concealed group that leaves part of its stack behind gets "its own newly created '?'", two
 *   concealed stacks that combine lose one "?", the last real unit losing its "?" takes one with it, and a single "?"
 *   left with nothing beneath it is removed (A12.11; footnote 18);
 * - loss by range (A12.121 Cases A-F, A12.14): the activities in the LOS of a Good Order enemy ground unit within 16
 *   hexes; a PTC or worse at any range in such a LOS; breaking, Reduction or a failed MC regardless of LOS;
 * - Dummies: moved "as if it contains a real unit" and removed by Non-Assault Movement or Open Ground in a Good Order
 *   enemy's LOS within 16 hexes (A12.11); attacked, removed by a PTC or worse in a Good Order enemy's LOS, else the
 *   Morale Level 7 checks (A12.14); never Good Order, never Personnel (A26.15, A5.1: kind `unknown`);
 * - Detection (A12.15 with A.9) in the MPh, gain at the end of the Player Turn by Cases I, J and K with the
 *   Concealment dr (A12.122), and setup with OB "?" in red terrain and the automatic non-OB "?" (A12.12).
 */

export const CZ_DEF_ID = 'asl.cz';
/** The "?" counter's def: no rule treats it as a unit (kind `unknown`, as the stand-in). */
export const CZ_DEF: UnknownDef = { id: CZ_DEF_ID, kind: 'unknown', nationality: '?' };
const EXT = 'asl.cz';
/** A Dummy stack's Morale Level when attacked out of the LOS of every enemy ground unit (A12.14). */
export const DUMMY_MORALE = 7;
/** Infantry "?" loss and gain range bands (A12.121): within 16 hexes, 17 or more. */
const NEAR = 16;

interface CzState {
  /** The next "?" piece number: "?" ids are drawn from their own counter, never from the event count. */
  next: number;
  /** OB "?" each side has placed at setup. */
  obUsed: Record<SideId, number>;
  /** The rout step ("turn:attacker:side") whose Interdict window has been opened, so it opens once (A10.533). */
  rtph?: string;
  /** Units whose owner declined the non-OB "?" at setup (A12.12: "may"). */
  declined?: PieceId[];
  /** OB "?" of each entering force (its index) placed as Dummies with it (A12.11). */
  entryUsed?: Record<string, number>;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether a piece that is not Personnel may move as a unit in the MPh (full ASL: a "?" counter, A12.11). */
    'move.movable': { ctx: { piece: PieceId }; value: boolean };
  }
}

export const isCz = (p: Piece | undefined): boolean => p?.defId === CZ_DEF_ID;
const isInfantry = (env: QueryEnv, p: Piece) => !!mmc(env, p) || !!smc(env, p);
const stateOf = (env: QueryEnv): CzState => (env.state.ext[EXT] as CzState | undefined) ?? { next: 1, obUsed: {} };
const locOfP = (env: QueryEnv, p: Piece): LocId | null => (p.loc.kind === 'hex' ? locKey(p.loc) : null);

/** The "?" pieces of `side` in a Location. */
export function czAt(env: QueryEnv, loc: LocId, side: SideId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => isCz(p) && p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc)
    .sort(byId);
}
/** The concealed real units (Infantry) of `side` in a Location. */
export function realConcealedAt(env: QueryEnv, loc: LocId, side: SideId): Piece[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isConcealed(p) && isInfantry(env, p) && !isHidden(p))
    .sort(byId);
}
/** A Dummy stack: "?" with no concealed real unit beneath (A12.11). */
export const isDummyStack = (env: QueryEnv, loc: LocId, side: SideId): boolean => czAt(env, loc, side).length > 0 && realConcealedAt(env, loc, side).length === 0;

/** The height of a concealed stack as the other side sees it: its "?" and its real counters (units, weapons held). */
export function czHeight(env: QueryEnv, loc: LocId, side: SideId): number {
  const real = realConcealedAt(env, loc, side).filter((p) => !isHidden(p));
  return czAt(env, loc, side).length + real.reduce((n, p) => n + 1 + swHeldBy(env.state, p.id).filter((w) => !isHidden(w)).length, 0);
}

// ---------------------------------------------------------------- the "?" arithmetic

function setState(ctx: Ctx, patch: Partial<CzState>) {
  ctx.emit('asl.cz.state', { state: { ...stateOf(ctx), ...patch } });
}

/** A new "?" piece on top of `side`'s stack in a Location. */
function createCz(ctx: Ctx, side: SideId, loc: ({ kind: 'hex'; hex: HexId } | { kind: 'offboard'; edge?: string; hex: HexId }) & Record<string, unknown>): PieceId {
  const st = stateOf(ctx);
  // Unguessable: keyed by the dice generator's state, which no view holds (`VIEW_RNG`), so a modified client cannot
  // probe for a "?" by naming it in an order.
  const id = `${side}.cz.${st.next}.${sha256Hex(`${JSON.stringify(ctx.state.rng)}:${side}:${st.next}`).slice(0, 8)}`;
  setState(ctx, { next: st.next + 1 });
  ctx.emit('piece.created', { piece: { id, defId: CZ_DEF_ID, side, loc, tags: {} } });
  return id;
}

function removeCz(ctx: Ctx, ids: PieceId[], reason: string) {
  for (const id of ids) if (ctx.state.pieces[id]?.loc.kind === 'hex' || offKey(ctx.state.pieces[id]!)) ctx.emit('piece.eliminated', { id, reason });
}

/**
 * The stack of `side` in a Location made whole: concealed units with no "?" get one; a single "?" with nothing beneath
 * goes ("A '?' can exist alone in a hex only when this system is in use", A12.1 footnote 18; A12.11).
 */
export function settle(ctx: Ctx, loc: LocId, side: SideId) {
  const real = realConcealedAt(ctx, loc, side);
  const cz = czAt(ctx, loc, side);
  if (real.length && cz.length === 0) createCz(ctx, side, { ...(real[0]!.loc as { kind: 'hex'; hex: HexId }), ...{} } as never);
  else if (!real.length && cz.length === 1) {
    removeCz(ctx, [cz[0]!.id], 'lone');
    ctx.emit('asl.cz.dummyRemoved', { loc, side, reason: 'lone' });
  }
}

/** The Dummy stack of `side` in a Location is removed (A12.11, A12.14, A12.15, and Searching and Mopping Up: A12.152, A12.153). */
export function removeDummyStack(ctx: Ctx, loc: LocId, side: SideId, reason: string) {
  const cz = czAt(ctx, loc, side);
  if (!cz.length) return;
  removeCz(ctx, cz.map((p) => p.id), reason);
  ctx.emit('asl.cz.dummyRemoved', { loc, side, reason, n: cz.length });
}

/**
 * Every Dummy "?" of `side` in a Location removed (A12.153 "all enemy Dummies are removed"): the whole stack when no real
 * concealed unit is beneath it, else every "?" but the one over the real units. Returns the number removed.
 */
export function removeDummies(ctx: Ctx, loc: LocId, side: SideId, reason: string): number {
  const cz = czAt(ctx, loc, side);
  if (!cz.length) return 0;
  if (!realConcealedAt(ctx, loc, side).length) {
    removeDummyStack(ctx, loc, side, reason);
    return cz.length;
  }
  const extra = cz.slice(1);
  if (!extra.length) return 0;
  removeCz(ctx, extra.map((p) => p.id), reason);
  ctx.emit('asl.cz.dummyRemoved', { loc, side, reason, n: extra.length, beneath: true });
  return extra.length;
}

// ---------------------------------------------------------------- the Concealment Table's ranges

/** Good Order enemy ground units of `side` with a LOS to a Location, and the nearest one's range (A12.121, A12.14). */
function goodOrderWatchers(env: QueryEnv, loc: LocId, side: SideId): { piece: Piece; range: number }[] {
  const enemy = otherSide(env.state, side);
  const map = statics(env).map;
  const hex = hexOfLoc(loc);
  return Object.values(env.state.pieces)
    .filter((e) => e.side === enemy && e.loc.kind === 'hex' && !isHidden(e) && !isConcealed(e) && isInfantry(env, e) && !isBroken(e) && isGoodOrder(env, e) && hasLos(env, locKey(e.loc), loc))
    .map((e) => ({ piece: e, range: map.distance(hexOf(env.state, e)!, hex) }))
    .sort((a, b) => a.range - b.range);
}

/** Whether `reason` is a cause that costs the "?" at any range in a Good Order LOS (Case A/E: a PTC or worse, A12.14). */
const ANY_RANGE = new Set(['hit', 'berserk', 'overstacked']);

/**
 * A12.121, A12.14: the activities (moving, firing, the Case C actions) cost the "?" only in the LOS of a Good Order
 * enemy ground unit within 16 hexes; a PTC or worse on the IFT at any range in such a LOS. "Any LOS that causes loss
 * must be from a Good Order enemy ground unit"; a Hindrance on it does not prevent loss.
 */
function lossSeen(env: QueryEnv, hexes: HexId[], side: SideId, reason: string): boolean {
  return hexes.some((h) => {
    const w = goodOrderWatchers(env, h, side);
    return ANY_RANGE.has(reason) ? w.length > 0 : w.some((x) => x.range <= NEAR);
  });
}

// ---------------------------------------------------------------- the Strip choice (A12.14 last case)

/**
 * The concealed and hidden Good Order units of the side opposing `side` that could force the loss of a "?" whose
 * activity was at `hexes`: each concealed stack (its Location) with a real Good Order unit, and each hidden unit, with a
 * LOS to one of them within the range the cause needs (A12.14: "If the only Good Order enemy unit in LOS is itself
 * concealed, it must completely forfeit its '?' momentarily ... if it opts to force the loss"; Q&A [K33] to A12.31 &
 * A12.32: a HIP unit may be placed beneath a "?" to do so).
 */
export function stripWatchers(env: QueryEnv, hexes: LocId[], side: SideId, reason: string): { stacks: LocId[]; units: PieceId[] } {
  const enemy = otherSide(env.state, side);
  if (!enemy) return { stacks: [], units: [] };
  const map = statics(env).map;
  const range = ANY_RANGE.has(reason) ? Infinity : NEAR;
  const sees = (from: LocId) => hexes.some((h) => map.distance(hexOfLoc(from), hexOfLoc(h)) <= range && hasLos(env, from, h));
  const stacks = czLocs(env, enemy).filter((loc) => realConcealedAt(env, loc, enemy).some((u) => !isBroken(u) && isGoodOrder(env, u)) && sees(loc));
  const units = Object.values(env.state.pieces)
    .filter((p) => p.side === enemy && p.loc.kind === 'hex' && isHidden(p) && isInfantry(env, p) && !isBroken(p) && isGoodOrder(env, p) && sees(locKey(p.loc as never)))
    .map((p) => p.id)
    .sort();
  return { stacks, units };
}

/**
 * The Locations where the card lets `side` hold a hidden unit, as the other side can know them: the setup hexes of the
 * forces it may hide (on the map; a hidden unit that moves is placed beneath a "?", A12.32, so none leaves them hidden),
 * with the card's terrain limits, each at every Location of its hex. Public: the card and the map decide it.
 */
const hiddenSpots = new WeakMap<object, LocId[] | 'anywhere'>();
function hiddenPossibleLocs(env: QueryEnv, side: SideId): LocId[] | 'anywhere' {
  const p = hiddenUnitsParams(env);
  if (!p || p.side !== side) return [];
  const key = statics(env).scenario as object;
  const hit = hiddenSpots.get(key);
  if (hit) return hit;
  const map = statics(env).map;
  const hexes = new Set<HexId>();
  for (const f of statics(env).scenario.forces) {
    if (f.side !== side || (p.forces && !p.forces.includes(f.id ?? ''))) continue;
    if (f.setup.kind === 'area' || f.setup.kind === 'hexes') for (const h of f.setup.hexes) hexes.add(h);
    else {
      // A force set up some other way (entering, scattered) could hide where the card does not say: anywhere.
      hiddenSpots.set(key, 'anywhere');
      return 'anywhere';
    }
  }
  const out = [...hexes]
    .filter((h) => !!map.hex(h))
    .filter((h) => !p.notOpenGround || !env.query('hex.openGround', { hex: h }, false))
    .filter((h) => !p.inConcealmentTerrain || env.query('hex.concealmentTerrain', { hex: h }, false))
    .sort()
    .flatMap((h) => locationsOf(env, h));
  hiddenSpots.set(key, out);
  return out;
}

/**
 * The Locations where `side` could hold a hidden Gun with its crew (SK4 6.4, ASLRB A12.34: an Emplaced Gun may set up
 * hidden): the setup hexes of its forces that hold a Gun, as the other side can know them from the card. Public.
 */
const gunSpots = new WeakMap<object, Map<SideId, LocId[] | 'anywhere'>>();
function hiddenGunLocs(env: QueryEnv, side: SideId): LocId[] | 'anywhere' {
  const key = statics(env).scenario as object;
  const hit = gunSpots.get(key)?.get(side);
  if (hit) return hit;
  const counters = statics(env).counters;
  const hexes = new Set<HexId>();
  let anywhere = false;
  for (const f of statics(env).scenario.forces) {
    if (f.side !== side || !f.units.some((u) => [u.def, ...(u.withSw ?? [])].some((d) => counters[d]?.kind === 'gun'))) continue;
    if (f.setup.kind === 'area' || f.setup.kind === 'hexes') for (const h of f.setup.hexes) hexes.add(h);
    else if (f.setup.kind !== 'enter') anywhere = true;
  }
  const out: LocId[] | 'anywhere' = anywhere ? 'anywhere' : [...hexes].filter((h) => !!statics(env).map.hex(h)).sort().flatMap((h) => locationsOf(env, h));
  const m = gunSpots.get(key) ?? new Map<SideId, LocId[] | 'anywhere'>();
  m.set(side, out);
  gunSpots.set(key, m);
  return out;
}

/**
 * Whether the Defensive First Fire offer opens for `side`'s hidden units, on a public condition (A12.1 footnote 18; A12.3):
 * a Location where the card lets that side hold a hidden unit or Gun with a LOS to the moving stack, at any range, whether a
 * hidden unit is there or not. Their real ability to fire is never read (`move.firstFireCountsHidden` is off in full ASL).
 */
export function hiddenOfferPublic(env: QueryEnv, side: SideId, hex: LocId): boolean {
  const spots = [hiddenPossibleLocs(env, side), hiddenGunLocs(env, side)];
  if (spots.includes('anywhere')) return true;
  const target = hexOfLoc(hex);
  for (const list of spots as LocId[][]) for (const loc of list) if (hexOfLoc(loc) !== target && hasLos(env, loc, hex)) return true;
  return false;
}

/**
 * Whether a Strip window opens: a public condition, never whether the watcher is real (design of the fixed window). A "?"
 * stack of the other side with a LOS to the activity within the cause's range, or a Location where the card could let it
 * hold a hidden unit with such a LOS (`hiddenPossibleLocs`); both from what each side sees and the card.
 */
function stripPublic(env: QueryEnv, hexes: LocId[], side: SideId, reason: string): boolean {
  const enemy = otherSide(env.state, side);
  if (!enemy) return false;
  const map = statics(env).map;
  const range = ANY_RANGE.has(reason) ? Infinity : NEAR;
  const sees = (loc: LocId) => hexes.some((h) => map.distance(hexOfLoc(loc), hexOfLoc(h)) <= range && hasLos(env, loc, h));
  const spots = hiddenPossibleLocs(env, enemy);
  return czLocs(env, enemy).some(sees) || spots === 'anywhere' || spots.some(sees);
}

/** The watcher forfeits its "?" momentarily (shown, and the "?" regained at once), or a hidden one goes beneath a "?" first. */
function showWatcher(ctx: Ctx, w: { stacks: LocId[]; units: PieceId[] }, side: SideId): boolean {
  const enemy = otherSide(ctx.state, side)!;
  if (w.stacks.length) {
    const loc = w.stacks[0]!;
    const unit = realConcealedAt(ctx, loc, enemy).find((u) => !isBroken(u) && isGoodOrder(ctx, u))!;
    ctx.emit('asl.cz.shown', { loc, side: enemy, def: unit.defId, reason: 'strip' });
    return true;
  }
  const h = w.units.map((id) => ctx.state.pieces[id]).find((p): p is Piece => !!p && isHidden(p));
  if (!h || h.loc.kind !== 'hex') return false;
  revealBeneathCz(ctx, h);
  ctx.emit('asl.cz.shown', { loc: locKey(h.loc), side: enemy, def: h.defId, reason: 'strip' });
  return true;
}

/**
 * A "?"-loss activity no unconcealed Good Order enemy saw (A12.14): the Strip window, owned by the other side, when its
 * public condition holds. In the MPh the mover's own activity is answered through the Defensive First Fire prompt
 * (`cz.strip`), which that side holds then anyway.
 */
function unseenLoss(ctx: Ctx, units: PieceId[], reason: string, hexes: LocId[]) {
  const side = ctx.state.pieces[units[0]!]?.side;
  if (!side || !hexes.length) return;
  if (ctx.state.phase === 'MPh' && side === ctx.state.attacker && moveState(ctx)) return;
  // A hit is answered once per attack, for the whole "?" stack (`hitStrip`), so a Dummy stack is asked as a real one is.
  if (reason === 'hit') return;
  if (!stripPublic(ctx, hexes, side, reason)) return;
  const w = stripWatchers(ctx, hexes, side, reason);
  const enemy = otherSide(ctx.state, side)!;
  const choice = askCzWindow(ctx, enemy, { window: 'strip', loc: hexes[0], stacks: w.stacks, units: w.units, fallback: { yes: w.stacks.length > 0 } });
  if (!choice.yes) return;
  if (showWatcher(ctx, w, side)) dropConcealment(ctx, units, reason);
}

/** The mover's activity this expenditure, for the Strip choice in the DEFENDER's First Fire prompt. */
function moverStrip(env: QueryEnv): { units: PieceId[]; reason: string; at: LocId } | null {
  const ms = moveState(env);
  if (!ms?.hex || env.state.phase !== 'MPh') return null;
  const units = ms.units.filter((u) => isConcealed(pieceOf(env, u)) && isInfantry(env, pieceOf(env, u)));
  if (!units.length) return null;
  const open = env.query('hex.openGround', { hex: hexOfLoc(ms.hex) }, false);
  if (ms.assault && !open) return null;
  return { units, reason: ms.assault ? 'open' : 'moved', at: ms.hex };
}

// ---------------------------------------------------------------- Dummies under fire (A12.14)

/**
 * An IFT attack on a Location holding an enemy Dummy stack: "Any K/KIA result eliminates the stack"; a PTC or worse in
 * the LOS of a Good Order enemy ground unit removes it (Cases A, E); out of such LOS it takes Morale Level 7 checks,
 * "the owner declares how many DRs (at least one)", and "any failed MC or Pin result eliminates the stack".
 */
function dummyIft(ctx: QueryEnv, attack: FireAttackCtx, column: number, baseFinal: number) {
  const half = attack.residual ? column : areaFireColumn(ctx, { ...attack, targets: [] }, column);
  if (half === null) return null;
  const tem = Math.max(0, ctx.query('hex.tem', { hex: hexOfLoc(attack.target) }, 0));
  return { res: statics(ctx).tables.ift(half, baseFinal + tem), tem };
}

const CHECK_RESULTS = new Set(['MC', 'NMC', 'PTC']);

/**
 * The Checks window (A12.14 "the owner declares how many DRs (at least one) he will make"): opened when an IFT attack on
 * a "?" stack, real or Dummy alike, whose Location no Good Order ground unit of the attacking side sees, calls for checks.
 * Asked before any check is rolled, so a real stack and a Dummy stack show the same window. Returns the DRs declared.
 */
function checksWindow(ctx: Ctx, attack: FireAttackCtx, column: number, baseFinal: number): number | undefined {
  const side = otherSide(ctx.state, attack.side);
  if (!side || !czAt(ctx, attack.target, side).length || goodOrderWatchers(ctx, attack.target, side).length) return undefined;
  const r = dummyIft(ctx, attack, column, baseFinal);
  if (!r || !CHECK_RESULTS.has(r.res.kind)) return undefined;
  const max = Math.max(1, czHeight(ctx, attack.target, side) - 1);
  const choice = askCzWindow(ctx, side, { window: 'checks', loc: attack.target, stacks: [attack.target], max, fallback: { n: Math.min(max, rollsAsOf(ctx, czAt(ctx, attack.target, side))) } });
  return choice.n;
}

/**
 * A PTC or worse on a "?" stack that no unconcealed Good Order enemy sees (A12.14, Cases A and E): the attacker's
 * concealed or hidden watcher may force the loss. One Strip window per attack, for the stack whole, before any check,
 * real or Dummy alike (judged on the stack's public column and the Location's TEM).
 */
function hitStrip(ctx: Ctx, attack: FireAttackCtx, column: number, baseFinal: number) {
  const side = otherSide(ctx.state, attack.side);
  if (!side || !czAt(ctx, attack.target, side).length || goodOrderWatchers(ctx, attack.target, side).length) return;
  const r = attack.ordnance ? { res: statics(ctx).tables.ift(column, baseFinal + Math.max(0, ctx.query('hex.tem', { hex: hexOfLoc(attack.target) }, 0))) } : dummyIft(ctx, attack, column, baseFinal);
  if (!r || r.res.kind === 'none' || !stripPublic(ctx, [attack.target], side, 'hit')) return;
  const w = stripWatchers(ctx, [attack.target], side, 'hit');
  const choice = askCzWindow(ctx, attack.side, { window: 'strip', loc: attack.target, stacks: w.stacks, units: w.units, fallback: { yes: w.stacks.length > 0 } });
  if (!choice.yes || !showWatcher(ctx, w, side)) return;
  const real = realConcealedAt(ctx, attack.target, side).map((p) => p.id);
  if (real.length) dropConcealment(ctx, real, 'hit');
  else removeDummyStack(ctx, attack.target, side, 'attacked');
}

function attackDummies(ctx: Ctx, attack: FireAttackCtx, column: number, baseFinal: number, declared?: number) {
  const side = otherSide(ctx.state, attack.side);
  if (!side || !isDummyStack(ctx, attack.target, side)) return;
  const r = dummyIft(ctx, attack, column, baseFinal);
  if (!r) return;
  const { res, tem } = r;
  ctx.emit('asl.cz.attacked', { loc: attack.target, side, result: res, finalDr: baseFinal + tem });
  if (res.kind === 'none') return;
  if (res.kind === 'K' || res.kind === 'KIA') return removeDummyStack(ctx, attack.target, side, 'attacked');
  if (goodOrderWatchers(ctx, attack.target, side).length) return removeDummyStack(ctx, attack.target, side, 'attacked');
  const cz = czAt(ctx, attack.target, side);
  const n = Math.max(1, declared ?? rollsAsOf(ctx, cz));
  const mod = res.kind === 'PTC' ? 0 : (res.n ?? 0);
  // Labelled as a real unit's check is (`<reason>: MC for <unit>`): the other side reads "MC for ?" either way.
  const reason = res.kind === 'PTC' ? 'IFT PTC' : `IFT ${res.n ? `${res.n}MC` : 'NMC'}`;
  const kind = res.kind === 'PTC' ? 'PTC' : 'MC';
  for (let i = 0; i < n; i++) {
    const dr = ctx.roll(`${reason}: ${kind} for ${cz[i % cz.length]!.id}`, 2).total + mod;
    if (dr > DUMMY_MORALE) return removeDummyStack(ctx, attack.target, side, 'checks');
  }
}

/** The engine's own "Rolls as N units" for a Dummy stack: its height less one (at least one). */
export function rollsAsOf(_env: QueryEnv, cz: Piece[]): number {
  return Math.max(1, cz.length - 1);
}

// ---------------------------------------------------------------- gain (A12.12, A12.121 Cases I, J, K; A12.122)

/** Unbroken enemy ground units (Dummies included, A12.1; hidden and prisoners not) of `side` and their LOS and range to a Location. */
function deniers(env: QueryEnv, loc: LocId, side: SideId): { range: number; los: boolean }[] {
  const enemy = otherSide(env.state, side);
  const map = statics(env).map;
  const hex = hexOfLoc(loc);
  const out: { range: number; los: boolean }[] = [];
  const seen = new Set<string>();
  for (const e of Object.values(env.state.pieces)) {
    if (e.side !== enemy || e.loc.kind !== 'hex' || isHidden(e) || e.tags['prisoner'] !== undefined) continue;
    const ground = isInfantry(env, e) ? !isBroken(e) : isCz(e) ? true : isVehicleDef(defOf(env, e)) && e.tags['wreck'] !== true;
    if (!ground) continue;
    const from = locKey(e.loc);
    if (seen.has(from)) continue;
    seen.add(from);
    out.push({ range: map.distance(hexOfLoc(from), hex), los: hasLos(env, from, loc) });
  }
  return out;
}

/** The A12.122 Concealment dr modifiers for a unit. */
function gainDrm(env: QueryEnv, p: Piece, loc: LocId): number {
  const manned = swHeldBy(env.state, p.id).some((w) => gun(env, w));
  let drm = manned ? 4 : usNumber(env, p);
  const leaders = realAt(env, loc, p.side).filter((q) => q.id !== p.id && smc(env, q) && (smc(env, q)?.leadership ?? 99) !== undefined && isGoodOrder(env, q));
  if (!smc(env, p) && leaders.length) drm += Math.min(...leaders.map((l) => smc(env, l)!.leadership ?? 0));
  if (isLax(env, p)) drm += 1;
  drm -= Math.max(0, env.query('hex.tem', { hex: hexOfLoc(loc) }, 0));
  if (isStealthy(env, p)) drm -= 1;
  return drm;
}

const realAt = (env: QueryEnv, loc: LocId, side: SideId) => Object.values(env.state.pieces).filter((q) => q.side === side && q.loc.kind === 'hex' && locKey(q.loc) === loc && isInfantry(env, q));

/** The Table's gain Case for a unit (A12.121): [NA], a Case needing the Concealment dr (I, K), or none needed (J). */
export function gainCase(env: QueryEnv, p: Piece): 'na' | 'dr' | 'free' {
  const loc = locOfP(env, p)!;
  if (realAt(env, loc, otherSide(env.state, p.side)!).some((e) => !isBroken(e))) return 'na';
  const d = deniers(env, loc, p.side);
  const inLos = d.filter((x) => x.los);
  // B30.7: "A pillbox Location is Concealment Terrain".
  const terrain = concealmentTerrainAt(env, hexOfLoc(loc)) || isPillboxLoc(loc);
  if (inLos.some((x) => x.range <= NEAR)) return 'na';
  if (inLos.length) return terrain ? 'dr' : 'na'; // Case I, else [NA]
  if (!terrain) return d.some((x) => x.range <= NEAR) ? 'dr' : 'free'; // Case K (dr only with an enemy within 16 hexes)
  return 'free'; // Case J
}

/** The units of `side` that may gain "?" at the end of its Player Turn, before any Concealment dr (A12.12). */
const gainCandidates = (env: QueryEnv, side: SideId) =>
  Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && isInfantry(env, p) && !isConcealed(p) && !isHidden(p) && isGoodOrder(env, p) && !isBroken(p) && p.tags['berserk'] !== true)
    .sort(byId);

/**
 * The Deny window (A12.32): before the ATTACKER's "?" gain, the other side's hidden units may give up HIP (placed
 * beneath a "?") to be unbroken enemy ground units that deny it. Opened whenever that side may hold hidden units by the
 * card and some unit could gain: both public, so the window tells nothing of where, or whether, a hidden unit is.
 */
function denyWindow(ctx: Ctx, side: SideId) {
  const enemy = otherSide(ctx.state, side);
  if (!enemy || hiddenUnitsParams(ctx)?.side !== enemy) return;
  const could = gainCandidates(ctx, side).filter((p) => gainCase(ctx, p) !== 'na');
  if (!could.length) return;
  const locs = [...new Set(could.map((p) => locOfP(ctx, p)!))];
  const units = Object.values(ctx.state.pieces)
    .filter((p) => p.side === enemy && p.loc.kind === 'hex' && isHidden(p) && isInfantry(ctx, p) && !isBroken(p) && locs.some((l) => hasLos(ctx, locKey(p.loc as never), l)))
    .map((p) => p.id)
    .sort();
  const choice = askCzWindow(ctx, enemy, { window: 'deny', units, fallback: { units: [] } });
  for (const id of choice.units ?? []) {
    const p = ctx.state.pieces[id];
    if (p && isHidden(p)) revealBeneathCz(ctx, p);
  }
}

/** A hidden unit (and the weapons it holds) placed beneath a "?" (A12.32, A12.15). */
export function revealBeneathCz(ctx: Ctx, p: Piece) {
  gainConcealment(ctx, [p.id], 'hip');
  setTags(ctx, p.id, { [T2.hip]: null });
  for (const w of swHeldBy(ctx.state, p.id)) if (isHidden(w)) setTags(ctx, w.id, { [T2.hip]: null });
  if (p.loc.kind === 'hex') settle(ctx, locKey(p.loc), p.side);
}

/** A12.12: at the end of its own Player Turn, each Good Order unconcealed Infantry unit may gain "?" per the Table. */
function gainAtTurnEnd(ctx: Ctx, side: SideId) {
  denyWindow(ctx, side);
  const gaining: PieceId[] = [];
  for (const p of gainCandidates(ctx, side)) {
    const loc = locOfP(ctx, p)!;
    const c = gainCase(ctx, p);
    if (c === 'na') continue;
    if (c === 'dr') {
      const dr = ctx.roll('Concealment dr', 1).total + gainDrm(ctx, p, loc);
      if (dr > 5) continue;
    }
    gaining.push(p.id);
  }
  if (gaining.length) gainConcealment(ctx, gaining, 'endOfTurn');
}

// ---------------------------------------------------------------- setup (A12.12)

/** The OB "?" a side's forces hand out. */
export const obCz = (env: QueryEnv, side: SideId): { total: number; used: number } => ({
  // An entering force's OB "?" come with it (A12.11: Dummies "among OB-designated '?' reinforcements during their initial
  // turn of entry"), not at the initial setup.
  total: statics(env).scenario.forces.filter((f) => f.side === side && f.setup.kind !== 'enter').reduce((n, f) => n + (f.concealment ?? 0), 0),
  used: stateOf(env).obUsed[side] ?? 0,
});

/** The OB "?" the forces of `todo` (units being set up to enter) bring with them, and how many are placed. */
export function entryCz(env: QueryEnv, todo: PieceId[]): { total: number; used: number; forces: number[] } {
  const forces = [...new Set(todo.map((id) => env.state.pieces[id]?.tags['force']).filter((f): f is number => typeof f === 'number'))].sort((a, b) => a - b);
  const sc = statics(env).scenario;
  const used = stateOf(env).entryUsed ?? {};
  return { forces, total: forces.reduce((n, f) => n + (sc.forces[f]?.concealment ?? 0), 0), used: forces.reduce((n, f) => n + (used[String(f)] ?? 0), 0) };
}

/** Whether `todo` are units being set up to enter (offboard, not the initial setup's tray). */
const settingUpToEnter = (env: QueryEnv, todo: PieceId[]): boolean =>
  todo.length > 0 && todo.every((id) => { const l = env.state.pieces[id]?.loc; return l?.kind === 'offboard' && l.edge !== 'setup'; });
/** The offboard key of a piece waiting to enter at an offboard hex ("off:<hex>"), else null. */
const offKey = (p: Piece): string | null => (p.loc.kind === 'offboard' && p.loc.hex && p.loc.edge !== 'setup' && p.loc.edge !== 'exited' ? `off:${p.loc.hex}` : null);
/** The "?" of `side` waiting offboard at an offboard hex. */
const czOffboard = (env: QueryEnv, hex: HexId, side: SideId): Piece[] => Object.values(env.state.pieces).filter((p) => isCz(p) && p.side === side && offKey(p) === `off:${hex}`).sort(byId);

/**
 * Setup's OB "?": `concealed` units (each Location's get one "?") and `dummies` (more "?" per Location); `noCz`, units
 * that decline the non-OB "?" placed after both sides have set up (A12.12: each eligible unit "may" take one).
 */
export type CzSetupAction = SetupAction & { dummies?: Record<LocId, number>; noCz?: PieceId[] };

function setupIllegal(env: QueryEnv, side: SideId, todo: PieceId[], a: CzSetupAction): string | null {
  for (const id of a.noCz ?? []) if (!todo.includes(id)) return `${id} is not being set up`;
  // Setting up to enter: Dummies only, from the entering forces' OB "?", at an offboard hex where they may wait (A12.11).
  if (settingUpToEnter(env, todo)) {
    // Units named `concealed` take the "?" every entering Good Order unit gets anyway (A12.12).
    for (const id of a.concealed ?? []) if (!todo.includes(id)) return `${id} is not being set up`;
    const counts = Object.entries(a.dummies ?? {});
    if (!counts.length) return null;
    const ok = new Set(todo.flatMap((id) => placementHexes(env, pieceOf(env, id))));
    for (const [hex, n] of counts) {
      if (!Number.isInteger(n) || n < 1) return 'Place whole "?" counters';
      if (!ok.has(hex)) return `${hex} is not where the entering units may wait`;
      const real = Object.entries(a.placements).some(([id, at]) => at === hex && isInfantry(env, pieceOf(env, id)));
      if (!real && n < 2) return 'A single "?" may not stand alone (A12.1 footnote 18): a Dummy stack needs two or more';
    }
    const e = entryCz(env, todo);
    const total = counts.reduce((x, [, n]) => x + n, 0);
    if (total > e.total - e.used) return `The entering forces bring ${e.total - e.used} OB "?"; ${total} placed (A12.11)`;
    return null;
  }
  const counts = new Map<LocId, number>();
  for (const id of a.concealed ?? []) {
    if (!todo.includes(id)) return `${id} is not being set up`;
    const p = env.state.pieces[id];
    const at = a.placements[id];
    if (!p || !at) return `${id} must be placed to set up concealed`;
    if (!isInfantry(env, p)) return 'Only Infantry may set up beneath a "?" (A12.12)';
    if ((a as { hidden?: PieceId[] }).hidden?.includes(id)) return 'A unit set up HIP is not on the board, so no "?" goes over it (A12.3; no HIP Dummies)';
    if (!statics(env).map.hex(hexOfLoc(at))) return 'Units entering from offboard take their "?" as they enter (A12.12)';
    counts.set(at, 1);
  }
  for (const [loc, n] of Object.entries(a.dummies ?? {})) {
    if (!Number.isInteger(n) || n < 1) return 'Place whole "?" counters';
    counts.set(loc, (counts.get(loc) ?? 0) + n);
  }
  for (const [loc, n] of counts) {
    if (!statics(env).map.hex(hexOfLoc(loc))) return `${loc} is not on the map`;
    if (!concealmentTerrainAt(env, hexOfLoc(loc))) return `${hexOfLoc(loc)} is not terrain listed in red on the Terrain Chart: no OB "?" may be placed there (A12.12)`;
    const real = (a.concealed ?? []).some((id) => a.placements[id] === loc);
    if (!real && n < 2) return 'A single "?" may not stand alone (A12.1 footnote 18): a Dummy stack needs two or more';
  }
  const total = [...counts.values()].reduce((x, y) => x + y, 0);
  const left = obCz(env, side).total - obCz(env, side).used;
  if (total > left) return `The OB gives ${left} "?" counter${left === 1 ? '' : 's'}; ${total} placed (A12.12)`;
  return null;
}

/** A12.12: after both sides have set up, a non-OB "?" on each unconcealed stack out of the LOS of every unbroken enemy ground unit within 16 hexes (or 17 or more hexes from all). */
function nonObAtStart(ctx: Ctx) {
  for (const side of ctx.state.sides) {
    const byLoc = new Map<LocId, PieceId[]>();
    for (const p of Object.values(ctx.state.pieces).sort(byId)) {
      if (p.side !== side || p.loc.kind !== 'hex' || !isInfantry(ctx, p) || isConcealed(p) || isHidden(p)) continue;
      const loc = locKey(p.loc);
      // Not on a previously placed "?" (A12.12; Q&A: a unit above OB "?" in its stack takes no non-OB "?").
      if (czAt(ctx, loc, side).length || stateOf(ctx).declined?.includes(p.id)) continue;
      byLoc.set(loc, [...(byLoc.get(loc) ?? []), p.id]);
    }
    for (const [loc, units] of byLoc) {
      if (deniers(ctx, loc, side).some((d) => d.los && d.range <= NEAR)) continue;
      gainConcealment(ctx, units, 'setup-unseen');
    }
  }
}

// ---------------------------------------------------------------- Detection (A12.15, A.9)

/** The counters beneath the top "?" of a concealed stack: Dummy "?", real units and the weapons they hold (A.9). */
function beneathTop(env: QueryEnv, loc: LocId, side: SideId): { id: PieceId; kind: 'dummy' | 'unit' | 'sw'; unit?: PieceId }[] {
  const cz = czAt(env, loc, side);
  const out: { id: PieceId; kind: 'dummy' | 'unit' | 'sw'; unit?: PieceId }[] = cz.slice(1).map((p) => ({ id: p.id, kind: 'dummy' as const }));
  for (const u of realConcealedAt(env, loc, side)) {
    out.push({ id: u.id, kind: 'unit' });
    for (const w of swHeldBy(env.state, u.id)) out.push({ id: w.id, kind: 'sw', unit: u.id });
  }
  return out;
}

/**
 * A12.15: Random Selection among every counter beneath the top "?" (A.9): a dr each; the highest is revealed (a SW
 * its possessor), all tied for it alike; a Dummy picked is removed and the next lower dr used, until a non-Dummy unit
 * is revealed. Returns the units revealed.
 */
function detect(ctx: Ctx, loc: LocId, side: SideId): PieceId[] {
  const counters = beneathTop(ctx, loc, side);
  const drs = counters.map((c, k) => ({ c, dr: ctx.roll(`Detection dr ${k + 1}`, 1).total }));
  const values = [...new Set(drs.map((d) => d.dr))].sort((a, b) => b - a);
  const revealed: PieceId[] = [];
  for (const v of values) {
    const tied = drs.filter((d) => d.dr === v).map((d) => d.c);
    const dummies = tied.filter((c) => c.kind === 'dummy');
    if (dummies.length) removeCz(ctx, dummies.map((c) => c.id), 'detected');
    for (const c of tied) {
      const unit = c.kind === 'unit' ? c.id : c.kind === 'sw' ? c.unit! : null;
      if (unit && !revealed.includes(unit)) revealed.push(unit);
    }
    if (revealed.length) break;
  }
  if (revealed.length) dropConcealment(ctx, revealed, 'detected');
  return revealed;
}

/**
 * Hidden units in a Location are placed beneath a "?" (A12.15 on entry; A12.31 with A12.152 and A12.153 when a Search or a
 * Mopping Up finds them), with the weapons they hold.
 */
export function hiddenBeneathCz(ctx: Ctx, loc: LocId, side: SideId) {
  const hidden = Object.values(ctx.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isHidden(p) && isInfantry(ctx, p)).sort(byId);
  if (!hidden.length) return;
  gainConcealment(ctx, hidden.map((p) => p.id), 'hip');
  for (const p of hidden) {
    setTags(ctx, p.id, { [T2.hip]: null });
    for (const w of swHeldBy(ctx.state, p.id)) if (isHidden(w)) setTags(ctx, w.id, { [T2.hip]: null });
  }
  settle(ctx, loc, side);
}

function bounce(ctx: Ctx, ms: MoveState, to: LocId, cost: number) {
  ctx.emit('sk4.concealment.bounce', { units: ms.units, hex: hexOfLoc(to), side: ctx.state.attacker });
  // Entering from offboard: bumped back offboard, its MPh over, no Defensive First Fire at all (it may enter in the APh;
  // Q&A [K33-ML] to A12.15).
  if (!ms.hex || !statics(ctx).map.hex(hexOfLoc(ms.hex))) {
    moveInternals.finishStack(ctx);
    moveInternals.reAskMover(ctx);
    return;
  }
  moveInternals.spendInPlace(ctx, moveState(ctx) ?? ms, cost, { halted: true, residualDrmHere: null });
  moveInternals.afterMfExpenditure(ctx);
  const after = moveState(ctx);
  if (after && ctx.state.decisions[ctx.state.decisions.length - 1]?.kind !== 'firstFire') {
    moveInternals.finishStack(ctx);
    moveInternals.reAskMover(ctx);
  }
}

// ---------------------------------------------------------------- the module

/** The moving stack without the "?" it lost on the way. */
const alive = (env: QueryEnv, ms: MoveState): MoveState => ({ ...ms, units: ms.units.filter((u) => env.state.pieces[u]) });
const czMoving = (env: QueryEnv, ms: MoveState) => ms.units.filter((u) => isCz(env.state.pieces[u]));

export const aslConcealmentModule: RuleModule = {
  id: 'asl.concealment',
  ref: 'ASLRB A12.1-A12.16, A.9',
  summary: 'Full ASL concealment: "?" counters and Dummies, the Concealment Table by range, Detection, gain by Cases I/J/K, setup.',
  requires: ['sk4.concealment', 'sk1.movement', 'sk1.fire', 'sk1.scenario'],
  install(r) {
    r.event<{ state: CzState }>({ type: 'asl.cz.state', apply: (d, p) => void (d.ext[EXT] = p.state) });
    r.event<{ loc: LocId; side: SideId; reason: string; n?: number; beneath?: true }>({ type: 'asl.cz.dummyRemoved', apply() {} });
    r.event<{ loc: LocId; side: SideId; def: string; reason?: string }>({ type: 'asl.cz.shown', apply() {} });
    r.event<{ loc: LocId; side: SideId; result: unknown; finalDr: number }>({ type: 'asl.cz.attacked', apply() {} });
    // Only the owner learns that the stack attacked was a Dummy stack.
    r.redact({ id: 'asl.cz.attacked.redact', events: ['asl.cz.attacked'], redactEvent: (ev, viewer) => (viewer === (ev.payload as { side: SideId }).side ? ev : null) });
    // Which "?" are Dummies, and how many there are, is the owner's: the counter and standing orders stay his.
    r.redact({
      id: 'asl.cz.redact',
      ext: EXT,
      redactExt: (slice, viewer, env) => {
        void viewer;
        void env;
        return { obUsed: (slice as CzState).obUsed };
      },
    });

    r.contribute({ id: 'asl.cz.active', query: 'concealment.active', ref: 'ASLRB A12.1', apply: () => true });
    r.contribute({ id: 'asl.cz.fullAsl', query: 'concealment.fullAsl', apply: () => true });
    r.contribute({ id: 'asl.cz.lossSeen', query: 'concealment.lossSeen', ref: 'ASLRB A12.121, A12.14', apply: (_v, c, env) => lossSeen(env, c.hexes, c.side, c.reason) });
    // Concealment Terrain is the Terrain Chart's red terrain (A12.12).
    r.contribute({ id: 'asl.cz.terrain', query: 'hex.concealmentTerrain', layer: 1, apply: (_v, { hex }, env) => concealmentTerrainAt(env, hex) });

    // ---------------------------------------------------------------- the Strip choice (A12.14)
    r.procedure<UnseenLossFn>(CZ_UNSEEN_LOSS, () => (ctx, units, reason, hexes) => unseenLoss(ctx, units, reason, hexes));
    r.action<Action & { type: 'cz.strip' }>({
      type: 'cz.strip',
      decisionKinds: [FIRST_FIRE],
      legal(env) {
        const m = concealmentActive(env) ? moverStrip(env) : null;
        if (!m) return [];
        const w = stripWatchers(env, [m.at], env.state.attacker, m.reason);
        return w.stacks.length || w.units.length ? [{ type: 'cz.strip' }] : [];
      },
      validate(env) {
        const m = concealmentActive(env) ? moverStrip(env) : null;
        if (!m) return 'No concealed unit of the moving stack has made a "?"-loss activity here (A12.14)';
        const w = stripWatchers(env, [m.at], env.state.attacker, m.reason);
        return w.stacks.length || w.units.length ? null : 'None of your concealed or hidden Good Order units sees it within 16 hexes (A12.14)';
      },
      resolve(ctx) {
        const m = moverStrip(ctx)!;
        const w = stripWatchers(ctx, [m.at], ctx.state.attacker, m.reason);
        if (showWatcher(ctx, w, ctx.state.attacker)) dropConcealment(ctx, m.units, m.reason);
      },
    });

    // ---------------------------------------------------------------- what the enemy sees
    r.contribute({
      id: 'asl.cz.visible',
      query: 'piece.visibleTo',
      layer: 1,
      apply: (v, { piece, viewer }, env) => (v && isCz(env.state.pieces[piece]) && viewer !== env.state.pieces[piece]!.side ? false : v),
    });
    // A prisoner shares its Guard's "?" (Q&A to A12.121 & A20.5): a Guard the viewer cannot see is named by its "?".
    r.contribute({
      id: 'asl.cz.prisonerGuard',
      query: 'piece.redact',
      apply(v, { viewer }, env) {
        if (v.loc.kind !== 'guarded') return v;
        const guard = env.state.pieces[v.loc.by];
        if (!guard || guard.side === viewer || isVisibleTo(env, guard, viewer)) return v;
        const standIn = env.query('piece.standIn', { piece: guard.id, viewer }, null);
        return standIn ? { ...v, loc: { ...v.loc, by: standIn.id } } : v;
      },
    });
    r.contribute({ id: 'asl.cz.known', query: 'piece.knownTo', apply: (v, { piece, viewer }, env) => (isCz(env.state.pieces[piece]) && viewer !== env.state.pieces[piece]!.side ? false : v) });
    r.contribute({ id: 'asl.cz.fireTarget', query: 'piece.fireTarget', apply: (v, { piece, viewer }, env) => (isCz(env.state.pieces[piece]) && viewer !== env.state.pieces[piece]!.side ? true : v) });
    // One stand-in per concealed stack: its height counts each "?" and each real counter beneath (A12.11; footnote 18).
    r.contribute({
      id: 'asl.cz.standIn',
      query: 'piece.standIn',
      layer: 900,
      apply(v, { piece, viewer }, env) {
        const p = env.state.pieces[piece];
        if (!p || viewer === p.side || isHidden(p)) return v;
        if (!isCz(p) && !(isConcealed(p) && isInfantry(env, p))) return v;
        // Waiting offboard to enter: one stand-in for the "?" and concealed units at that offboard hex (A12.11, A12.12).
        const off = offKey(p);
        if (off && p.loc.kind === 'offboard') {
          const hex = p.loc.hex!;
          const real = Object.values(env.state.pieces).filter((q) => q.side === p.side && offKey(q) === off && !isCz(q) && isConcealed(q) && isInfantry(env, q) && !isHidden(q));
          const counters = czOffboard(env, hex, p.side).length + real.reduce((n, q) => n + 1 + swHeldBy(env.state, q.id).filter((w) => !isHidden(w)).length, 0);
          return { id: `?:${p.side}:${hex}`, defId: UNKNOWN_DEF_ID, side: p.side, loc: p.loc, tags: { [T4.concealed]: true, counters } };
        }
        if (p.loc.kind !== 'hex') return v;
        const loc = locKey(p.loc);
        const top = czAt(env, loc, p.side)[0];
        return { id: `?:${p.side}:${loc}`, defId: UNKNOWN_DEF_ID, side: p.side, loc: top?.loc ?? p.loc, tags: { [T4.concealed]: true, counters: czHeight(env, loc, p.side) } };
      },
    });

    // A Defensive First Fire chance is offered on a public condition: a "?" stack of the DEFENDER with a LOS to the
    // moving stack, real or Dummy alike, so the offer never tells the mover which "?" holds a unit that could fire
    // (A12.1 footnote 18; A12.11 "not a Known enemy unit").
    r.contribute({
      id: 'asl.cz.dffOffer',
      query: 'move.firstFireAvailable',
      layer: 900,
      apply(v, { hex, side }, env) {
        if (v || !concealmentActive(env)) return v;
        return czLocs(env, side).some((loc) => czAt(env, loc, side).length > 0 && hasLos(env, loc, hex));
      },
    });

    // The same for hidden units (A12.3): the offer counts none of them; it opens where the card could let the DEFENDER hold
    // one with a LOS to the mover, so its pause never tells that a hidden unit able to fire is there (A12.1 footnote 18).
    r.contribute({ id: 'asl.hip.offerHidden', query: 'move.firstFireCountsHidden', ref: 'ASLRB A12.3, A12.1', apply: () => false });
    r.contribute({
      id: 'asl.hip.dffOffer',
      query: 'move.firstFireAvailable',
      layer: 900,
      ref: 'ASLRB A12.3, A12.1',
      apply: (v, { hex, side }, env) => v || hiddenOfferPublic(env, side, hex),
    });

    // A12.13 with A12.121 EX: ordnance at a Location of Known and concealed enemy units: one To Hit DR, the concealed
    // units' number Case K's +2 lower (C6.2; never in a pillbox, B30.7). Judged on the "?" there, real or Dummy alike, so
    // the shot's report reads the same either way; only real concealed units can be hit.
    r.contribute({
      id: 'asl.cz.caseK',
      query: 'ordnance.caseK',
      ref: 'ASLRB A12.13, A12.121, C6.2',
      apply(v, { sc, targets }, env) {
        if (!concealmentActive(env) || String(sc.target).endsWith(':pb')) return v;
        const enemy = otherSide(env.state, sc.side);
        if (!enemy || !czAt(env, sc.target, enemy).length || !knownEnemyAt(env, sc.target, sc.side).length) return v;
        return { present: true, units: targets.filter((u) => env.state.pieces[u] && isConcealed(env.state.pieces[u]!) && !isVisibleTo(env, env.state.pieces[u]!, sc.side)) };
      },
    });

    // ---------------------------------------------------------------- the "?" Part 1 reaches at once (M1)
    // A12.41: a vehicle entering a "?" Location (not by Bypass or along a woods-road).
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      if (concealmentActive(ctx) && ms.vehicle && !ms.bypass && !(ms.viaRoad && isWoodsRoad(ctx, hexOfLoc(to)))) vehicleEntersCz(ctx, ms, to);
      return next?.(ctx, moveState(ctx) ?? ms, to, cost, woods, extra);
    });
    // A12.151 (Infantry ending its MPh in Bypass: every "?" there lost), A12.42 (a vehicle: the PAATC), A12.15 (into the
    // obstacle from Bypass: Detection, forced back into the Bypass; Q&A [K33] to A12.15).
    r.procedure<BypassCzFn>(BYPASS_CZ, (next) => (ctx, ms, hex, mode) => {
      if (!concealmentActive(ctx)) return next?.(ctx, ms, hex, mode) ?? false;
      const loc = hex as LocId;
      const enemy = otherSide(ctx.state, ctx.state.attacker)!;
      if (ms.vehicle) {
        if (mode === 'end' || !(ms.viaRoad && isWoodsRoad(ctx, hex))) vehicleEntersCz(ctx, ms, loc);
        return next?.(ctx, ms, hex, mode) ?? false;
      }
      if (mode === 'enter') {
        const r = detectAt(ctx, ms, loc);
        if (r !== 'on') return true;
        return next?.(ctx, ms, hex, mode) ?? false;
      }
      const real = realConcealedAt(ctx, loc, enemy);
      if (real.length) dropConcealment(ctx, real.map((p) => p.id), 'bypass');
      if (czAt(ctx, loc, enemy).length) removeDummyStack(ctx, loc, enemy, 'bypass');
      return next?.(ctx, ms, hex, mode) ?? false;
    });
    // A10.533: a router entering a "?" Location is repulsed by a unit made Known; the RtPh forfeit (the Interdict window).
    r.procedure<RoutEnterFn>(ROUT_ENTER, (next) => (ctx, unit, hex) => {
      if (concealmentActive(ctx) && routEntersCz(ctx, unit, hex)) return false;
      return next?.(ctx, unit, hex) ?? true;
    });
    r.procedure<RoutStartSideFn>(ROUT_START_SIDE, (next) => (ctx, side) => {
      if (concealmentActive(ctx)) interdictWindow(ctx, side);
      next?.(ctx, side);
    });
    // A10.41 with A12.1 footnote 18: the Voluntary Break step opens wherever a "?" stack stands where a unit could break
    // (an enemy ADJACENT, or a Known armed one in LOS and Normal Range; not in Melee or a Blaze), real or Dummy alike, so
    // the step's existence never tells that a unit is under the "?".
    r.contribute({
      id: 'asl.cz.volBreakOpens',
      query: 'rout.volBreakOpens',
      ref: 'ASLRB A10.41, A12.1',
      apply: (v, { side }, env) =>
        v || (concealmentActive(env) && czLocs(env, side).some((loc) => czAt(env, loc, side).length > 0 && !inMelee(env, loc) && !blazeAt(env, loc) && !!volBreakEnabler(env, czAt(env, loc, side)[0]!))),
    });
    // B9.324: a claim of WA over a hexside a "?" stack may hold it over. The claimant proves a non-Dummy unit (shown, if all
    // are concealed); then the "?" side shows a non-Dummy unit or forfeits WA: the WA window, opened whenever a "?" stack is
    // across the hexside (public), whether it holds WA or not.
    r.procedure<WaContestFn>(WA_CONTEST, (next) => (ctx, p) => {
      if (!concealmentActive(ctx) || p.loc.kind !== 'hex') return next?.(ctx, p) ?? true;
      const across = waUnseenAcross(ctx, p);
      if (!across.length) return true;
      const enemy = across[0]!.side;
      const ploc = locKey(p.loc);
      if (isCz(p) || isConcealed(p)) {
        const real = realConcealedAt(ctx, ploc, p.side);
        const holders = across.filter((e) => hasWa(ctx, e));
        if (!real.length) {
          // A Dummy stack cannot prove a non-Dummy unit: its claim stands only if no "?" across holds WA.
          if (holders.length) return false;
          return true;
        }
        ctx.emit('asl.cz.shown', { loc: ploc, side: p.side, def: real[0]!.defId, reason: 'wa' });
      }
      const locs = [...new Set(across.map((e) => locKey(e.loc as never)))];
      const choice = askCzWindow(ctx, enemy, { window: 'wa', loc: locs[0], stacks: locs, fallback: { yes: true } });
      let stands = true;
      for (const loc of locs) {
        const here = across.filter((e) => locKey(e.loc as never) === loc && hasWa(ctx, e));
        if (!here.length) continue;
        const real = realConcealedAt(ctx, loc, enemy);
        if (choice.yes && real.length) {
          ctx.emit('asl.cz.shown', { loc, side: enemy, def: real[0]!.defId, reason: 'wa' });
          stands = false;
        } else for (const e of here) forfeitWa(ctx, e, 'a claim across the hexside (ASLRB B9.324)');
      }
      return stands;
    });
    r.event<{ unit: PieceId; loc: LocId }>({ type: 'asl.cz.repulsed', apply() {} });
    r.event<{ loc: LocId; side: SideId; vehicle: PieceId; passed: boolean }>({ type: 'asl.cz.paatc', apply() {} });
    // A11.19: CC vs a concealed unit is halved; Dummies go before designation; hidden units beneath a "?"; the Strength
    // Factor shown (so the counter is drawn in the CC Location, still concealed); "?" lost only by attacking or CR.
    r.contribute({
      id: 'asl.cz.ccHalf',
      query: 'cc.attackFp',
      layer: 250,
      ref: 'ASLRB A11.19, A12.13',
      apply: (v, { targets }, env) => (concealmentActive(env) && (targets ?? []).some((t) => env.state.pieces[t] && isConcealed(env.state.pieces[t]!)) ? v / 2 : v),
    });
    r.contribute({
      id: 'asl.cz.ccShown',
      query: 'piece.visibleTo',
      layer: 950,
      apply(v, { piece, viewer }, env) {
        const p = env.state.pieces[piece];
        if (v || !p || viewer === p.side || !isConcealed(p) || isHidden(p) || !isInfantry(env, p) || !concealmentActive(env)) return v;
        return inCcLocation(env, p);
      },
    });
    r.procedure<CcFn>(CCP.startLocation, (next) => (ctx) => {
      const st = ccStateOf(ctx);
      if (concealmentActive(ctx) && st?.hex) ccStart(ctx, st.hex as LocId);
      next?.(ctx);
    });
    r.procedure<CcRunFn>(CCP.runAttacks, (next) => (ctx, items, then) => {
      const st = ccStateOf(ctx);
      next?.(ctx, items, then);
      if (!concealmentActive(ctx) || !st?.hex) return;
      for (const it of items) {
        const enemyLeft = Object.values(ctx.state.pieces).some((e) => e.side !== it.side && e.loc.kind === 'hex' && locKey(e.loc) === st.hex && isInfantry(ctx, e));
        // EXC: a successful Ambush, one that eliminated or captured every enemy unit there (A11.19, A12.121 Case A).
        if (st.ambusher === it.side && !enemyLeft) continue;
        dropConcealment(ctx, it.at.attackers.filter((u) => ctx.state.pieces[u]), 'cc');
      }
    });
    r.procedure<CasualtyFn>(MP.casualtyReduce, (next) => (ctx, unit, reason) => {
      const out = next?.(ctx, unit, reason) ?? 'eliminated';
      // A12.14: Reduction costs the "?" regardless of LOS (the HS left in its place).
      if (concealmentActive(ctx) && out === 'reduced' && ctx.state.pieces[unit] && isConcealed(ctx.state.pieces[unit]!)) dropConcealment(ctx, [unit], 'reduced');
      return out;
    });

    // A12.121 Case G: an Emplaced Gun firing loses its "?" by the colored dr: 5 or more within 16 hexes of the nearest Good
    // Order enemy ground unit with a LOS to it, a 6 at 17 or more; out of every such LOS it keeps it (its director, if any,
    // by the activity rule as for any fire).
    r.procedure<CaseGFn>(CZ_CASE_G, () => (ctx, units, dr) => {
      const [crew, ...directors] = units;
      const p = crew ? ctx.state.pieces[crew] : undefined;
      if (p && p.loc.kind === 'hex') {
        const w = goodOrderWatchers(ctx, locKey(p.loc), p.side);
        const near = w[0]?.range;
        if (near !== undefined && (near <= NEAR ? dr[1] >= 5 : dr[1] === 6)) dropConcealment(ctx, [crew!], 'fire');
      }
      if (directors.length) dropConcealment(ctx, directors, 'fire', [...new Set(directors.map((u) => locKey(ctx.state.pieces[u]!.loc as never)))]);
    });

    // A12.11: before mine attacks on a stack topped by a "?", the minefield's owner has a non-Dummy unit shown (the demand
    // costs him nothing, so it is always made); a Dummy stack cannot and is removed, as is a Dummy stack entering its own
    // side's minefield (Q&A [An97] to A12.11 & B28.41).
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      const c = concealmentActive(ctx) && ms.hex && !ms.vehicle && !ms.level && !ms.sub ? minefieldAt(ctx, hexOfLoc(ms.hex)) : undefined;
      const cz = czMoving(ctx, ms);
      if (c && cz.length && !c.mines?.dummy) {
        const real = ms.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p && isInfantry(ctx, p)).sort(byId);
        if (!real.length) {
          removeCz(ctx, cz, 'mines');
          ctx.emit('asl.cz.dummyRemoved', { loc: ms.hex, side: ctx.state.attacker, reason: 'mines' });
          moveInternals.pruneMovers(ctx);
          const left = moveState(ctx);
          if (!left) {
            moveInternals.reAskMover(ctx);
            return;
          }
          return next?.(ctx, left);
        }
        if (c.side !== ctx.state.attacker) ctx.emit('asl.cz.shown', { loc: ms.hex, side: ctx.state.attacker, def: real[0]!.defId, reason: 'mines' });
      }
      next?.(ctx, moveState(ctx) ?? ms);
    });

    // ---------------------------------------------------------------- what the other side learns of a "?" move (A12.16)
    // "Players should simply not ask for verification of MF/MP expended by concealed moving units": a view of another
    // side's moving stack with a "?" or a concealed unit holds the MF spent, never the allowance (the MF left).
    r.redact({
      id: 'asl.cz.moveRedact',
      ext: 'sk1.move',
      redactExt(slice, viewer, env) {
        const ms = slice as MoveState | undefined;
        if (!ms || !concealmentActive(env) || viewer === env.state.attacker) return slice;
        const hid = ms.units.some((u) => {
          const p = env.state.pieces[u];
          return !!p && (isCz(p) || (isConcealed(p) && isInfantry(env, p)));
        });
        return hid ? { ...ms, allowance: {} } : slice;
      },
    });

    // ---------------------------------------------------------------- A12.141 activities, and A12.11 a dropped SW
    const activity = (ctx: Ctx, units: (PieceId | undefined | null)[], reason: string) => {
      if (!concealmentActive(ctx)) return;
      const ids = units.filter((u): u is PieceId => !!u && !!ctx.state.pieces[u] && ctx.state.pieces[u]!.loc.kind === 'hex');
      if (!ids.length) return;
      dropConcealment(ctx, ids, reason, [...new Set(ids.map((u) => locKey(ctx.state.pieces[u]!.loc as never)))]);
    };
    // Taking a LLTC/LLMC; a Task Check other than a PAATC (Q&A [An97] to A12.14); entrenching; kindling; a PF check;
    // Clearance (Q&A [An97] to A12.141: the attempt). Each in a Good Order enemy's LOS within 16 hexes (A12.141, Case C).
    r.on<{ unit: PieceId; kind: string; reason?: string }>({
      id: 'asl.cz.check',
      event: 'sk1.check',
      handler(ctx, ev) {
        const { unit, kind, reason = '' } = ev.payload;
        if (/LL[MT]C/.test(reason)) activity(ctx, [unit], 'lltc');
        else if ((kind === 'TC' || kind === 'NTC') && !/PAATC|Set DC/.test(reason)) activity(ctx, [unit], 'tc');
      },
    });
    r.on<{ unit: PieceId; director?: PieceId }>({ id: 'asl.cz.entrench', event: 'asl.entrench.attempt', handler: (ctx, ev) => activity(ctx, [ev.payload.unit, ev.payload.director], 'entrench') });
    r.on<{ unit: PieceId; director?: PieceId }>({ id: 'asl.cz.kindle', event: 'asl.fire.kindle', handler: (ctx, ev) => activity(ctx, [ev.payload.unit, ev.payload.director], 'kindle') });
    r.on<{ unit: PieceId }>({ id: 'asl.cz.pf', event: 'sk3.pf.check', handler: (ctx, ev) => activity(ctx, [ev.payload.unit], 'pf') });
    r.on<{ units: PieceId[]; director?: PieceId }>({ id: 'asl.cz.clearance', event: 'asl.clearance.dr', handler: (ctx, ev) => activity(ctx, [...(ev.payload.units ?? []), ev.payload.director], 'clearance') });
    // A12.11: "an unpossessed SW ... cannot gain/retain a '?'".
    r.on<{ id: PieceId; loc: { kind: string } }>({
      id: 'asl.cz.swDropped',
      event: 'piece.moved',
      handler(ctx, ev) {
        const w = ctx.state.pieces[ev.payload.id];
        if (!w || ev.payload.loc.kind !== 'hex' || !isConcealed(w) || isInfantry(ctx, w) || isCz(w) || !concealmentActive(ctx)) return;
        setTags(ctx, w.id, { [T4.concealed]: null });
      },
    });

    // ---------------------------------------------------------------- the arithmetic after a loss or a gain
    r.on<{ units: PieceId[]; hex: string; side: SideId; reason: string }>({
      id: 'asl.cz.lost',
      event: 'sk4.concealment.lost',
      handler(ctx, ev) {
        const locs = new Set(ev.payload.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p && p.loc.kind === 'hex').map((p) => locKey(p.loc as never)));
        for (const loc of locs) {
          // The last real unit losing its "?" takes one "?" with it; any left are a Dummy stack (A12.11).
          if (realConcealedAt(ctx, loc, ev.payload.side).length === 0) {
            const cz = czAt(ctx, loc, ev.payload.side);
            if (cz.length) removeCz(ctx, [cz[0]!.id], 'lost');
          }
          settle(ctx, loc, ev.payload.side);
        }
      },
    });
    r.on<{ units: PieceId[]; hex: string; side: SideId; reason: string }>({
      id: 'asl.cz.gained',
      event: 'sk4.concealment.gained',
      handler(ctx, ev) {
        const locs = new Set(ev.payload.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p && p.loc.kind === 'hex').map((p) => locKey(p.loc as never)));
        for (const loc of locs) settle(ctx, loc, ev.payload.side);
      },
    });
    // A concealed unit eliminated or leaving the map: its stack made whole.
    r.on<{ id: PieceId }>({
      id: 'asl.cz.gone',
      event: 'piece.eliminated',
      handler(ctx, ev) {
        // A "?" taken off by a rule is part of a removal that settles its own stack (a Dummy stack removed whole, the
        // Dummies of a Search or Mopping Up): no "lone" removal in the middle of it.
        if (isCz(ctx.state.pieces[ev.payload.id])) return;
        for (const side of ctx.state.sides) {
          const locs = new Set(czLocs(ctx, side));
          for (const loc of locs) if (realConcealedAt(ctx, loc, side).length === 0 && czAt(ctx, loc, side).length === 1) settle(ctx, loc, side);
        }
      },
    });
    // A hidden unit placed beneath a "?" as its HIP comes off (a Gun's crew revealed by its shot, A12.34; A12.32): once the
    // hidden tag is gone its stack gets its "?" (A12.11).
    r.on<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.cz.hipOff',
      event: 'piece.tagged',
      handler(ctx, ev) {
        if (ev.payload.tags[T2.hip] !== null || !concealmentActive(ctx)) return;
        const p = ctx.state.pieces[ev.payload.id];
        if (p && p.loc.kind === 'hex' && isConcealed(p) && isInfantry(ctx, p)) settle(ctx, locKey(p.loc), p.side);
      },
    });
    // An advance or a rout moves a concealed unit alone: the Locations it left and reached are made whole.
    r.on<{ id: PieceId; loc: { kind: string } }>({
      id: 'asl.cz.moved',
      event: 'piece.moved',
      handler(ctx, ev) {
        if (moveState(ctx) || ctx.state.phase === 'setup') return;
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || !isInfantry(ctx, p)) return;
        for (const loc of czLocs(ctx, p.side)) settle(ctx, loc, p.side);
        if (p.loc.kind === 'hex') settle(ctx, locKey(p.loc), p.side);
      },
    });

    // ---------------------------------------------------------------- moving "?" (A12.11)
    r.contribute({ id: 'asl.cz.movable', query: 'move.movable', apply: (v, { piece }, env) => v || isCz(env.state.pieces[piece]) });
    // A "?" moves with its stack; a Dummy stack moves "as if it contains a real unit" (4 MF, 6 claiming a leader).
    r.contribute({
      id: 'asl.cz.mf',
      query: 'unit.mf',
      layer: 900,
      apply(v, { unit, stack, doubleTime, czLeader }, env) {
        if (!isCz(env.state.pieces[unit])) return v;
        const others = stack.filter((u) => !isCz(env.state.pieces[u]));
        if (others.length) return Math.max(...others.map((u) => env.query('unit.mf', { unit: u, stack, doubleTime }, 0)));
        // A Dummy stack may claim the leader bonus and Double Time a real stack could have (A12.11, A4.5).
        return 4 + (czLeader ? 2 : 0) + (doubleTime ? 2 : 0);
      },
    });
    r.contribute({
      id: 'asl.cz.cannotStart',
      query: 'move.cannotStart',
      layer: 1,
      apply(v, { units }, env) {
        if (v) return v;
        const cz = units.map((u) => env.state.pieces[u]!).filter(isCz);
        const first = env.state.pieces[units[0]!];
        // Waiting offboard to enter (A12.11): the whole group's "?" go with it, or a Dummy stack of two or more alone.
        const off = first ? offKey(first) : null;
        if (off && first?.loc.kind === 'offboard' && cz.length) {
          const leftCz = czOffboard(env, first.loc.hex!, first.side).filter((p) => !units.includes(p.id));
          const realHere = Object.values(env.state.pieces).filter((q) => q.side === first.side && offKey(q) === off && !isCz(q) && isInfantry(env, q));
          const leftReal = realHere.filter((q) => !units.includes(q.id));
          if (leftCz.length === 1 && !leftReal.length) return 'That would leave a lone "?" (A12.11, A12.1 footnote 18)';
          if (!units.some((u) => !isCz(env.state.pieces[u])) && cz.length < 2) return 'A single "?" may not move alone (A12.1 footnote 18)';
          return v;
        }
        if (!first || first.loc.kind !== 'hex') return cz.length ? 'A "?" moves only on the map' : v;
        const loc = locKey(first.loc);
        const side = first.side;
        const movingReal = units.map((u) => env.state.pieces[u]!).filter((p) => isConcealed(p) && isInfantry(env, p));
        // Units moved without naming any "?" take their stack's "?" with them (or a new one when part of it stays):
        // only a choice of "?" can leave a lone one.
        if (!cz.length) return v;
        const leftReal = realConcealedAt(env, loc, side).filter((p) => !units.includes(p.id));
        const leftCz = czAt(env, loc, side).filter((p) => !units.includes(p.id));
        const split = leftReal.length + leftCz.length > 0;
        if (!split) return v;
        // The part left behind keeps a "?" over its concealed units, and is not a lone "?" (A12.11; footnote 18).
        if (leftReal.length && leftCz.length === 0) return 'The concealed units left behind keep their "?": leave at least one "?" with them (A12.11)';
        if (!leftReal.length && leftCz.length === 1) return 'That would leave a lone "?" (A12.11, A12.1 footnote 18)';
        return v;
      },
    });
    // The start list: each concealed stack whole, and a Dummy stack on its own.
    r.contribute({
      id: 'asl.cz.startList',
      query: 'move.startList',
      apply(v, _c, env) {
        if (env.state.phase !== 'MPh') return v;
        const out = [...v];
        const side = env.state.attacker;
        // Offboard: the entering group with its Dummies, and the Dummies alone (A12.11).
        const offs = [...new Set(Object.values(env.state.pieces).filter((p) => isCz(p) && p.side === side && !p.tags['moved']).map(offKey).filter((k): k is string => !!k))].sort();
        for (const off of offs) {
          const cz = Object.values(env.state.pieces).filter((p) => isCz(p) && p.side === side && offKey(p) === off).map((p) => p.id).sort();
          const units = Object.values(env.state.pieces).filter((p) => p.side === side && offKey(p) === off && !isCz(p) && isInfantry(env, p) && !p.tags['moved']).map((p) => p.id).sort();
          for (const set of units.length ? [[...units, ...cz], cz] : [cz]) if (!env.query('move.cannotStart', { units: set, doubleTime: false, assault: false }, null)) out.push({ type: 'move.start', units: set });
        }
        for (const loc of czLocs(env, side)) {
          const cz = czAt(env, loc, side).map((p) => p.id);
          if (cz.some((id) => env.state.pieces[id]!.tags['moved'])) continue;
          const units = Object.values(env.state.pieces)
            .filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isInfantry(env, p) && isConcealed(p))
            .map((p) => p.id);
          for (const set of [units.length ? [...units, ...cz] : cz]) {
            if (!env.query('move.cannotStart', { units: set, doubleTime: false, assault: false }, null)) out.push({ type: 'move.start', units: set });
            if (!env.query('move.cannotStart', { units: set, doubleTime: false, assault: true }, null)) out.push({ type: 'move.start', units: set, assault: true });
          }
        }
        return out;
      },
    });
    // A split: the concealed part that moves off gets its own newly created "?" on top (A12.11).
    r.on<{ state: MoveState | null }>({
      id: 'asl.cz.split',
      event: 'sk1.move.state',
      handler(ctx, ev) {
        if (!concealmentActive(ctx)) return;
        czMoveState(ctx, ev.payload.state);
        // Every stack the move has touched made whole (a "?" left alone on the way, A12.11).
        for (const loc of czLocs(ctx, ctx.state.attacker)) settle(ctx, loc, ctx.state.attacker);
      },
    });
    function czMoveState(ctx: Ctx, ms: MoveState | null) {
      {
        if (!ms) return;
        // A real stack's "?" stays with its units: when every concealed unit of the stack has dropped out of the move (a
        // Pin, no MF left), its "?" stays with them where they stopped; only a Dummy stack moves on its own.
        const czNow = czMoving(ctx, ms);
        if (czNow.length && ms.hex) {
          const realNow = ms.units.some((u) => isInfantry(ctx, pieceOf(ctx, u)));
          const wasReal = (ms.started ?? []).some((u) => ctx.state.pieces[u] && isInfantry(ctx, pieceOf(ctx, u)));
          if (!realNow && wasReal) {
            const units = ms.units.filter((u) => !czNow.includes(u));
            ctx.emit('sk1.move.state', { state: units.length ? { ...ms, units } : null });
            for (const id of czNow) setTags(ctx, id, { moved: true });
            settle(ctx, ms.hex, ctx.state.attacker);
            return;
          }
        }
        // Concealed units that go on with no "?" (theirs left behind with units stopping on the way) are a new stack:
        // it gets its own newly created "?" (A12.11).
        if (ms.hex && (ms.hexesEntered > 0 || (ms as { czSplit?: true }).czSplit) && !czNow.length) {
          const realMoving = ms.units.filter((u) => isConcealed(pieceOf(ctx, u)) && isInfantry(ctx, pieceOf(ctx, u)));
          if (realMoving.length) {
            const id = createCz(ctx, ctx.state.attacker, pieceOf(ctx, realMoving[0]!).loc as never);
            const cur = moveState(ctx)!;
            ctx.emit('sk1.move.state', { state: { ...cur, units: [...cur.units, id].sort(), allowance: { ...cur.allowance, [id]: Math.max(...cur.units.map((u) => cur.allowance[u] ?? 0)) }, spent: { ...cur.spent, [id]: Math.max(...cur.units.map((u) => cur.spent[u] ?? 0)) } } });
            return;
          }
        }
        if (ms.hexesEntered !== 0 || ms.trail?.length || !ms.hex || (ms as { czSplit?: true }).czSplit) return;
        const cz = czMoving(ctx, ms);
        const first = ctx.state.pieces[ms.units[0]!];
        if (!first || first.loc.kind !== 'hex') return;
        const loc = locKey(first.loc);
        const leftReal = realConcealedAt(ctx, loc, first.side).filter((p) => !ms.units.includes(p.id));
        const leftCz = czAt(ctx, loc, first.side).filter((p) => !ms.units.includes(p.id));
        const realMoving = ms.units.filter((u) => isConcealed(pieceOf(ctx, u)) && isInfantry(ctx, pieceOf(ctx, u)));
        if ((!cz.length && !realMoving.length) || leftReal.length + leftCz.length === 0) return;
        const cur = moveState(ctx)!;
        if (!cz.length && !leftReal.length) {
          // Every concealed unit of the stack moves: its "?" go with it, Dummies included (no split).
          const carried = leftCz.map((p) => p.id);
          const top = Math.max(...cur.units.map((u) => cur.allowance[u] ?? 0));
          ctx.emit('sk1.move.state', { state: { ...cur, units: [...cur.units, ...carried].sort(), started: [...(cur.started ?? cur.units), ...carried].sort(), allowance: { ...cur.allowance, ...Object.fromEntries(carried.map((c) => [c, top])) }, spent: { ...cur.spent, ...Object.fromEntries(carried.map((c) => [c, 0])) }, czSplit: true } });
          return;
        }
        const id = createCz(ctx, first.side, first.loc as never);
        ctx.emit('sk1.move.state', { state: { ...cur, units: [...cur.units, id].sort(), started: [...(cur.started ?? cur.units), id].sort(), allowance: { ...cur.allowance, [id]: Math.max(...cur.units.map((u) => cur.allowance[u] ?? 0)) }, spent: { ...cur.spent, [id]: 0 }, czSplit: true } });
      }
    }
    // A Dummy stack moving in the LOS of a Good Order enemy within 16 hexes without Assault Movement, or into Open
    // Ground, is removed (A12.11, A12.14), judged where the MF are spent (A12.14 EX).
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      if (!concealmentActive(ctx)) return next?.(ctx, ms, to, cost, woods, extra);
      next?.(ctx, ms, to, cost, woods, extra);
      const cur = moveState(ctx);
      if (!cur) return;
      const cz = czMoving(ctx, cur);
      if (!cz.length) return;
      const realMoving = cur.units.filter((u) => isConcealed(pieceOf(ctx, u)) && isInfantry(ctx, pieceOf(ctx, u)));
      if (realMoving.length) return;
      const at = cur.hex ?? hexOfLoc(to);
      const near = goodOrderWatchers(ctx, at, ctx.state.attacker).some((w) => w.range <= NEAR);
      const open = ctx.query('hex.openGround', { hex: at }, false);
      if (near && (!cur.assault || open)) {
        removeCz(ctx, cz, cur.assault ? 'open' : 'moved');
        ctx.emit('asl.cz.dummyRemoved', { loc: at, side: ctx.state.attacker, reason: cur.assault ? 'open' : 'moved' });
        moveInternals.pruneMovers(ctx);
      }
    });
    // Two concealed stacks that combine keep one stack: the top "?" of the one arriving goes (A12.11).
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      const cz = ms ? czMoving(ctx, ms) : [];
      const first = ms ? ms.units.map((u) => ctx.state.pieces[u]).find((p) => p && p.loc.kind === 'hex') : undefined;
      next?.(ctx);
      if (!first || first.loc.kind !== 'hex') return;
      const loc = locKey(first.loc);
      const there = [...realConcealedAt(ctx, loc, first.side), ...czAt(ctx, loc, first.side)].filter((p) => !ms!.units.includes(p.id));
      const arriving = cz.filter((id) => ctx.state.pieces[id]);
      if (there.length && arriving.length) removeCz(ctx, [arriving[0]!], 'combined');
      settle(ctx, loc, first.side);
    });

    // ---------------------------------------------------------------- Dummies under fire
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, baseFinal, out) => {
      if (!attack.mine && concealmentActive(ctx)) hitStrip(ctx, attack, column, baseFinal);
      const declared = !attack.mine && !attack.ordnance && concealmentActive(ctx) ? checksWindow(ctx, attack, column, baseFinal) : undefined;
      // A "?" counter is no unit: the attack on the units resolves without it (a moving stack lists its "?" among its
      // pieces); a Dummy stack's fate is `attackDummies`'s (A12.14).
      next?.(ctx, attack.targets.some((t) => isCz(ctx.state.pieces[t])) ? { ...attack, targets: attack.targets.filter((t) => !isCz(ctx.state.pieces[t])) } : attack, column, baseFinal, out);
      if (!attack.mine && !attack.ordnance && concealmentActive(ctx)) attackDummies(ctx, attack, column, baseFinal, declared);
    });

    // Dummies brought by entering forces exist only in their turn of entry (A12.11): those still offboard when the APh ends
    // are removed, as units that fail to enter are.
    r.on<{ phase: string }>({
      id: 'asl.cz.entryOver',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'APh') return;
        const left = Object.values(ctx.state.pieces).filter((p) => isCz(p) && offKey(p)).sort(byId);
        for (const off of [...new Set(left.map((p) => `${p.side}|${p.loc.kind === 'offboard' ? p.loc.hex : ''}`))]) {
          const [side, hex] = off.split('|') as [SideId, HexId];
          removeCz(ctx, czOffboard(ctx, hex, side).map((p) => p.id), 'notEntered');
          ctx.emit('asl.cz.dummyRemoved', { loc: `off:${hex}`, side, reason: 'notEntered' });
        }
      },
    });

    // ---------------------------------------------------------------- gain at the end of the Player Turn
    r.on<{ phase: string; attacker: SideId }>({
      id: 'asl.cz.turnEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        const phases = ctx.query('turn.phases', {}, [] as string[]);
        if (ev.payload.phase !== phases[phases.length - 1] || !concealmentActive(ctx)) return;
        gainAtTurnEnd(ctx, ev.payload.attacker);
      },
    });

    // ---------------------------------------------------------------- setup
    r.contribute({
      id: 'asl.cz.setup',
      query: 'setup.illegal',
      apply: (v, { side, todo, action }, env) => v ?? (concealmentActive(env) ? setupIllegal(env, side, todo, action as CzSetupAction) : null),
    });
    // The default setup (and the computer opponent's, and random play's) spends the OB "?": one over each stack in red
    // terrain, then the rest as Dummy stacks of two in empty red terrain of the setup area.
    r.contribute({
      id: 'asl.cz.setupDefaults',
      query: 'setup.defaults',
      layer: 950,
      apply(v, { side, todo, placements }, env) {
        if (!concealmentActive(env)) return v;
        // Setting up to enter: the entering forces' OB "?" as one Dummy stack at a free offboard hex of theirs (A12.11).
        if (settingUpToEnter(env, todo)) {
          const e = entryCz(env, todo);
          const n = e.total - e.used;
          const used = new Set(Object.values(placements));
          const free = placementHexes(env, pieceOf(env, [...todo].sort()[0]!)).filter((h) => !used.has(h)).sort();
          if (n < 2 || !free.length) return v;
          return { ...v, dummies: { [free[Math.floor(free.length / 2)]!]: n } };
        }
        let left = obCz(env, side).total - obCz(env, side).used;
        if (left <= 0) return v;
        const concealed: PieceId[] = [];
        const byLoc = new Map<LocId, PieceId[]>();
        for (const id of [...todo].sort()) {
          const at = placements[id];
          const p = env.state.pieces[id];
          if (!at || !p || !isInfantry(env, p) || ((v as { hidden?: PieceId[] }).hidden ?? []).includes(id) || !statics(env).map.hex(hexOfLoc(at)) || !concealmentTerrainAt(env, hexOfLoc(at))) continue;
          byLoc.set(at, [...(byLoc.get(at) ?? []), id]);
        }
        for (const ids of byLoc.values()) {
          if (left <= 0) break;
          concealed.push(...ids);
          left--;
        }
        const dummies: Record<LocId, number> = {};
        const used = new Set(Object.values(placements));
        const area = statics(env).scenario.forces.filter((f) => f.side === side && f.setup.kind === 'area').flatMap((f) => (f.setup as { hexes: HexId[] }).hexes);
        const free = [...new Set(area)].sort().filter((h) => !used.has(h) && statics(env).map.hex(h) && concealmentTerrainAt(env, h));
        for (let k = 0; left >= 2 && free.length; k += 7) {
          const h = free[k % free.length]!;
          if (dummies[h]) break;
          dummies[h] = 2;
          left -= 2;
        }
        return { ...v, ...(concealed.length ? { concealed } : {}), ...(Object.keys(dummies).length ? { dummies } : {}) };
      },
    });
    r.procedure<SetupPlacedFn>(SETUP_PLACED, (next) => (ctx, action, decision: Decision) => {
      next?.(ctx, action, decision);
      if (!concealmentActive(ctx)) return;
      // Reinforcements set up to enter: a "?" on each Good Order unit before it first enters (A12.12; Q&A [K33] to A12.12:
      // at the start of the RPh in which they set up to enter), automatic as the non-OB "?" at setup.
      if (decision.kind === OFFBOARD_SETUP_DECISION) {
        const entering = Object.keys((action as SetupAction).placements ?? {})
          .map((id) => ctx.state.pieces[id])
          .filter((p): p is Piece => !!p && p.loc.kind === 'offboard' && isInfantry(ctx, p) && isGoodOrder(ctx, p) && !isConcealed(p))
          .map((p) => p.id)
          .sort();
        if (entering.length) gainConcealment(ctx, entering, 'reinforcement');
        // OB "?" reinforcements may include Dummies in their turn of entry (A12.11), waiting with them offboard.
        const dummies = Object.entries((action as CzSetupAction).dummies ?? {}).sort();
        if (dummies.length) {
          const todo = Object.keys((action as SetupAction).placements ?? {});
          const e = entryCz(ctx, todo);
          let left = dummies.reduce((n, [, k]) => n + k, 0);
          const entryUsed = { ...(stateOf(ctx).entryUsed ?? {}) };
          const sc = statics(ctx).scenario;
          for (const f of e.forces) {
            const take = Math.min(left, (sc.forces[f]?.concealment ?? 0) - (entryUsed[String(f)] ?? 0));
            if (take > 0) entryUsed[String(f)] = (entryUsed[String(f)] ?? 0) + take;
            left -= Math.max(0, take);
          }
          setState(ctx, { entryUsed });
          const edge = Object.keys((action as SetupAction).placements ?? {}).map((id) => ctx.state.pieces[id]?.loc).find((l) => l?.kind === 'offboard') as { edge?: string } | undefined;
          for (const [hex, n] of dummies) for (let i = 0; i < n; i++) createCz(ctx, decision.owner, { kind: 'offboard', ...(edge?.edge ? { edge: edge.edge } : {}), hex });
        }
        return;
      }
      const a = action as CzSetupAction;
      if (a.noCz?.length) setState(ctx, { declined: [...(stateOf(ctx).declined ?? []), ...a.noCz.filter((id) => ctx.state.pieces[id])].sort() });
      const chosen = (a.concealed ?? []).filter((id) => ctx.state.pieces[id] && ctx.state.pieces[id]!.loc.kind === 'hex');
      const dummies = Object.entries(a.dummies ?? {});
      if (!chosen.length && !dummies.length) return;
      const st = stateOf(ctx);
      const locs = new Set(chosen.map((id) => locKey(pieceOf(ctx, id).loc as never)));
      const total = locs.size + dummies.reduce((n, [, k]) => n + k, 0);
      setState(ctx, { obUsed: { ...st.obUsed, [decision.owner]: (st.obUsed[decision.owner] ?? 0) + total } });
      if (chosen.length) gainConcealment(ctx, chosen, 'setup');
      for (const [loc, n] of dummies.sort()) {
        const hex = hexOfLoc(loc);
        const at = loc === hex ? { kind: 'hex' as const, hex } : (Object.values(ctx.state.pieces).find((p) => p.loc.kind === 'hex' && locKey(p.loc) === loc)?.loc ?? { kind: 'hex' as const, hex });
        for (let i = 0; i < n; i++) createCz(ctx, decision.owner, at as never);
      }
    });
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (concealmentActive(ctx)) nonObAtStart(ctx);
      next?.(ctx);
    });
  },
};

/** Every Location where `side` has a "?" or a concealed unit. */
function czLocs(env: QueryEnv, side: SideId): LocId[] {
  const out = new Set<LocId>();
  for (const p of Object.values(env.state.pieces)) if (p.side === side && p.loc.kind === 'hex' && (isCz(p) || (isConcealed(p) && isInfantry(env, p)))) out.add(locKey(p.loc));
  return [...out].sort();
}

/**
 * A12.15 in the MPh: Infantry moving (not by Bypass) into a Location holding an enemy "?" or hidden unit. Hidden units
 * there go beneath a "?" first; a concealed mover must first show a non-Dummy unit, or its Dummy stack is removed; with
 * no real unit there every "?" is removed and the move goes on; otherwise Random Selection reveals at least one unit and
 * the mover is forced back to the Location it left, where it loses its "?" and ends its MPh. True when the entry ended.
 */
function detectionOnEntry(ctx: Ctx, ms: MoveState, to: LocId, cost: number): 'on' | 'done' | 'ovr' {
  if (ms.vehicle || ms.bypass) return 'on';
  const r = detectAt(ctx, ms, to, cost);
  if (r === 'bounced') bounce(ctx, ms, to, cost);
  return r === 'on' || r === 'ovr' ? r : 'done';
}

/** The ATTACKER's choice after a Detection that revealed only a SMC: overrun it, or be forced back (A12.15, A4.15). */
export const CZ_OVR_DECISION = 'czOvr';
export type CzOvrAction = Action & { type: 'cz.ovr'; ovr: boolean };

/** Whether the moving stack could overrun the lone SMC just revealed in `to` at double the entry's MF (A12.15 "if possible", A4.15). */
function ovrAfterDetection(env: QueryEnv, ms: MoveState, to: LocId, cost: number): boolean {
  if (ovrIllegal(env, { ...ms, units: ms.units.filter((u) => !isCz(env.state.pieces[u])) }, to) || !ovrTarget(env, to)) return false;
  const mmcs = ms.units.filter((u) => !!mmc(env, pieceOf(env, u)));
  return mmcs.every((u) => (ms.allowance[u] ?? 0) - (ms.spent[u] ?? 0) >= 2 * cost);
}

/**
 * A12.15 at an attempt to enter `to` (MPh, or from Bypass into its obstacle): 'on' (no Detection, or Dummies only: the
 * move goes on), 'gone' (the concealed mover was a Dummy stack, removed), or 'bounced' (a unit revealed by Random
 * Selection; the mover has lost its "?" and must be forced back).
 */
function detectAt(ctx: Ctx, ms: MoveState, to: LocId, cost = 0): 'on' | 'gone' | 'bounced' | 'ovr' {
  const enemy = otherSide(ctx.state, ctx.state.attacker)!;
  const hidden = Object.values(ctx.state.pieces).some((p) => p.side === enemy && p.loc.kind === 'hex' && locKey(p.loc) === to && isHidden(p) && isInfantry(ctx, p));
  if (!czAt(ctx, to, enemy).length && !hidden) return 'on';
  // A unit allowed to enter an enemy Location in the MPh (berserk, A4.14) is not stopped.
  if (ms.units.some((u) => ctx.state.pieces[u]?.tags['berserk'] === true)) return 'on';
  // A Known enemy unit there already: the entry is no attempt on a concealed Location alone.
  if (Object.values(ctx.state.pieces).some((p) => p.side === enemy && p.loc.kind === 'hex' && locKey(p.loc) === to && isInfantry(ctx, p) && !isConcealed(p) && !isHidden(p))) return 'on';
  if (hidden) hiddenBeneathCz(ctx, to, enemy);
  // The DEFENDER's demand on a concealed mover: show a non-Dummy unit (A12.15).
  const movers = ms.units.map((u) => ctx.state.pieces[u]).filter((p): p is Piece => !!p);
  if (movers.some(isCz)) {
    const real = movers.filter((p) => isInfantry(ctx, p));
    const from = ms.hex;
    if (!real.length) {
      removeCz(ctx, movers.filter(isCz).map((p) => p.id), 'shown');
      ctx.emit('asl.cz.dummyRemoved', { loc: from ?? hexOfLoc(to), side: ctx.state.attacker, reason: 'detection' });
      moveInternals.pruneMovers(ctx);
      return 'gone';
    }
    ctx.emit('asl.cz.shown', { loc: from ?? hexOfLoc(to), side: ctx.state.attacker, def: real.sort(byId)[0]!.defId });
  }
  if (realConcealedAt(ctx, to, enemy).length === 0) {
    removeDummyStack(ctx, to, enemy, 'detected');
    return 'on';
  }
  const revealed = detect(ctx, to, enemy);
  settle(ctx, to, enemy);
  // "If the only concealed unit revealed is a SMC, the ATTACKER may, at his option, immediately attempt an Infantry OVR
  // (4.15) if possible, thereby forcing the DEFENDER to immediately reveal another non-Dummy unit in the Location (if he
  // has one)" (A12.15). The choice is asked only of an MPh Detection (not one from Bypass). It suspends the step, so the
  // question carries what the Random Selection showed (the SMC's counter, never its id), and the step resumes with it.
  let ovr = false;
  if (cost > 0 && revealed.length === 1 && smc(ctx, pieceOf(ctx, revealed[0]!)) && ovrAfterDetection(ctx, moveState(ctx) ?? ms, to, cost)) {
    const a = (ctx.answer() ?? ctx.suspend({ kind: CZ_OVR_DECISION, owner: ctx.state.attacker, deadlineClass: 'interrupt', data: { loc: to, def: pieceOf(ctx, revealed[0]!).defId, from: ms.hex ?? null, mf: 2 * cost } })) as CzOvrAction;
    if (a.ovr) {
      ctx.emit('asl.cz.ovr', { loc: to, smc: revealed[0]! });
      if (realConcealedAt(ctx, to, enemy).length) {
        detect(ctx, to, enemy);
        settle(ctx, to, enemy);
      } else {
        // Nothing else real there: the "?" left are Dummies, removed, and the OVR goes ahead (A12.15).
        removeDummyStack(ctx, to, enemy, 'detected');
        ovr = true;
      }
    }
  }
  // The mover always loses its "?" (A12.15 "where it will lose Concealment").
  dropConcealment(ctx, ms.units, 'detected');
  if (ms.hex) settle(ctx, ms.hex, ctx.state.attacker);
  return ovr ? 'ovr' : 'bounced';
}

// ---------------------------------------------------------------- A12.41, A12.42 vehicles and "?"

/** A vehicle counts as "unbroken" for "?" loss unless it has no crew left to see with (A12.1). */
const unbrokenVehicle = (env: QueryEnv, ms: MoveState) =>
  ms.units.some((u) => {
    const v = env.state.pieces[u];
    return !!v && isVehicleDef(defOf(env, v)) && v.tags['wreck'] !== true && v.tags['abandoned'] !== true && v.tags['crewless'] !== true;
  });

/**
 * A12.41: an unbroken vehicle entering a concealed enemy's Location (not by Bypass or along a woods-road) makes the
 * concealed Personnel there reveal themselves voluntarily or take one combined PAATC: the lowest Morale Level among
 * them, the DRM of the best unpinned Good Order leader present; a Dummy stack at Morale Level 7. Failed: all pinned and
 * revealed. The choice is the PAATC window, opened whenever a "?" stack is there (public), real or Dummy alike.
 */
export function vehicleEntersCz(ctx: Ctx, ms: MoveState, loc: LocId) {
  const enemy = otherSide(ctx.state, ctx.state.attacker)!;
  if (!czAt(ctx, loc, enemy).length || !unbrokenVehicle(ctx, ms)) return;
  const vehicle = ms.units.find((u) => isVehicleDef(defOf(ctx, pieceOf(ctx, u))))!;
  const real = realConcealedAt(ctx, loc, enemy);
  const choice = askCzWindow(ctx, enemy, { window: 'paatc', loc, stacks: [loc], fallback: { yes: false } });
  if (choice.yes) {
    if (real.length) dropConcealment(ctx, real.map((p) => p.id), 'voluntary');
    else removeDummyStack(ctx, loc, enemy, 'voluntary');
    return;
  }
  const morale = real.length ? Math.min(...real.map((p) => ctx.query('unit.morale', { unit: p.id }, mmc(ctx, p)?.morale ?? smc(ctx, p)?.morale ?? 7))) : DUMMY_MORALE;
  const leaders = real.filter((p) => smc(ctx, p) && isGoodOrder(ctx, p) && p.tags['pinned'] !== true && (smc(ctx, p)!.leadership ?? 0) !== 0);
  const drm = real.length && leaders.length ? Math.min(...leaders.map((l) => smc(ctx, l)!.leadership ?? 0)) : 0;
  // Labelled alike for a real and a Dummy stack: the opponent reads the dice and the outcome only.
  const roll = ctx.roll(`Combined PAATC vs ${vehicle}`);
  ctx.emit('asl.cz.paatc', { loc, side: enemy, vehicle, passed: roll.total + drm <= morale });
  if (roll.total + drm <= morale) return;
  if (!real.length) return removeDummyStack(ctx, loc, enemy, 'paatc');
  for (const p of real) ctx.proc<(c: Ctx, id: PieceId) => void>(MP.pin)(ctx, p.id);
  dropConcealment(ctx, real.map((p) => p.id), 'paatc');
}

// ---------------------------------------------------------------- A10.533 rout and "?"

/**
 * A10.533: a router entering a concealed unit's Location makes one concealed non-Dummy unit there Known by Random
 * Selection, repulsing the router (its RtPh ends where it was). Hidden units there go beneath a "?" first (A12.15); with
 * Dummies only, the "?" are removed and the rout goes on. True: the entry is refused.
 */
function routEntersCz(ctx: Ctx, unit: PieceId, hex: HexId): boolean {
  const p = ctx.state.pieces[unit];
  if (!p) return false;
  const enemy = otherSide(ctx.state, p.side)!;
  const loc = hex as LocId;
  const hidden = Object.values(ctx.state.pieces).filter((q) => q.side === enemy && q.loc.kind === 'hex' && locKey(q.loc) === loc && isHidden(q) && isInfantry(ctx, q));
  if (!czAt(ctx, loc, enemy).length && !hidden.length) return false;
  if (hidden.length) hiddenBeneathCz(ctx, loc, enemy);
  if (!realConcealedAt(ctx, loc, enemy).length) {
    removeDummyStack(ctx, loc, enemy, 'detected');
    return false;
  }
  detect(ctx, loc, enemy);
  settle(ctx, loc, enemy);
  ctx.emit('asl.cz.repulsed', { unit, loc });
  return true;
}

/**
 * A10.533: "A concealed unit can possibly claim Interdiction or force a routing unit to alter its route by becoming Known
 * ... during that RtPh while in the LOS of the routing unit." The Interdict window, at the start of a side's rout step,
 * when a broken unit of it is in the LOS of an enemy "?" stack (public): the stacks chosen forfeit their "?".
 */
export function interdictWindow(ctx: Ctx, side: SideId) {
  const enemy = otherSide(ctx.state, side);
  if (!enemy) return;
  const key = `${ctx.state.turn}:${ctx.state.attacker}:${side}`;
  if (stateOf(ctx).rtph === key) return;
  const broken = Object.values(ctx.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && isInfantry(ctx, p) && isBroken(p));
  const stacks = czLocs(ctx, enemy).filter((loc) => czAt(ctx, loc, enemy).length && broken.some((b) => hasLos(ctx, loc, locKey(b.loc as never))));
  setState(ctx, { rtph: key });
  if (!stacks.length) return;
  const choice = askCzWindow(ctx, enemy, { window: 'interdict', stacks, fallback: { locs: [] } });
  for (const loc of choice.locs ?? []) {
    const real = realConcealedAt(ctx, loc, enemy);
    if (real.length) dropConcealment(ctx, real.map((p) => p.id), 'voluntary');
    else removeDummyStack(ctx, loc, enemy, 'voluntary');
  }
}

// ---------------------------------------------------------------- A11.19 Close Combat

/** A CC Location: a concealed unit there shows its Strength Factor (A11.19), so it is drawn for the other side. */
const inCcLocation = (env: QueryEnv, p: Piece): boolean => {
  if (env.state.phase !== 'CCPh' || p.loc.kind !== 'hex') return false;
  const loc = locKey(p.loc);
  return Object.values(env.state.pieces).some((e) => e.side !== p.side && e.loc.kind === 'hex' && locKey(e.loc) === loc && isInfantry(env, e) && !isHidden(e));
};

/**
 * The start of a Location's CC (A11.19): hidden units there are placed beneath a "?"; "Dummy units are automatically
 * removed prior to attack designation"; every concealed unit "must reveal its Strength Factor" (shown, keeping its "?").
 */
export function ccStart(ctx: Ctx, loc: LocId) {
  for (const side of ctx.state.sides) {
    const hidden = Object.values(ctx.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && locKey(p.loc) === loc && isHidden(p) && isInfantry(ctx, p));
    if (hidden.length) hiddenBeneathCz(ctx, loc, side);
  }
  for (const side of ctx.state.sides) {
    if (isDummyStack(ctx, loc, side)) removeDummyStack(ctx, loc, side, 'cc');
    for (const p of realConcealedAt(ctx, loc, side)) ctx.emit('asl.cz.shown', { loc, side, def: p.defId, reason: 'cc' });
  }
}

export { isVisibleTo };

/**
 * A12.15 Detection at a step into a Location (`detectionOnEntry`), installed among the core rules so that it comes after
 * a minefield's exit attack (B28.41: the stack leaves the minefield hex first) and before a hidden unit's own bounce.
 */
export const aslCzDetectModule: RuleModule = {
  id: 'asl.czDetect',
  ref: 'ASLRB A12.15',
  install(r) {
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const r = concealmentActive(ctx) ? detectionOnEntry(ctx, ms, to, cost) : 'on';
      if (r === 'done') return;
      // The SMC revealed alone is overrun: the OVR NTC and the entry at double the MF (A12.15, A4.15).
      if (r === 'ovr') return ovrEnter(ctx, alive(ctx, moveState(ctx) ?? ms), to, 2 * cost, woods, extra, ovrTarget(ctx, to)!, (c, m, t, k, w, x) => next?.(c, m, t, k, w, x));
      next?.(ctx, ms, to, cost, woods, extra);
    });
    r.event<{ loc: LocId; smc: PieceId }>({ type: 'asl.cz.ovr', apply() {} });
    r.action<CzOvrAction>({
      type: 'cz.ovr',
      decisionKinds: [CZ_OVR_DECISION],
      legal: () => [{ type: 'cz.ovr', ovr: false } as CzOvrAction, { type: 'cz.ovr', ovr: true } as CzOvrAction],
      validate: (_env, a) => (typeof a.ovr === 'boolean' ? null : 'Overrun or go back'),
      resolve: () => {
        throw new Error('answered through the suspended resolution');
      },
    });
    // Unanswered: no OVR, the stack is forced back (A12.15).
    r.autoResolver({ id: 'asl.cz.ovr.timeout', decisionKind: CZ_OVR_DECISION, resolve: (_env, _d, reason) => (reason === 'timeout' ? { type: 'cz.ovr', ovr: false } : null) });
  },
};

export const NO_CONCEALMENT_MODULE = 'no-concealment';
/**
 * A scenario special rule some cards carry: no "?" is placed or gained (A12.12 and A12.121 do not apply). The full ASL
 * test beds that test other rules carry it, so their positions are those the other rules were tested on.
 */
export const aslNoConcealmentModule: RuleModule = {
  id: 'asl.noConcealment',
  requires: ['asl.concealment'],
  install(r) {
    r.contribute({ id: 'asl.noConcealment.active', query: 'concealment.active', layer: 900, apply: () => false });
  },
};
