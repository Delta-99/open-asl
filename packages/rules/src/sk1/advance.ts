declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why these units may not advance into `to` beyond the base rules, or null (PTO: a CX unit into bamboo). */
    'advance.illegal': { ctx: { units: PieceId[]; to: LocId; side: SideId; beneath?: boolean }; value: string | null };
    /** Full ASL: further advances a module offers (beneath an entrenchment, ASLRB B27.44; into or out of one within the hex, A4.7); none in the Starter Kit. */
    'advance.variants': { ctx: { side: SideId; units: PieceId[]; to: LocId }; value: { type: 'advance'; units: PieceId[]; to: LocId; beneath: boolean }[] };
    /**
     * Why these units may not advance off the map into offboard hex `to` (ASLRB A2.6: units leave the mapboard "using
     * normal MPh/APh capabilities"; SK4 3.3: only Good Order units exiting as part of the VC). The scenario rules answer.
     */
    'advance.exitIllegal': { ctx: { units: PieceId[]; to: HexId; side: SideId }; value: string | null };
    /**
     * Whether an offboard unit due to enter this Player Turn may stay off and enter later: the card's "on or after" entry.
     * Full ASL: a DD tank or unarmored amphibian always may (ASLRB D16.8).
     */
    'entry.mayEnterLater': { ctx: { unit: PieceId }; value: boolean };
    /** Why a unit may not advance in the APh (SK2: manhandlers, Gun possessors), or null. */
    'unit.cannotAdvance': { ctx: { unit: PieceId }; value: string | null };
    /**
     * The MF an advance of `units` into `to` costs `unit` (`cost`: what entering it would cost in the MPh). Full ASL adds
     * the overstacking MF (ASLRB A5.11); unchanged in the Starter Kit.
     */
    /** Whether advancing into `to` meets an enemy unit elsewhere in its ASL Location (full ASL: Crest status, B20.9); false by default. */
    'advance.enemyThere': { ctx: { to: LocId; side: SideId }; value: boolean };
    'advance.cost': { ctx: { unit: PieceId; units: PieceId[]; to: LocId; cost: number }; value: number };
    /**
     * Whether an advance into `to` costing `cost` makes `unit` (with `mf` MF) CX, or is refused to it when already CX: in
     * the Starter Kit when it takes all its MF (SK1 3.7); full ASL also at four MF (ASLRB A4.72).
     */
    'advance.cx': { ctx: { unit: PieceId; units: PieceId[]; to: LocId; cost: number; mf: number }; value: boolean };
    /**
     * Whether a CX `unit` may still advance into `to` where `advance.cx` would make it CX: never in the Starter Kit; full ASL
     * into a deep stream (ASLRB A4.72 EXC: B20.43).
     */
    'advance.cxAllowed': { ctx: { unit: PieceId; to: LocId }; value: boolean };
    /** Whether an advance costing `cost` pins `unit` (with `mf` MF): never in the Starter Kit; full ASL an Encircled unit's beyond its MF (ASLRB A7.7, A4.134). */
    'advance.pins': { ctx: { unit: PieceId; units: PieceId[]; to: LocId; cost: number; mf: number }; value: boolean };
  }
}

import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, hexOf, otherSide, personnelAt, ruleRef, statics, unitsAt, vehiclesAt } from '../common/pieces';
import { LEVEL_CHANGE_MF, adjacentLocs, hexOfLoc, isGroundLoc, locExists, locKey, locOf, locationAt, type LocId } from '../common/location';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { T, actionIllegal, isCx, isGoodOrder, isPinned, mmc, pieceOf, restack, setTags, smc, squadEquivalents } from './status';
import { entryHexesOf, notEntryHex, ppCarried, stackCap } from './movement';
import { inPlay } from './terrain';
import { P as MP, type UnitFn } from './morale';

