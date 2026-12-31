import type { Ctx, HexId, PieceId, RuleModule } from '@asl/engine';
import { hexOfLoc } from '../common/location';
import { byId, defOf, statics } from '../common/pieces';
import type { VehicleDef } from '../common/statics';
import { FP, type BeforeApplyFn } from '../sk1/fire';
import { eliminate } from '../sk1/morale';
import { hexName } from '../labels';
import { ICE_EXT, iceState, isFrozen, printedWater, type IceState } from './water';

/*
 * Ice (ASLRB B21.6): "Ice is removed from any hex in which an Original HE attack DR scores a KIA on the IFT or when the ice
 * collapses ... The ice may collapse under the weight of any vehicle of ≥ five tons as per the rules for bridge collapse
 * (6.42; treating the Weight Limit for all ice hexes as equal to that of the highest weight sustained thus far by any ice
 * hex), causing the elimination of all units in that hex and all future vehicles ≥ that weight venturing onto the ice."
 *
 * - B6.42: the first time the vehicles and wrecks in an ice hex weigh more than the current Weight Limit (five tons at the
 *   outset: B21.6's "≥ five tons"), a Collapse DR is made, +1 for every five tons or fraction over the limit. On a Final DR
 *   ≥ 12 the ice collapses: every unit in the hex is eliminated and the hex is water again; below 12 the weight just
 *   checked is the new limit for every ice hex. Q&A [K33] to B6.42 & B21.6: the weight is per hex; a vehicle set up on
 *   ice is checked at the start of play (the heaviest first).
 * - After a collapse, every vehicle at least as heavy as the one that broke through which ventures onto the ice is lost.
 * - An HE KIA breaks the ice of its hex. B21.6 says what becomes of the units only for a collapse; the units on ice broken
 *   by HE are eliminated as well (the water they stand in admits none of them), and the attack is not applied to them.
 * - A vehicle without a Chapter H weight is never checked (no listing gives it).
 */

const COLLAPSE_EVENT = 'asl.ice.collapse';

/** The weight on `hex` (tons): its vehicles and wrecks with a known weight. */
function weightIn(ctx: Ctx, hex: HexId): number {
  return Object.values(ctx.state.pieces)
    .filter((p) => p.loc.kind === 'hex' && p.loc.hex === hex && defOf(ctx, p).kind === 'vehicle')
    .reduce((t, p) => t + ((defOf(ctx, p) as VehicleDef).weight ?? 0), 0);
}

const unitsIn = (ctx: Ctx, hex: HexId): PieceId[] =>
  Object.values(ctx.state.pieces)
    .filter((p) => (p.loc.kind === 'hex' && p.loc.hex === hex) || (p.loc.kind === 'held' && ctx.state.pieces[p.loc.by]?.loc.kind === 'hex' && (ctx.state.pieces[p.loc.by]!.loc as { hex: HexId }).hex === hex))
    .sort(byId)
    .map((p) => p.id);

/** The ice of `hex` is gone (HE or collapse): every unit there is lost. */
function breakIce(ctx: Ctx, hex: HexId, why: string, patch: Partial<IceState> = {}) {
  const st = iceState(ctx);
  ctx.emit('asl.ice.set', { ice: { ...st, ...patch, broken: [...st.broken, hex].sort() } });
  for (const id of unitsIn(ctx, hex)) if (ctx.state.pieces[id]?.loc.kind !== 'eliminated' && ctx.state.pieces[id]?.loc.kind !== 'held') eliminate(ctx, id, `${why} (ASLRB B21.6)`);
}

/** B21.6/B6.42: the Collapse DR for `hex` once its weight exceeds the Weight Limit. */
export function iceCheck(ctx: Ctx, hex: HexId, vehicle?: PieceId) {
  if (!printedWater(ctx, hex) || !isFrozen(ctx, hex)) return;
  const st = iceState(ctx);
  const w = vehicle ? ((defOf(ctx, ctx.state.pieces[vehicle]!) as VehicleDef).weight ?? 0) : 0;
  if (vehicle && st.collapsedAt !== undefined && w >= st.collapsedAt) {
    ctx.emit(COLLAPSE_EVENT, { hex, weight: w, limit: st.limit, dr: null, collapsed: true });
    eliminate(ctx, vehicle, `${hexName(ctx, hex)}: through the ice, at least as heavy as a vehicle that broke it (ASLRB B21.6)`);
    return;
  }
  const total = weightIn(ctx, hex);
  if (total < 5 || total <= st.limit) return;
  const drm = Math.ceil((total - st.limit) / 5);
  const dr = ctx.roll('Ice Collapse DR').total;
  const collapsed = dr + drm >= 12;
  ctx.emit(COLLAPSE_EVENT, { hex, weight: total, limit: st.limit, dr, drm, collapsed });
  if (collapsed) breakIce(ctx, hex, `${hexName(ctx, hex)}: the ice collapsed`, { collapsedAt: Math.max(w, 5) });
  else ctx.emit('asl.ice.set', { ice: { ...st, limit: total } });
}

export const aslIceModule: RuleModule = {
  id: 'asl.ice',
  ref: 'ASLRB B21.6',
  summary: 'Ice: broken by an HE KIA, and collapsing under vehicles heavier than the highest weight it has held (as bridge collapse).',
  requires: ['asl.water', 'sk1.fire', 'sk1.morale'],
  install(r) {
    r.event<{ hex: HexId; weight: number; limit: number; dr: number | null; drm?: number; collapsed: boolean }>({ type: COLLAPSE_EVENT, apply() {} });
    // A vehicle venturing onto the ice.
    r.on<{ id: PieceId }>({
      id: 'asl.ice.entered',
      event: 'piece.moved',
      handler(ctx, ev) {
        const p = ctx.state.pieces[ev.payload.id];
        if (!p || p.loc.kind !== 'hex' || defOf(ctx, p).kind !== 'vehicle' || ctx.state.phase === 'setup') return;
        iceCheck(ctx, p.loc.hex, p.id);
      },
    });
    // The vehicles set up on ice, checked first thing (Q&A [K33] to B6.42 & B21.6), the heaviest hex first.
    r.on<{ phase: string; turn: number }>({
      id: 'asl.ice.setup',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.turn !== 1 || ev.payload.phase !== 'RPh' || ctx.state.ext[ICE_EXT] !== undefined) return;
        const hexes = [...new Set(Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'hex' && defOf(ctx, p).kind === 'vehicle' && isFrozen(ctx, p.loc.hex)).map((p) => (p.loc as { hex: HexId }).hex))];
        if (!hexes.length) return;
        ctx.emit('asl.ice.set', { ice: iceState(ctx) });
        for (const hex of hexes.sort((a, b) => weightIn(ctx, b) - weightIn(ctx, a) || a.localeCompare(b))) iceCheck(ctx, hex);
      },
    });
    // An Original HE attack DR that scores a KIA breaks the ice of its hex.
    r.procedure<BeforeApplyFn>(FP.beforeApply, (next) => (ctx, info) => {
      if (next?.(ctx, info)) return true;
      const hex = hexOfLoc(info.target);
      if (info.by !== 'he' || !printedWater(ctx, hex) || !isFrozen(ctx, hex)) return false;
      if (statics(ctx).tables.ift(info.column, info.originalDr).kind !== 'KIA') return false;
      breakIce(ctx, hex, `${hexName(ctx, hex)}: the ice broken by a HE KIA`);
      return true;
    });
  },
};
