import { Layer, type Action, type Ctx, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { adjacentLocs, hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import { byId, hexOf, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { impulseEnd, impulseEnter, impulseReAsk, impulseRecordWindow, impulseSwitchWindow, impulseUnitMove, impulseWindowAsked, impulseWindowsPending, type ImpulseDriver, type ImpulseState } from '../common/impulse';
import { firerLos } from '../sk1/fire';
import { knownEnemyAt } from '../sk1/known';
import { FIRST_FIRE, MOVE_BEFORE_FIRST_FIRE, MOVE_BEFORE_RESUME, moveInternals, type MoveHoldFn, type MoveState } from '../sk1/movement';
import { moveLoc, moveState } from '../sk1/moveState';
import { T, actionIllegal, inMelee, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { concealmentActive, dropConcealment } from '../sk4/concealment';
import { hiddenGunsAt, hiddenUnitsAt, revealHex } from '../sk2/hip';
import { isTi } from './labor';
import { heldMineEntry } from './mines';
import { HW_RANGE_TAG } from './hwStatus';
import { chainedLocs, enemyLocations, enemySeenAt, humanWaveState, hwForwardSide, hwGrainRange, hwGrainsFrom, parseGrain } from './humanWave';
import { mandatoryTpbfDue } from './tpbf';
import { guardOf, isUnarmedDef } from './prisoners';
import { isDisrupted } from './disruption';
import { hexsideKindBetween } from './hexsideTerrain';
import { CAV_HORSE, declareGallop, gallopIllegal, horseAllotment, horseOf, isCavalry, ridersOf } from './cavalry';
import { CHARGED, chargeEntered, chargeOf, chargeTerrainIllegal } from './cavalryCharge';

/*
 * The Cavalry Wave (ASLRB A13.62): "Cavalry may make Human Wave attacks as per 25.23-.235 ... except as stated otherwise",
 * on the Impulse machinery the Human Wave uses (`common/impulse.ts`), with its Hex Grain geometry (`asl/humanWave.ts`).
 * Declaration (`cw.declare`), the A13.62 changes to A25.23:
 * - "Any nationality may make a Cavalry Wave attack". Every participant is mounted (Cavalry), Good Order, free to move and
 *   not yet moved this MPh, not a Guard; "Cavalry and Infantry cannot make a combined Human Wave attack".
 * - "at least one squad-equivalent of Cavalry must occupy each hex of the chain" (a squad, or two HS/crews, A1.31) of three
 *   or more contiguous hexes (A25.23); "An average of ≥ one MMC per hex of the chain and at least one leader must
 *   participate".
 * - "no unit in the chain can be within three hexes of an enemy unit" (in place of A25.23's ADJACENT test), and "at least one
 *   unit in the chain must be within 16 MF of and have a LOS to an enemy unit" (the target; its MF by the Cavalry costs of a
 *   Galloping unit, the target's own entry included).
 * - "all units must immediately Gallop": each Horse's Gallop is declared with the Wave (A13.36), so each unit's MF are its
 *   Horse's allotment (20), not A25.232's eight.
 * - "At least one participating unit must Charge an enemy unit during that MPh": the declaration names the Charging units
 *   (`chargers`, ≥ 1), each with a LOS to the target (A13.6's three hexes always hold: none is within three hexes of an
 *   enemy). Another unit may declare its own Charge in an Impulse (`cw.charge`, A13.6). While no Charge of the Wave is
 *   left to carry out or made, a unit that may declare one must do so before any unit steps (the Wave may not run out
 *   with a Charge still possible).
 * - "The morale of Cavalry does not increase during a Cavalry Wave": no +1 (the units carry `cavWave`, not `humanWave`).
 *   Cavalry is already exempt from pins, PTC, LLTC and Heat of Battle (A13.52); A25.23's PAATC exemption applies.
 * Impulses (A25.232-A25.234 via D14.3-D14.32): each Impulse each unit enters a Forward Location of the (alternate) Hex Grain,
 * or a Side Location holding an enemy unit, with A25.2321's Range counter and A25.2322's no re-entry; A25.233's forced entry
 * of an armed, Known, non-Disrupted enemy's Forward Location applies where the unit may enter it: by its Charge (A13.35), or
 * where every enemy unit is Unarmed/Disrupted. Cavalry has no upper levels, Wire or entrenchment actions (A13.3). The
 * Charge's +3 MF and hedge refusal apply to the Charger's entry of its target; First Fire, mandatory TPBF (FPF vs Cavalry,
 * A13.351) and OVR Prevention wait for the Impulse's end, Location by Location (D14.32); then the Charge attack. "Each
 * Charging unit need not end its MPh upon entering an enemy-occupied hex": a Charger is not taken out of the Wave by
 * A25.234's armed-Known-enemy test. The Wave ends as A25.234 says; the rest of the MPh goes on.
 */

export const CAVALRY_WAVE = 'asl.cavalryWave';
export const CW_TAG = 'cavWave';
export const CW_REACH = 16;

export interface CavalryWaveState extends ImpulseState {
  leader: PieceId;
  target: LocId;
  grain: string;
  wave: string;
  entered: Record<PieceId, HexId>;
  stays: PieceId[];
  /** Each Charging unit's target Location (A13.6). */
  charges: Record<PieceId, LocId>;
  /** Charges carried out (their attack made, or the Charger gone). */
  done: PieceId[];
}

export interface CwDeclaration {
  leader: PieceId;
  units: PieceId[];
  target: LocId;
  grain: string;
  chargers: PieceId[];
}
export type CavalryWaveAction =
  | (Action & { type: 'cw.declare' } & CwDeclaration)
  | (Action & { type: 'cw.step'; unit: PieceId; to: LocId; kind: 'forward' | 'side' })
  | (Action & { type: 'cw.charge'; unit: PieceId; target: LocId })
  | (Action & { type: 'cw.window'; loc: LocId });

export const cavalryWaveState = (env: QueryEnv) => env.state.ext[CAVALRY_WAVE] as CavalryWaveState | undefined;
const setState = (ctx: Ctx, st: CavalryWaveState | null) => ctx.emit('asl.cavalryWave.state', { state: st });
const map = (env: QueryEnv) => statics(env).map;
const isLeaderPiece = (env: QueryEnv, p: Piece) => smc(env, p)?.kind === 'leader';
const locOfUnit = (env: QueryEnv, unit: PieceId): LocId | undefined => {
  const p = env.state.pieces[unit];
  return p && p.loc.kind === 'hex' ? locOf(env.state, p)! : undefined;
};
const isGuard = (env: QueryEnv, unit: PieceId) => Object.values(env.state.pieces).some((p) => p.loc.kind === 'guarded' && guardOf(env, p)?.id === unit);
/** HS-equivalents of an MMC (A1.31): a squad 2, a HS or crew 1. */
const size = (env: QueryEnv, p: Piece) => (mmc(env, p)?.kind === 'squad' ? 2 : mmc(env, p) ? 1 : 0);

/**
 * The Wave units that move with `unit` as one (A13.1, A13.32): the Riders of its Horse counter, which sits beneath them
 * all and goes where they go, in id order. A unit not in the Wave, or on foot, is alone.
 */
export function cwRiderGroup(env: QueryEnv, st: { units: PieceId[] }, unit: PieceId): PieceId[] {
  const horse = horseOf(env, unit);
  if (!horse || !st.units.includes(unit)) return [unit];
  return ridersOf(env, horse).filter((u) => st.units.includes(u));
}

/** Why a unit may not take part in a Cavalry Wave now, or null (A13.62, A25.23). */
export function cwUnitIllegal(env: QueryEnv, side: SideId, unit: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (!p || p.side !== side) return 'Only your own units take part';
  if (!mmc(env, p) && !isLeaderPiece(env, p)) return `${p.id} is neither a MMC nor a leader (ASLRB A25.23)`;
  if (p.loc.kind !== 'hex') return `${p.id} is not on the map (ASLRB A25.23)`;
  if (!isCavalry(env, unit)) return `${p.id} is not mounted: Cavalry and Infantry make no combined Wave (ASLRB A13.62)`;
  if (!isGoodOrder(env, p)) return `${p.id} is not in Good Order (ASLRB A25.23)`;
  if (isPinned(p) || isTi(p) || inMelee(env, locOf(env.state, p))) return `${p.id} is not free to move (ASLRB A25.23)`;
  if (p.tags[T.moved] !== undefined || p.tags[CW_TAG] !== undefined) return `${p.id} has already started its MPh (ASLRB A25.23)`;
  const halted = actionIllegal(env, [p.id]);
  if (halted) return halted;
  if (isGuard(env, p.id)) return `${p.id} is a Guard (ASLRB A25.23)`;
  const near = enemyLocations(env, side).find((l) => map(env).distance(p.loc.kind === 'hex' ? p.loc.hex : '', hexOfLoc(l)) <= 3);
  if (near) return `An enemy unit is within three hexes of ${p.id} (in ${near}) (ASLRB A13.62)`;
  const why = gallopIllegal(env, horseOf(env, unit)!);
  if (why && !/Already Galloping/.test(why)) return `${p.id}'s Horse may not Gallop: ${why}`;
  return null;
}

/**
 * The fewest MF a Galloping Cavalry unit in `from` spends to enter `target` (A13.62 "within 16 MF"), by the movement
 * machinery's costs (the Cavalry column), through Locations it could enter, or Infinity beyond `limit`.
 */
export function cavalryMfTo(env: QueryEnv, unit: PieceId, target: LocId, limit = CW_REACH): number {
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex') return Infinity;
  const goal = hexOfLoc(target);
  const start = p.loc.hex;
  if (map(env).distance(start, goal) > limit) return Infinity;
  const st = { allowance: { [unit]: 99 }, spent: { [unit]: 0 }, left: {} } as unknown as ImpulseState;
  const best = new Map<HexId, number>([[start, 0]]);
  const open: [HexId, number][] = [[start, 0]];
  while (open.length) {
    open.sort((a, b) => a[1] - b[1]);
    const [hex, mf] = open.shift()!;
    if (hex === goal) return mf;
    if (mf > (best.get(hex) ?? Infinity)) continue;
    for (const n of map(env).neighbors(hex)) {
      if (!map(env).hex(n) || map(env).distance(n, goal) > limit - mf) continue;
      const ms = impulseUnitMove(st, unit, hex, { spent: { [unit]: mf } });
      const to = n === goal ? target : n;
      if (n !== goal && moveInternals.stepRefusal(env, ms, to)) continue;
      const cost = env.query('move.stepCost', { ms, to }, 1);
      const total = mf + cost;
      if (total > limit || total >= (best.get(n) ?? Infinity)) continue;
      best.set(n, total);
      open.push([n, total]);
    }
  }
  return Infinity;
}

/** The units of the chain within 16 MF of and with a LOS to the target (A13.62). */
function reaching(env: QueryEnv, units: Piece[], target: LocId): Piece[] {
  return units.filter((p) => firerLos(env, locOf(env.state, p)!, { target }).clear && cavalryMfTo(env, p.id, target) <= CW_REACH);
}

/** Why a Cavalry Wave may not be declared so, or null (A13.62, A25.23, A25.231). `grain` '' checks all but the grain. */
export function cwDeclareIllegal(env: QueryEnv, side: SideId, a: CwDeclaration): string | null {
  if (env.state.phase !== 'MPh') return 'A Cavalry Wave is declared in the Movement Phase (ASLRB A13.62, A25.23)';
  if (env.state.attacker !== side) return 'Only the ATTACKER declares a Cavalry Wave (ASLRB A25.23)';
  if (cavalryWaveState(env) || humanWaveState(env)) return 'A Wave is already under way';
  if (moveState(env)) return 'Finish moving the current stack first';
  const ps = a.units.map((u) => env.state.pieces[u]);
  if (ps.some((p) => !p) || new Set(a.units).size !== a.units.length) return 'Unknown or repeated units';
  for (const p of ps) {
    const why = cwUnitIllegal(env, side, p!.id);
    if (why) return why;
  }
  for (const u of a.units) {
    const apart = ridersOf(env, horseOf(env, u)!).find((x) => !a.units.includes(x));
    if (apart) return `${u} and ${apart} Ride one Horse counter: they take part in the Wave together or not at all (ASLRB A13.32)`;
  }
  const l = env.state.pieces[a.leader];
  if (!l || !a.units.includes(a.leader) || !isLeaderPiece(env, l)) return 'A leader of the chain takes part in the Cavalry Wave (ASLRB A13.62)';
  const units = ps as Piece[];
  const hexes = [...new Set(units.map((p) => (p.loc as { hex: HexId }).hex))].sort();
  if (hexes.length < 3) return `A Wave chain is three or more hexes; this one is ${hexes.length} (ASLRB A25.23)`;
  const thin = hexes.find((h) => units.filter((p) => (p.loc as { hex: HexId }).hex === h).reduce((n, p) => n + size(env, p), 0) < 2);
  if (thin) return `Each hex of the chain holds at least one squad-equivalent of Cavalry; ${thin} does not (ASLRB A13.62)`;
  const mmcs = units.filter((p) => !!mmc(env, p)).length;
  if (mmcs < hexes.length) return `${mmcs} MMC in ${hexes.length} hexes: an average of at least one MMC per hex is needed (ASLRB A13.62)`;
  if (!chainedLocs(env, [...new Set(units.map((p) => locOf(env.state, p)!))])) return 'The participating units must form one chain of ADJACENT Locations (ASLRB A25.23)';
  if (!map(env).hex(hexOfLoc(a.target)) || !enemySeenAt(env, a.target, side).length) return 'The target is a Location holding an enemy unit (ASLRB A25.23)';
  const seers = reaching(env, units, a.target);
  if (!seers.length) return `No unit of the chain is within ${CW_REACH} MF of and has a LOS to the target (ASLRB A13.62)`;
  if (!a.chargers.length) return 'At least one participating unit must Charge an enemy unit: name the Charging units (ASLRB A13.62)';
  for (const c of a.chargers) {
    if (!a.units.includes(c)) return `${c} is not in the Wave`;
    if (!seers.some((p) => p.id === c) && !firerLos(env, locOfUnit(env, c)!, { target: a.target }).clear) return `${c} has no LOS to the target: it may not Charge it (ASLRB A13.6)`;
  }
  const terrain = chargeTerrainIllegal(env, a.target);
  if (terrain) return terrain;
  if (!knownEnemyAt(env, a.target, side).length) return 'A Charge is declared against a Known-enemy-occupied Location (ASLRB A13.6)';
  if (!a.grain) return null;
  if (!parseGrain(a.grain) || !hwGrainsFrom(env, seers, a.target).includes(a.grain))
    return 'That is not a Hex Grain (or alternate Hex Grain) through the target as close as possible to a unit of the chain within 16 MF that sees it, oriented toward and beyond the target (ASLRB A13.62, A25.231)';
  return null;
}

/**
 * The canonical declarations (for `legal()` and the computer opponent): for each mounted leader able to take part, the
 * chain of every unit able to take part in the hexes connected to his, toward each enemy Location, with each grain, every
 * unit with a LOS to the target Charging.
 */
export function cwCandidates(env: QueryEnv, side: SideId): CwDeclaration[] {
  if (env.state.phase !== 'MPh' || env.state.attacker !== side || cavalryWaveState(env) || humanWaveState(env) || moveState(env)) return [];
  const mounted = Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && p.tags[CAV_HORSE] !== undefined);
  if (!mounted.some((p) => isLeaderPiece(env, p))) return [];
  const able = mounted.filter((p) => (mmc(env, p) || isLeaderPiece(env, p)) && !cwUnitIllegal(env, side, p.id)).sort(byId);
  const byHex = new Map<HexId, Piece[]>();
  for (const p of able) byHex.set((p.loc as { hex: HexId }).hex, [...(byHex.get((p.loc as { hex: HexId }).hex) ?? []), p]);
  const out: CwDeclaration[] = [];
  const done = new Set<string>();
  for (const l of able.filter((p) => isLeaderPiece(env, p))) {
    const start = (l.loc as { hex: HexId }).hex;
    const seen = new Set<HexId>([start]);
    const queue = [start];
    while (queue.length) {
      const h = queue.shift()!;
      for (const n of map(env).neighbors(h)) if (byHex.has(n) && !seen.has(n)) (seen.add(n), queue.push(n));
    }
    if (seen.size < 3) continue;
    const units = [...seen].flatMap((h) => byHex.get(h)!).map((p) => p.id).sort();
    const key = units.join(',');
    if (done.has(key)) continue;
    done.add(key);
    for (const target of enemyLocations(env, side)) {
      if (!isGroundLoc(target)) continue;
      const chargers = units.filter((u) => firerLos(env, locOfUnit(env, u)!, { target }).clear);
      const d = { leader: l.id, units, target, grain: '', chargers };
      if (cwDeclareIllegal(env, side, d)) continue;
      const seers = reaching(env, units.map((u) => pieceOf(env, u)), target);
      for (const grain of hwGrainsFrom(env, seers, target)) out.push({ ...d, grain });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the Impulses

const remainingMf = (st: CavalryWaveState, unit: PieceId) => (st.allowance[unit] ?? 0) - (st.spent[unit] ?? 0);
const unitMove = (env: QueryEnv, st: CavalryWaveState, unit: PieceId) => impulseUnitMove(st, unit, hexOf(env.state, pieceOf(env, unit))!);

export interface CwOption {
  kind: 'forward' | 'side';
  to: LocId;
  cost: number;
  enemy?: true;
  range?: true;
}
export interface CwChoice {
  options: CwOption[];
  forced: boolean;
  why: string | null;
  refused: Record<LocId, string>;
}

/** Why a unit of the Wave may not enter `to` this Impulse, with its MF. */
function entryRefusal(env: QueryEnv, st: CavalryWaveState, unit: PieceId, to: LocId): { why: string | null; cost: number } {
  const p = pieceOf(env, unit);
  const here = locOf(env.state, p)!;
  for (const was of st.left[unit] ?? []) {
    if (was === to) return { why: `${unit} left ${to} earlier this MPh (ASLRB A25.2322)`, cost: 0 };
    if (adjacentLocs(env, was).includes(to)) return { why: `${to} is ADJACENT to ${was}, which ${unit} left earlier this MPh (ASLRB A25.2322)`, cost: 0 };
  }
  if (p.tags[HW_RANGE_TAG] === true && hwGrainRange(env, st.target, st.grain, hexOfLoc(to)) > hwGrainRange(env, st.target, st.grain, hexOfLoc(here)))
    return { why: `${unit} is marked with a Range counter: it may not enter a hex farther from the Hex Grain (ASLRB A25.2321)`, cost: 0 };
  const ms = unitMove(env, st, unit);
  const refusal = moveInternals.stepRefusal(env, ms, to);
  if (refusal) return { why: refusal, cost: 0 };
  const cost = env.query('move.stepCost', { ms, to }, 1);
  if (cost > remainingMf(st, unit)) return { why: `${to} costs ${cost} MF and ${unit} has ${remainingMf(st, unit)} left (ASLRB A25.232, D14.31)`, cost };
  return { why: null, cost };
}

/** A unit's options this Impulse (A25.232, A25.233 for Cavalry), or why it has none. */
export function cwChoice(env: QueryEnv, unit: PieceId): CwChoice {
  const none = (why: string): CwChoice => ({ options: [], forced: false, why, refused: {} });
  const st = cavalryWaveState(env);
  const p = env.state.pieces[unit];
  if (!st || !p || !st.units.includes(unit)) return none(`${unit} is not in the Cavalry Wave`);
  if (st.moved.includes(unit)) return none(`${unit} has acted this Impulse`);
  if (p.loc.kind !== 'hex') return none(`${unit} is not on the map`);
  if (!isCavalry(env, unit)) return none(`${unit} is no longer mounted: it leaves the Cavalry Wave (ASLRB A13.62)`);
  if (remainingMf(st, unit) <= 0) return none(`${unit} has no MF left`);
  const side = st.side;
  const here = locOf(env.state, p)!;
  const hex = p.loc.hex;
  const { forward, side: sideHexes } = hwForwardSide(env, st.grain, hex);
  const rangeHere = hwGrainRange(env, st.target, st.grain, hex);
  const options: CwOption[] = [];
  const refused: Record<LocId, string> = {};
  for (const to of adjacentLocs(env, here).sort()) {
    const toHex = hexOfLoc(to);
    if (!isGroundLoc(to) || toHex === hex) continue;
    const kind = forward.includes(toHex) ? 'forward' : sideHexes.includes(toHex) && enemySeenAt(env, to, side).length ? 'side' : null;
    if (!kind) continue;
    const r = entryRefusal(env, st, unit, to);
    if (r.why) {
      refused[to] = r.why;
      continue;
    }
    const enemy = knownEnemyAt(env, to, side).some((e) => !isUnarmedDef(env, e) && !isDisrupted(e));
    options.push({ kind, to, cost: r.cost, ...(enemy ? { enemy: true as const } : {}), ...(hwGrainRange(env, st.target, st.grain, toHex) > rangeHere ? { range: true as const } : {}) });
  }
  // A25.233: an enterable Forward Location devoid of armed friends with an armed, Known, non-Disrupted enemy must be entered.
  const friends = (l: LocId) => Object.values(env.state.pieces).some((q) => q.side === side && q.loc.kind === 'hex' && locOf(env.state, q) === l && (!!mmc(env, q) || !!smc(env, q)) && !isUnarmedDef(env, q));
  const must = options.some((o) => o.kind === 'forward' && o.enemy && !friends(o.to));
  const kept = must ? options.filter((o) => knownEnemyAt(env, o.to, side).length > 0) : options;
  if (!kept.length) {
    const reasons = [...new Set(Object.values(refused))];
    return { options: [], forced: false, why: `${unit} stays in ${here}: ${reasons.length ? `no Forward Location it may enter: ${reasons.join('; ')}` : 'no Forward Location to enter (ASLRB A25.2311, A25.2322)'}`, refused };
  }
  return { options: kept, forced: must, why: null, refused };
}

/** Charges of the Wave still to carry out: Chargers still in the Wave whose attack has not been made. */
const chargesLeft = (env: QueryEnv, st: CavalryWaveState) => Object.keys(st.charges).filter((u) => !st.done.includes(u) && st.units.includes(u) && env.state.pieces[u]?.loc.kind === 'hex');

/** Why `unit` may not declare a Charge at `target` in this Impulse (A13.6), or null. */
export function cwChargeIllegal(env: QueryEnv, unit: PieceId, target: LocId): string | null {
  const st = cavalryWaveState(env);
  if (!st || st.dff || st.stepping) return 'No Cavalry Wave Impulse is under way';
  if (!st.units.includes(unit) || st.moved.includes(unit)) return `${unit} is not a Wave unit still to act this Impulse`;
  if (st.charges[unit] && !st.done.includes(unit)) return `${unit} has a Charge declared already (ASLRB A13.6)`;
  const p = pieceOf(env, unit);
  if (p.loc.kind !== 'hex') return `${unit} is not on the map`;
  if (!isGroundLoc(target) || !knownEnemyAt(env, target, st.side).length) return 'A Charge is declared against a Known-enemy-occupied Location (ASLRB A13.6)';
  if (map(env).distance(p.loc.hex, hexOfLoc(target)) < 3) return 'A Charge is declared at a range of three hexes or more (ASLRB A13.6)';
  if (!firerLos(env, locOf(env.state, p)!, { target }).clear) return 'A Charge is declared against a Location in LOS (ASLRB A13.6)';
  return chargeTerrainIllegal(env, target);
}

/** Every Charge a pending unit may declare now. */
function chargeOptions(env: QueryEnv): { unit: PieceId; target: LocId }[] {
  const st = cavalryWaveState(env);
  if (!st || st.dff || st.stepping) return [];
  const targets = enemyLocations(env, st.side).filter(isGroundLoc);
  return st.units.filter((u) => !st.moved.includes(u) && cwRiderGroup(env, st, u)[0] === u).flatMap((unit) => targets.filter((t) => !cwChargeIllegal(env, unit, t)).map((target) => ({ unit, target })));
}

/** Why a Wave unit may not take that step now, or null. */
export function cwStepIllegal(env: QueryEnv, a: { unit: PieceId; to: LocId; kind: string }): string | null {
  const st = cavalryWaveState(env);
  if (!st) return 'No Cavalry Wave is under way';
  if (st.dff) return 'The DEFENDER is firing at the end of the Impulse';
  if (st.stepping) return 'A step is being made';
  // A13.62: the Wave may not run out with no Charge made while one may still be declared.
  if (!chargesLeft(env, st).length && !st.done.some((u) => st.charges[u]) && chargeOptions(env).length)
    return 'At least one unit of the Cavalry Wave must Charge: declare a Charge first (ASLRB A13.62)';
  const head = cwRiderGroup(env, st, a.unit)[0]!;
  if (head !== a.unit) return `${a.unit} Rides one Horse counter with ${head}: they move as one, by ${head}'s step (ASLRB A13.32)`;
  const c = cwChoice(env, a.unit);
  if (c.options.some((o) => o.to === a.to && o.kind === a.kind)) return null;
  if (c.refused[a.to]) return c.refused[a.to]!;
  if (c.why) return c.why;
  if (c.forced) return `${a.unit} must enter a Location holding a Known enemy unit: ${c.options.map((o) => o.to).join(', ')} (ASLRB A25.233)`;
  return `${a.unit} may not do that this Impulse: ${c.options.map((o) => `${o.kind} ${o.to}`).join(', ')} (ASLRB A25.232)`;
}

/** The units still to act this Impulse. */
export function cwPending(env: QueryEnv): PieceId[] {
  const st = cavalryWaveState(env);
  if (!st || st.dff || st.stepping) return [];
  return st.units.filter((u) => !st.moved.includes(u) && cwChoice(env, u).options.length > 0);
}

export function cwWindowState(env: QueryEnv, loc: LocId): MoveState | null {
  const st = cavalryWaveState(env);
  if (!st) return null;
  const units = st.units.filter((u) => locOfUnit(env, u) === loc);
  if (!units.length) return null;
  const mf = Math.max(1, ...st.units.filter((u) => env.state.pieces[u]?.loc.kind === 'hex').map((u) => (st.spent[u] ?? 0) - (st.startSpent[u] ?? 0)));
  const hex = hexOfLoc(loc);
  const entrants = units.filter((u) => st.entered[u] !== undefined);
  const ms = impulseUnitMove(st, units[0]!, hex);
  return {
    ...ms,
    units,
    started: units,
    allowance: Object.fromEntries(units.map((u) => [u, st.allowance[u] ?? 0])),
    spent: Object.fromEntries(units.map((u) => [u, st.spent[u] ?? 0])),
    ...(st.dffFired?.[loc] ? { firedHere: st.dffFired[loc] } : {}),
    mfHere: mf,
    hexesEntered: 1,
    halted: true,
    ending: true,
    ...(entrants.length ? { trail: [{ hex, mp: mf }] } : {}),
    stack: `cw${st.wave}.${st.impulse}.${loc}`,
  };
}

export function cwWindowsPending(env: QueryEnv): LocId[] {
  return impulseWindowsPending(env, DRIVER, (ms) => moveLoc(ms) ?? undefined);
}
/** The Locations the DEFENDER may still turn to at a Cavalry Wave Impulse's end, besides the one asked now (D14.32). */
export function cwWindowsOpen(env: QueryEnv): LocId[] {
  const st = cavalryWaveState(env);
  if (!st?.dff) return [];
  return cwWindowsPending(env).filter((loc) => !st.dffFired?.[loc] && !cwWindowIllegal(env, loc));
}
function cwWindowIllegal(env: QueryEnv, loc: LocId): string | null {
  if (!cavalryWaveState(env)?.dff) return 'No Cavalry Wave Impulse is over';
  const ms = moveState(env);
  if (ms && moveLoc(ms) === loc) return 'That Location is the one being fired at';
  const pending = cwWindowsPending(env);
  if (!pending.includes(loc)) return 'No Wave unit there is still to be fired at this Impulse';
  const due = (l: LocId) => { const w = cwWindowState(env, l); return !!w && !cavalryWaveState(env)!.dffFired?.[l] && mandatoryTpbfDue(env, w); };
  const tpbf = due(loc) ? undefined : pending.find(due);
  if (tpbf) return `The mandatory TPBF at ${tpbf} comes first (ASLRB A8.312)`;
  return null;
}

const DRIVER: ImpulseDriver<CavalryWaveState> = {
  oneStack: true,
  get: (env) => cavalryWaveState(env),
  set: (ctx, st) => setState(ctx, st),
  where: (env, unit) => locOfUnit(env, unit),
  windowState: (env, loc) => cwWindowState(env, loc),
  openWindow(ctx) {
    const st = cavalryWaveState(ctx)!;
    const ms = moveState(ctx)!;
    const loc = moveLoc(ms)!;
    const again = !!st.dffFired?.[loc];
    if (!again && ms.units.some((u) => st.entered[u] !== undefined)) {
      const hidden = [...hiddenGunsAt(ctx, hexOfLoc(loc), st.side), ...hiddenUnitsAt(ctx, hexOfLoc(loc), st.side)].filter((p) => locOf(ctx.state, p) === loc);
      if (hidden.length) revealHex(ctx, hexOfLoc(loc), st.side, 'entered', loc);
      heldMineEntry(ctx, hexOfLoc(loc), ms.units.filter((u) => st.entered[u] !== undefined).map((u) => ({ unit: u, from: st.entered[u]! })));
    }
    if (!moveState(ctx)) {
      moveInternals.reAskMover(ctx);
      return;
    }
    // The Chargers that entered their target this Impulse attack after this window's Defensive First Fire (A13.6).
    if (!again) {
      const chargers = ms.units.filter((u) => st.entered[u] !== undefined && st.charges[u] === loc && !st.done.includes(u));
      if (chargers.length) chargeEntered(ctx, chargers, loc);
    }
    moveInternals.afterMfExpenditure(ctx);
  },
  impulseEnded: (ctx, st, mf) => ctx.emit('asl.cavalryWave.impulseEnded', { impulse: st.impulse, mf, units: st.units }),
  next: (ctx) => startImpulse(ctx),
};

function startImpulse(ctx: Ctx) {
  const st = cavalryWaveState(ctx);
  if (!st) return;
  const keep: PieceId[] = [];
  for (const u of st.units) {
    const p = ctx.state.pieces[u];
    const loc = p && p.loc.kind === 'hex' ? locOf(ctx.state, p)! : null;
    const charging = !!st.charges[u];
    const why = !p || !loc
      ? 'eliminated'
      : !isCavalry(ctx, u)
        ? 'no longer mounted'
        : isBroken(p)
          ? 'broken'
          : (st.spent[u] ?? 0) >= (st.allowance[u] ?? 0)
            ? 'out of MF'
            : isPinned(p)
              ? 'pinned'
              // "Each Charging unit need not end its MPh upon entering an enemy-occupied hex" (A13.62).
              : !charging && knownEnemyAt(ctx, loc, st.side).some((e) => !isUnarmedDef(ctx, e))
                ? 'in a Location with an armed, Known enemy unit'
                : isGuard(ctx, u)
                  ? 'a Guard'
                  : null;
    if (why) {
      ctx.emit('asl.cavalryWave.out', { unit: u, why });
      if (p && p.loc.kind === 'hex') setTags(ctx, u, { [CW_TAG]: 'ended', [T.moved]: true });
      continue;
    }
    keep.push(u);
  }
  const next: CavalryWaveState = { ...st, units: keep, impulse: st.impulse + 1, moved: [], startSpent: Object.fromEntries(keep.map((u) => [u, st.spent[u] ?? 0])), dff: undefined, stepping: false, entered: {} };
  setState(ctx, next);
  const choices = keep.map((u) => [u, cwChoice(ctx, u)] as const);
  if (!choices.some(([, c]) => c.options.length > 0)) {
    endWave(ctx, keep.length ? 'no unit of the Wave can enter a new Location' : 'no unit of the Wave is left');
    return;
  }
  const stuck = choices.filter(([, c]) => c.options.length === 0);
  for (const [u, c] of stuck) if (!st.stays.includes(u)) ctx.emit('asl.cavalryWave.stays', { unit: u, why: c.why ?? '' });
  setState(ctx, { ...next, moved: stuck.map(([u]) => u), stays: stuck.map(([u]) => u) });
  ctx.emit('asl.cavalryWave.impulse', { impulse: next.impulse, units: keep });
  impulseReAsk(ctx);
}

function afterUnitAction(ctx: Ctx) {
  const st = cavalryWaveState(ctx);
  if (!st) return;
  if (st.units.some((u) => !st.moved.includes(u) && cwChoice(ctx, u).options.length > 0)) {
    impulseReAsk(ctx);
    return;
  }
  const late = st.units.filter((u) => !st.moved.includes(u));
  if (late.length) setState(ctx, { ...st, moved: [...st.moved, ...late] });
  const places = [...new Set(st.units.map((u) => locOfUnit(ctx, u)).filter((l): l is LocId => !!l))].sort();
  const due = (l: LocId) => { const w = cwWindowState(ctx, l); return !!w && mandatoryTpbfDue(ctx, w); };
  impulseEnd(ctx, DRIVER, [...places.filter(due), ...places.filter((l) => !due(l))]);
}

function endWave(ctx: Ctx, why: string) {
  const st = cavalryWaveState(ctx);
  if (!st) return;
  for (const u of st.units) if (ctx.state.pieces[u]?.loc.kind === 'hex') setTags(ctx, u, { [CW_TAG]: 'ended', [T.moved]: true });
  ctx.emit('asl.cavalryWave.ended', { side: st.side, why });
  setState(ctx, null);
  if (moveState(ctx)) ctx.emit('sk1.move.state', { state: null });
  impulseReAsk(ctx);
}

function step(ctx: Ctx, a: { unit: PieceId; to: LocId; kind: 'forward' | 'side' }) {
  const st = cavalryWaveState(ctx)!;
  const c = cwChoice(ctx, a.unit);
  const opt = c.options.find((o) => o.to === a.to && o.kind === a.kind)!;
  const p = pieceOf(ctx, a.unit);
  const from = locOf(ctx.state, p)!;
  const fromHex = hexOfLoc(from);
  const before = hwGrainRange(ctx, st.target, st.grain, fromHex);
  // The Riders of one Horse counter take the step as one stack (A13.1, A13.32): the Horse beneath them goes with them all.
  const group = cwRiderGroup(ctx, st, a.unit).filter((u) => !st.moved.includes(u) && locOfUnit(ctx, u) === from);
  const mates = group.filter((u) => u !== a.unit);
  const one = unitMove(ctx, st, a.unit);
  const ms: MoveState = mates.length
    ? { ...one, units: group, started: group, allowance: Object.fromEntries(group.map((u) => [u, st.allowance[u] ?? 0])), spent: Object.fromEntries(group.map((u) => [u, st.spent[u] ?? 0])) }
    : one;
  impulseEnter(ctx, DRIVER, a.unit, from, ms, a.to, opt.cost, () =>
    ctx.emit('asl.cavalryWave.step', { unit: a.unit, from, to: a.to, kind: a.kind, impulse: st.impulse, cost: opt.cost, ...(mates.length ? { with: mates } : {}), ...(c.forced ? { forced: true } : {}) }),
  );
  if (mates.length) {
    // impulseEnter booked the step for `a.unit`; its Horse-mates acted with it, spending the same MF.
    const cur = cavalryWaveState(ctx)!;
    const after = moveState(ctx);
    setState(ctx, {
      ...cur,
      moved: [...new Set([...cur.moved, ...mates])],
      left: { ...cur.left, ...Object.fromEntries(mates.map((u) => [u, [...(cur.left[u] ?? []), from]])) },
      spent: { ...cur.spent, ...Object.fromEntries(mates.map((u) => [u, after?.spent[u] ?? (st.spent[u] ?? 0) + opt.cost])) },
    });
  }
  for (const u of group) {
    const now = ctx.state.pieces[u];
    if (!now || now.loc.kind !== 'hex' || locOf(ctx.state, now) !== a.to) continue;
    const cur = cavalryWaveState(ctx)!;
    setState(ctx, { ...cur, entered: { ...cur.entered, [u]: fromHex } });
    const after = hwGrainRange(ctx, st.target, st.grain, now.loc.hex);
    if (after > before && now.tags[HW_RANGE_TAG] === undefined) setTags(ctx, u, { [HW_RANGE_TAG]: true });
    else if (after < before && now.tags[HW_RANGE_TAG] !== undefined) setTags(ctx, u, { [HW_RANGE_TAG]: null });
  }
  if (moveState(ctx)) ctx.emit('sk1.move.state', { state: null });
  afterUnitAction(ctx);
}

/** A step of a Charger (with its Horse-mates) into its own target (the Wave's `stepCost` and entry rules read it). */
const chargerEntry = (env: QueryEnv, ms: MoveState, to: LocId): boolean => {
  const st = cavalryWaveState(env);
  // One Charger, or the Riders of one Horse counter, every one Charging `to`.
  return !!st && ms.units.length > 0 && ms.units.every((u) => st.units.includes(u) && st.charges[u] === to && !st.done.includes(u)) && new Set(ms.units.map((u) => horseOf(env, u) ?? u)).size === 1;
};
const cwStack = (env: QueryEnv, ms: MoveState) => {
  const st = cavalryWaveState(env);
  return !!st && ms.units.length > 0 && ms.units.every((u) => st.units.includes(u));
};

export const aslCavalryWaveModule: RuleModule = {
  id: CAVALRY_WAVE,
  ref: 'ASLRB A13.62, A25.23-A25.234, D14.3-D14.32',
  summary: 'The Cavalry Wave: a declared chain of Galloping Cavalry moves by Impulses along a Hex Grain, at least one unit Charging; First Fire at each Impulse’s end.',
  requires: ['asl.cavalry', 'asl.cavalryCharge', 'asl.humanWave', 'asl.tpbf'],
  install(r) {
    r.event<{ state: CavalryWaveState | null }>({
      type: 'asl.cavalryWave.state',
      apply(d, p) {
        if (p.state) d.ext[CAVALRY_WAVE] = p.state;
        else delete d.ext[CAVALRY_WAVE];
      },
    });
    for (const type of ['asl.cavalryWave.declared', 'asl.cavalryWave.impulse', 'asl.cavalryWave.impulseEnded', 'asl.cavalryWave.step', 'asl.cavalryWave.stays', 'asl.cavalryWave.out', 'asl.cavalryWave.ended', 'asl.cavalryWave.charge']) r.event({ type, apply() {} });
    r.contribute({ id: 'asl.cw.acting', query: 'view.acting', ref: 'ASLRB A25.23, A12.16', apply: (v, _c, env) => [...v, ...(cavalryWaveState(env)?.units ?? [])] });
    r.contribute({ id: 'asl.cw.no-other-move', query: 'move.cannotStart', ref: 'ASLRB A13.62, A25.232', apply: (v, _c, env) => v ?? (cavalryWaveState(env) ? 'A Cavalry Wave is under way: its units move by Impulse; finish it first (ASLRB A13.62, A25.232)' : null) });
    r.contribute({ id: 'asl.cw.no-end', query: 'phase.endBlocked', when: (_c, env) => !!cavalryWaveState(env) && env.state.phase === 'MPh', apply: (v) => v ?? 'A Cavalry Wave is under way (ASLRB A13.62)' });
    // D14.32: First Fire, Residual FP, minefields and HIP entries wait for the Impulse's end.
    r.contribute({ id: 'asl.cw.hold-dff', query: 'move.firstFireAvailable', layer: 1000, when: (_c, env) => !!cavalryWaveState(env)?.stepping, apply: () => false });
    r.contribute({
      id: 'asl.cw.hold-residual',
      query: 'move.residualHeld',
      ref: 'ASLRB D14.32',
      apply: (v, { ms }, env) => {
        const st = cavalryWaveState(env);
        const loc = moveLoc(ms);
        return v || !!st?.stepping || (!!st?.dff && !!ms.halted && !!loc && !!st.dffFired?.[loc]);
      },
    });
    r.contribute({ id: 'asl.cw.hold-mines', query: 'mines.entryHeld', ref: 'ASLRB D14.32', apply: (v, _c, env) => v || !!cavalryWaveState(env)?.stepping });
    r.contribute({ id: 'asl.cw.hold-hip', query: 'hip.entryHeld', ref: 'ASLRB A12.15, D14.32', apply: (v, { ms }, env) => v || (!!cavalryWaveState(env)?.stepping && !ms.vehicle && cwStack(env, ms)) });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE, (next) => (ctx) => (cavalryWaveState(ctx)?.stepping ? false : next!(ctx)));
    r.contribute({ id: 'asl.cw.revealsHeld', query: 'impulse.revealsHeld', ref: 'D14.32', apply: (v, _c, env) => v || (!!cavalryWaveState(env) && !cavalryWaveState(env)!.dff) });
    // A13.35, A13.6: a Charger enters its target, for the Charge's +3 MF, not across a hedge.
    r.contribute({ id: 'asl.cw.chargeEntry', query: 'move.enemyEntryAllowed', layer: Layer.Clamp + 1, ref: 'ASLRB A13.35, A13.62', apply: (v, { ms, to }, env) => v || chargerEntry(env, ms, to) });
    r.contribute({ id: 'asl.cw.chargeCost', query: 'move.stepCost', ref: 'ASLRB A13.6', label: '+3 MF Charge (ASLRB A13.6)', when: ({ ms, to }, env) => !chargeOf(env) && chargerEntry(env, ms, to), apply: (v) => v + 3 });
    r.contribute({
      id: 'asl.cw.chargeHedge',
      query: 'move.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.6',
      apply: (v, { ms, to }, env) => v ?? (chargerEntry(env, ms, to) && ms.hex && hexsideKindBetween(env, ms.hex, hexOfLoc(to)) === 'hedge' ? 'Cavalry may not Charge across a hedge (ASLRB A13.6, Terrain Chart note C)' : null),
    });
    r.contribute({ id: 'asl.cw.paatc', query: 'paatc.exempt', ref: 'ASLRB A25.23, A13.62', apply: (v, { unit }, env) => v || env.state.pieces[unit]?.tags[CW_TAG] === 'active' });
    // A Charge attack made: that Charge is done.
    r.on<{ units: PieceId[]; target: LocId; attacked: boolean }>({
      id: 'asl.cw.chargeDone',
      event: 'asl.cav.charge.attack',
      handler(ctx, e) {
        const st = cavalryWaveState(ctx);
        if (!st) return;
        const done = Object.keys(st.charges).filter((u) => st.charges[u] === e.payload.target && e.payload.units.includes(u));
        if (done.length) setState(ctx, { ...st, done: [...new Set([...st.done, ...done])].sort() });
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.cw.cleanup',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        if (cavalryWaveState(ctx)) setState(ctx, null);
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CW_TAG] !== undefined) setTags(ctx, p.id, { [CW_TAG]: null });
      },
    });

    r.action<CavalryWaveAction & { type: 'cw.declare' }>({
      type: 'cw.declare',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => cwCandidates(env, env.state.attacker).map((d) => ({ type: 'cw.declare' as const, ...d })),
      validate: (env, a) => cwDeclareIllegal(env, a.side, a),
      resolve(ctx, a) {
        const units = [...a.units].sort();
        for (const h of [...new Set(units.map((u) => horseOf(ctx, u)!))].sort()) if (typeof pieceOf(ctx, h).tags['cavGallop'] !== 'number') declareGallop(ctx, h);
        const allowance: Record<PieceId, number> = {};
        for (const u of units) {
          allowance[u] = horseAllotment(ctx, horseOf(ctx, u)!);
          setTags(ctx, u, { [CW_TAG]: 'active' });
        }
        // The Riders of a Charger's Horse counter enter its target with it: they Charge too (A13.32, A13.6).
        const chargers = [...new Set(a.chargers.flatMap((u) => ridersOf(ctx, horseOf(ctx, u)!)))].sort();
        for (const u of chargers) setTags(ctx, u, { [CHARGED]: true });
        if (concealmentActive(ctx)) dropConcealment(ctx, units, 'humanWave');
        setState(ctx, {
          side: a.side,
          leader: a.leader,
          target: a.target,
          grain: a.grain,
          units,
          allowance,
          spent: Object.fromEntries(units.map((u) => [u, 0])),
          left: {},
          impulse: 0,
          moved: [],
          startSpent: {},
          wave: `${ctx.state.turn}.${a.leader}`,
          entered: {},
          stays: [],
          charges: Object.fromEntries(chargers.map((u) => [u, a.target])),
          done: [],
        });
        ctx.emit('asl.cavalryWave.declared', { side: a.side, leader: a.leader, units, target: a.target, grain: a.grain, chargers, hexes: [...new Set(units.map((u) => hexOf(ctx.state, pieceOf(ctx, u))!))].sort() });
        startImpulse(ctx);
      },
    });
    r.action<CavalryWaveAction & { type: 'cw.step' }>({
      type: 'cw.step',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const st = cavalryWaveState(env);
        if (!st || st.dff || st.stepping) return [];
        return st.units.filter((u) => !st.moved.includes(u) && cwRiderGroup(env, st, u)[0] === u).flatMap((unit) => cwChoice(env, unit).options.map((o) => ({ type: 'cw.step' as const, unit, to: o.to, kind: o.kind }))).filter((a) => !cwStepIllegal(env, a));
      },
      validate: (env, a) => cwStepIllegal(env, a),
      resolve: (ctx, a) => step(ctx, a),
    });
    r.action<CavalryWaveAction & { type: 'cw.charge' }>({
      type: 'cw.charge',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => chargeOptions(env).map((o) => ({ type: 'cw.charge' as const, ...o })),
      validate: (env, a) => cwChargeIllegal(env, a.unit, a.target),
      resolve(ctx, a) {
        const st = cavalryWaveState(ctx)!;
        const group = cwRiderGroup(ctx, st, a.unit);
        for (const u of group) setTags(ctx, u, { [CHARGED]: true });
        setState(ctx, { ...st, charges: { ...st.charges, ...Object.fromEntries(group.map((u) => [u, a.target])) }, done: st.done.filter((u) => !group.includes(u)) });
        ctx.emit('asl.cavalryWave.charge', { unit: a.unit, target: a.target, ...(group.length > 1 ? { with: group.filter((u) => u !== a.unit) } : {}) });
        impulseReAsk(ctx);
      },
    });
    r.action<CavalryWaveAction & { type: 'cw.window' }>({
      type: 'cw.window',
      decisionKinds: [FIRST_FIRE],
      legal(env) {
        const st = cavalryWaveState(env);
        const ms = moveState(env);
        if (!st?.dff || !ms) return [];
        const here = moveLoc(ms);
        if (!here || st.dffFired?.[here]) return [];
        return cwWindowsPending(env).filter((loc) => !st.dffFired?.[loc] && !cwWindowIllegal(env, loc)).map((loc) => ({ type: 'cw.window' as const, loc }));
      },
      validate: (env, a) => cwWindowIllegal(env, a.loc),
      resolve: (ctx, a) => impulseSwitchWindow(ctx, DRIVER, a.loc, moveLoc(moveState(ctx)!)!),
    });
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      impulseRecordWindow(ctx, DRIVER);
      return next ? next(ctx) : false;
    });
    r.on<{ decision: { kind: string; id: string } }>({
      id: 'asl.cw.next-window',
      event: 'decision.pushed',
      handler: (ctx, ev) => void impulseWindowAsked(ctx, DRIVER, ev.payload.decision),
    });
  },
};