/** `to`: the ADJACENT Location advanced into (ASLRB A4.7, A.8; a hex id at ground level). */
export type AdvanceAction = Action & { units: PieceId[]; to: LocId; /** Full ASL: beneath the entrenchment of `to` (ASLRB B27.44), or, with `to` the stack's own Location, into (true) or out of (false) its entrenchment (A4.7). */ beneath?: boolean };

export const AP = {
  /** (ctx, action) => void: move the advancing units (the vehicle rules put the PAATC in front). */
  enter: 'sk1.advance.enter',
  /** (ctx, units, to) => void: the units advance off the map into offboard hex `to` (the scenario rules exit them). */
  exit: 'sk1.advance.exit',
  /**
   * (ctx, unit, vehicle, reason) => passed: the Pre-AFV Advance/Attack Task Check an MMC takes before
   * advancing into, placing a DC on, or Reaction Firing at an enemy AFV (SK4 3.7). Always passes
   * until the vehicle rules are installed (there are no AFV to check for without them).
   */
  paatc: 'sk1.paatc',
} as const;
export type AdvanceEnterFn = (ctx: Ctx, a: AdvanceAction) => void;
export type AdvanceExitFn = (ctx: Ctx, units: PieceId[], to: HexId) => void;

/** The offboard hexes beyond an edge hex: where a unit standing in it would leave the map. */
const offboardBeyond = (env: QueryEnv, hex: HexId): HexId[] => {
  const map = statics(env).map;
  return map.offboard('N,E,S,W').filter((o) => map.offboardNeighbors(o.id).onboard.includes(hex)).map((o) => o.id);
};
export type PaatcFn = (ctx: Ctx, unit: PieceId, vehicle: PieceId, reason: 'advance' | 'dc' | 'reactionFire') => boolean;

function advanceIllegal(env: QueryEnv, a: { units: PieceId[]; to: LocId; side: string; beneath?: boolean }): string | null {
  if (env.state.phase !== 'APh') return 'Not the Advance Phase';
  if (a.units.length === 0) return 'Select units to advance';
  const map = statics(env).map;
  // Off the map from an edge hex (ASLRB A2.6): the scenario's exit rules decide.
  if (map.offboardHex(a.to) && !map.hex(a.to)) {
    for (const id of a.units) {
      const p = env.state.pieces[id];
      if (!p || p.side !== a.side || p.side !== env.state.attacker) return `${id} is not yours`;
      if (p.loc.kind !== 'hex') return `${id} is not on the map`;
      if (!offboardBeyond(env, p.loc.hex).includes(a.to)) return 'Advance is one hex';
      if (!mmc(env, p) && !smc(env, p)) return `${id} is not Infantry`;
      if (!isGoodOrder(env, p) || isPinned(p)) return `${id} must be Good Order and unpinned`;
      if (p.tags['advanced']) return `${id} already advanced`;
      const why = env.query('unit.cannotAdvance', { unit: id }, null);
      if (why) return `${id}: ${why}`;
    }
    if (new Set(a.units.map((u) => locOf(env.state, pieceOf(env, u)))).size > 1) return 'Units advancing together must start together';
    return actionIllegal(env, a.units) ?? env.query('advance.exitIllegal', { units: a.units, to: a.to, side: a.side }, 'Units may not leave the map');
  }
  if (!locExists(env, a.to)) return 'No such hex';
  const toHex = hexOfLoc(a.to);
  if (!inPlay(env, toHex)) return 'That hex is not in play';
  const froms = new Set<string>();
  for (const id of a.units) {
    const p = env.state.pieces[id];
    if (!p || p.side !== a.side || p.side !== env.state.attacker) return `${id} is not yours`;
    if (!mmc(env, p) && !smc(env, p)) return `${id} is not Infantry`;
    if (!isGoodOrder(env, p) || isPinned(p)) return `${id} must be Good Order and unpinned`;
    const why = env.query('unit.cannotAdvance', { unit: id }, null);
    if (why) return `${id}: ${why}`;
    if (p.tags['advanced']) return `${id} already advanced`;
    if (p.loc.kind === 'offboard') {
      // Units set up offboard may enter in the APh of their turn of entry (SK1 3.3).
      const edge = p.loc.edge ?? (p.tags['entryEdge'] as string | undefined);
      if (!p.loc.hex || (p.tags['entryTurn'] as number | undefined ?? Infinity) > env.state.turn) return `${id} cannot enter now`;
      if (!edge || !isGroundLoc(a.to) || !map.edge(edge).includes(a.to) || !map.offboardNeighbors(p.loc.hex).onboard.includes(a.to))
        return `${id} must enter beside its offboard hex`;
      // By the hexes the card names for its entry ("on/between Y1-GG4"), as when moving on (SK1 3.3).
      if (!entryHexesOf(env, p).includes(a.to)) return notEntryHex(env, p, a.to);
      froms.add(`off:${p.loc.hex}`);
      continue;
    }
    const h = locOf(env.state, p);
    if (!h) return `${id} is not on the map`;
    // Full ASL: within its own Location, into or out of its entrenchment, as the APh's one change of Location (ASLRB A4.7).
    if (!adjacentLocs(env, h).includes(a.to) && !(a.to === h && a.beneath !== undefined)) return 'Advance is one hex';
    froms.add(h);
  }
  if (froms.size > 1) return 'Units advancing together must start together';
  // MF check: must have the MF; advancing with all MF forces CX; CX units cannot do so.
  for (const id of a.units) {
    const p = pieceOf(env, id);
    // A SMC may possess any SW but never carry more than two PP into another hex (SK1 4.0, ASLRB A4.42), and an advance
    // carries what it possesses (SK1 3.7 EX: the squad carrying a five-PP MMG).
    if (smc(env, p) && ppCarried(env, id) > 2) return `${id}: a SMC may never carry more than 2 PP (${ruleRef(env, 'SK1 4.0', 'ASLRB A4.42')}); drop a SW first`;
    const mf = env.query('unit.mf', { unit: id, stack: a.units, doubleTime: false }, 0);
    const cost = advanceCost(env, id, a.to, a.units);
    // An advance enters a Location the unit could enter in the MPh (ASLRB A4.7): never one no MF can pay for (flooded
    // terrain, an uncrossable hexside).
    // A module's own reason (a river SSR) is the better message.
    if (!Number.isFinite(cost)) return env.query('advance.illegal', { units: a.units, to: a.to, side: a.side, ...(a.beneath !== undefined ? { beneath: a.beneath } : {}) }, null) ?? `${id} cannot enter that hex`;
    if (isCx(p) && advanceCx(env, id, a.units, a.to, cost, mf) && !env.query('advance.cxAllowed', { unit: id, to: a.to }, false)) return cost >= mf ? `${id} is CX and cannot advance into a hex costing all its MF` : `${id} is CX and cannot advance into a hex costing four MF or more (ASLRB A4.72)`;
  }
  // Stacking limits (full ASL: none but a capacity, ASLRB A5.1).
  const here = personnelAt(env, a.to, a.side).filter((p) => !a.units.includes(p.id));
  const all = [...here, ...a.units.map((u) => pieceOf(env, u))];
  const se = squadEquivalents(env, all);
  const limit = stackCap(env, a.to, a.side);
  if (!limit) return actionIllegal(env, a.units) ?? env.query('advance.illegal', { units: a.units, to: a.to, side: a.side, ...(a.beneath !== undefined ? { beneath: a.beneath } : {}) }, null);
  if (se > limit.se) return `Stacking limit: ${limit.se} squad-equivalents${limit.note ? ` (${limit.note})` : ''}`;
  if (all.filter((p) => smc(env, p)).length > limit.smc) return `Stacking limit: ${limit.smc} SMC${limit.note ? ` (${limit.note})` : ''}`;
  return actionIllegal(env, a.units) ?? env.query('advance.illegal', { units: a.units, to: a.to, side: a.side, ...(a.beneath !== undefined ? { beneath: a.beneath } : {}) }, null);
}

/**
 * (ctx, unit) => void — a unit due to enter this Player Turn has not: eliminated (SK1 3.3; ASLRB A2.5). A Campaign Game
 * keeps it off-map, Retained.
 */
export const ENTRY_MISSED = 'sk1.entry.missed';
export type EntryMissedFn = (ctx: Ctx, unit: PieceId) => void;

/** Whether an entering unit the card lets enter "on/after" its turn may still enter on a later Player Turn (ASLRB A2.5). */
export function mayEnterLater(env: QueryEnv, p: Piece): boolean {
  const setup = statics(env).scenario.forces[p.tags['force'] as number]?.setup;
  return env.query('entry.mayEnterLater', { unit: p.id }, setup?.kind === 'enter' && !!setup.orLater);
}

/** The delayed entry a unit's force may still take (`setup.delayEntry`): within its Game Turns of delay, or null. */
export function delayedEntry(env: QueryEnv, p: Piece): { turns: number; edges: string[] } | null {
  const setup = statics(env).scenario.forces[p.tags['force'] as number]?.setup;
  if (setup?.kind !== 'enter' || !setup.delayEntry) return null;
  return env.state.turn < setup.turn + setup.delayEntry.turns ? setup.delayEntry : null;
}

export const advanceModule: RuleModule = {
  id: 'sk1.advance',
  ref: 'SK1 3.7',
  summary: 'Advance Phase: one-hex advance (into enemy hexes too), CX when using all MF, SW transfer.',
  requires: ['sk1.movement', 'common.turn'],
  install(r) {
    r.procedure<PaatcFn>(AP.paatc, () => () => true);
    r.procedure<EntryMissedFn>(ENTRY_MISSED, () => (ctx, unit) => ctx.emit('piece.eliminated', { id: unit, reason: 'failed to enter' }));
    r.procedure<AdvanceEnterFn>(AP.enter, () => (ctx, a) => advanceEnter(ctx, a));
    r.procedure<AdvanceExitFn>(AP.exit, () => () => {});
    r.on<{ phase: string }>({
      id: 'sk1.advance.start',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase === 'APh') askPhaseOwner(ctx, ctx.state.attacker);
      },
    });
    r.on<{ phase: string }>({
      id: 'sk1.advance.end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'APh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags['advanced']).sort(byId)) {
          setTags(ctx, p.id, { advanced: null });
        }
        // Units due to enter that never did are eliminated (SK1 3.3; ASLRB A2.5 "must enter the mapboard on that turn"),
        // unless the card lets them enter on or after that turn: they are then due again next Player Turn.
        for (const p of Object.values(ctx.state.pieces)
          .filter((x) => x.side === ctx.state.attacker && x.loc.kind === 'offboard' && x.tags['entryTurn'] === ctx.state.turn)
          .sort(byId)) {
          if (mayEnterLater(ctx, p)) setTags(ctx, p.id, { entryTurn: ctx.state.turn + 1 });
          else if (delayedEntry(ctx, p)) {
            // A delayed entry: along the edges the card names, from an offboard setup made anew next RPh (ASLRB A2.51).
            const d = delayedEntry(ctx, p)!;
            ctx.emit('piece.moved', { id: p.id, loc: { kind: 'offboard', edge: d.edges.join(',') } });
            setTags(ctx, p.id, { entryTurn: ctx.state.turn + 1, entryEdge: d.edges.join(','), entryHexes: null });
          } else ctx.proc<EntryMissedFn>(ENTRY_MISSED)(ctx, p.id);
        }
      },
    });

    r.action<AdvanceAction>({
      type: 'advance',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'APh') return [];
        const side = env.state.attacker;
        const out: { type: 'advance'; units: PieceId[]; to: LocId }[] = [];
        // Stacks by Location; each may advance into an ADJACENT Location.
        const byHex = new Map<LocId, PieceId[]>();
        for (const p of Object.values(env.state.pieces).sort(byId)) {
          if (p.side !== side || p.loc.kind !== 'hex' || !(mmc(env, p) || smc(env, p)) || p.tags['advanced']) continue;
          if (!isGoodOrder(env, p) || isPinned(p)) continue;
          const loc = locKey(p.loc);
          byHex.set(loc, [...(byHex.get(loc) ?? []), p.id]);
        }
        // Offboard units that may still enter this turn.
        const offStacks = new Map<HexId, PieceId[]>();
        for (const p of Object.values(env.state.pieces).sort(byId)) {
          if (p.side !== side || p.loc.kind !== 'offboard' || !p.loc.hex || p.tags['advanced'] || !(mmc(env, p) || smc(env, p))) continue;
          if ((p.tags['entryTurn'] as number | undefined ?? Infinity) > env.state.turn) continue;
          offStacks.set(p.loc.hex, [...(offStacks.get(p.loc.hex) ?? []), p.id]);
        }
        const stacks: [HexId, PieceId[], HexId[]][] = [
          ...[...byHex].map(([h, ids]) => [h, ids, [...adjacentLocs(env, h), ...(isGroundLoc(h) ? offboardBeyond(env, h) : [])]] as [HexId, PieceId[], HexId[]]),
          ...[...offStacks].map(([h, ids]) => [h, ids, statics(env).map.offboardNeighbors(h).onboard] as [HexId, PieceId[], HexId[]]),
        ];
        for (const [, ids, near] of stacks) {
          for (const n of [...near].sort()) {
            for (const units of ids.length > 1 ? [ids, ...ids.map((i) => [i])] : [ids]) {
              if (!advanceIllegal(env, { units, to: n, side })) out.push({ type: 'advance', units, to: n }, ...env.query('advance.variants', { side, units, to: n }, []));
            }
          }
        }
        // Full ASL: a change of position within the stack's own Location (ASLRB A4.7), where a module offers it.
        for (const [h, ids] of byHex) for (const units of ids.length > 1 ? [ids, ...ids.map((i) => [i])] : [ids]) out.push(...env.query('advance.variants', { side, units, to: h }, []));
        // Only what `validate` accepts: a variant still pays its MF and CX (ASLRB A4.72).
        return out.filter((a) => !('beneath' in a) || !advanceIllegal(env, { ...(a as AdvanceAction), side }));
      },
      validate: (env, a) => advanceIllegal(env, a),
      resolve(ctx, a) {
        ctx.proc<AdvanceEnterFn>(AP.enter)(ctx, a);
      },
    });
  },
};

/**
 * The MF an advance into `to` costs the unit: what entering it would cost in the MPh (SK1 3.7; ASLRB A4.72 "a hex
 * requiring two MF to enter during the MPh"). Across a road hexside into a road or Woods-Road hex that is the road rate
 * (ASLRB B13.4: woods cost two MF "unless entry is made via a road hexside"); up or down the stairs of its own hex, one MF
 * (full ASL, ASLRB B23.4; never in the Starter Kit).
 */
function advanceCost(env: QueryEnv, id: PieceId, to: LocId, units: PieceId[]): number {
  const p = pieceOf(env, id);
  if (locOf(env.state, p) === to) return 0;
  return env.query('advance.cost', { unit: id, units, to, cost: advanceEntryCost(env, id, to) }, advanceEntryCost(env, id, to));
}

/** What entering `to` would cost `id` in the MPh, the terrain alone (see `advanceCost`); `noSmoke`: without SMOKE's MF (full ASL A4.72). */
export function advanceEntryCost(env: QueryEnv, id: PieceId, to: LocId, noSmoke = false): number {
  const p = pieceOf(env, id);
  if (locOf(env.state, p) === to) return 0;
  const from = hexOf(env.state, p);
  const toHex = hexOfLoc(to);
  if (from === toHex) return LEVEL_CHANGE_MF;
  const viaRoad = isGroundLoc(to) && from !== null && (statics(env).map.roadHexside?.(from, toHex) ?? false);
  return env.query('move.cost', { unit: id, from, to: toHex, viaRoad, ...(isGroundLoc(to) ? {} : { loc: to }), ...(noSmoke ? { noSmoke: true } : {}) }, 1);
}

/** Whether an advance costing `cost` makes `id` CX (or is refused to it when CX): all its MF (SK1 3.7), or four MF (ASLRB A4.72). */
const advanceCx = (env: QueryEnv, id: PieceId, units: PieceId[], to: LocId, cost: number, mf: number): boolean =>
  env.query('advance.cx', { unit: id, units, to, cost, mf }, cost >= mf);

/** What an advance of `units` into `to` would cost each and whether it makes each CX (for the player's view of the step). */
export function advanceTerms(env: QueryEnv, units: PieceId[], to: LocId): { unit: PieceId; cost: number; cx: boolean }[] {
  return units.map((unit) => {
    const mf = env.query('unit.mf', { unit, stack: units, doubleTime: false }, 0);
    const cost = advanceCost(env, unit, to, units);
    return { unit, cost, cx: Number.isFinite(cost) && advanceCx(env, unit, units, to, cost, mf) };
  });
}

/** Move the advancing units: MMC first pass a PAATC when an enemy AFV holds the hex (SK4 3.7), the rest advance. */
function advanceEnter(ctx: Ctx, a: AdvanceAction) {
  const map = statics(ctx).map;
  if (map.offboardHex(a.to) && !map.hex(a.to)) {
    for (const id of a.units) setTags(ctx, id, { advanced: true });
    ctx.proc<AdvanceExitFn>(AP.exit)(ctx, [...a.units].sort(), a.to);
    ctx.popDecision();
    askPhaseOwner(ctx, ctx.state.attacker);
    return;
  }
  const enemy = otherSide(ctx.state, a.side);
  // Only a *manned* AFV calls for a PAATC (A11.6): an Abandoned one (full ASL D5.41) has no crew.
  const afv = vehiclesAt(ctx, a.to, enemy, true).filter((v) => v.tags['abandoned'] !== true)[0];
  // Each MMC rolls in turn and, passing, must enter; a failure pins it where it stands (the leader may still advance).
  const units = a.units.filter((id) => !(afv && mmc(ctx, pieceOf(ctx, id))) || ctx.proc<PaatcFn>(AP.paatc)(ctx, id, afv.id, 'advance'));
  if (units.length === 0) {
    ctx.popDecision();
    askPhaseOwner(ctx, ctx.state.attacker);
    return;
  }
  // Full ASL: an enemy elsewhere in the same ASL Location (in Crest status above the Depression the units advance INTO, B20.9).
  const enemyThere = unitsAt(ctx, a.to, enemy).length > 0 || ctx.query('advance.enemyThere', { to: a.to, side: a.side }, false);
  // Advancing into an enemy-occupied hex starts a Close Combat there: the CC counter goes on
  // at once (unless the hex is already in Melee, which the advancing units simply join).
  if (enemyThere && !ctx.state.hexMarkers[a.to]?.['melee'] && !ctx.state.hexMarkers[a.to]?.['cc']) {
    ctx.emit('hex.marker', { hex: a.to, key: 'cc', value: true });
  }
  restack(ctx, units);
  for (const id of [...units].sort()) {
    const p = pieceOf(ctx, id);
    const mf = ctx.query('unit.mf', { unit: id, stack: units, doubleTime: false }, 0);
    const cost = advanceCost(ctx, id, a.to, units);
    const cx = advanceCx(ctx, id, units, a.to, cost, mf);
    const pins = ctx.query('advance.pins', { unit: id, units, to: a.to, cost, mf }, false);
    ctx.emit('piece.moved', { id, loc: locationAt(a.to) });
    setTags(ctx, id, {
      advanced: true,
      ...(cx ? { [T.cx]: true } : {}),
      ...(enemyThere ? { [T.advancedInto]: a.to } : {}),
    });
    if (pins) ctx.proc<UnitFn>(MP.pin)(ctx, id);
  }
  ctx.popDecision();
  askPhaseOwner(ctx, ctx.state.attacker);
}
