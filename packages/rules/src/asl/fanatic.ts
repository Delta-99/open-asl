import type { Ctx, GameEvent, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, statics } from '../common/pieces';
import { RP, type FieldPromotionFn } from '../sk1/rally';
import { pieceOf, setTags } from '../sk1/status';

/**
 * Fanaticism (ASLRB A10.8, A.18, A1.32, A7.9, A11.6, A15.3, A19.12).
 *
 * "Fanaticism is evoked only by SSR or Battle Hardening" (A10.8): here by the scenario's `fanatic` SSR (units by side and
 * counter type); Battle Hardening (A15.3) is not in play yet and will set the same tag. A Fanatic unit:
 * - has "both its normal and broken Morale Levels increased by one", never above 10 (A.18: "even if the unit is Fanatic";
 *   the ceiling is applied last, so an Encircled Fanatic 10-2 has 10);
 * - is "not subject to Cowering" (A7.9) "or PAATC" (A11.6), nor to Disruption, "although they can be Reduced/broken normally
 *   for all purposes of Unit Substitution" (A19.12, A19.13): it stays Fanatic when Replaced or Reduced (A15.3 "for the
 *   remainder of the game even if subsequently Replaced or Reduced"), its HS too, and so does a SMC it creates (A10.8, A18.2);
 * - recombining with a HS that is not Fanatic makes a squad that is not (A1.32).
 * The RtPh surrender exemption (A10.8, A20.21) is `asl/surrender.ts`'s. Not here: Heat of Battle (A15.4 "Treat as Berserk
 * if ... Fanatics").
 */

export const FANATIC = 'fanatic';
/** The tag of a unit Fanatic only while in the SSR's Locations (`FanaticParams.hexes`); set and cleared as it moves. */
export const FANATIC_HERE = 'fanaticHere';
export const FANATIC_MODULE = 'fanatic';
export interface FanaticParams {
  side: SideId;
  /** The counter types that are Fanatic; every Personnel unit of the side when absent. */
  defs?: string[];
  /**
   * Fanatic only "while in" these hexes ("Each non-prisoner Russian unit is Fanatic (A10.8) while in building X3": every
   * hex of the building, each of its levels): the unit is Fanatic while it stands in one of them, and not elsewhere. A
   * prisoner is never in a hex of its own (it is above its Guard, A20.5), so never Fanatic by it.
   */
  hexes?: HexId[];
  rule?: string;
}

export const isFanatic = (p: Piece) => p.tags[FANATIC] === true || p.tags[FANATIC_HERE] === true;

const paramsOf = (env: QueryEnv): FanaticParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === FANATIC_MODULE && s.params)
    .map((s) => s.params as unknown as FanaticParams);

/** Whether the scenario makes a unit of this side and counter type Fanatic. */
export const fanaticBySsr = (env: QueryEnv, side: SideId, defId: string): boolean => paramsOf(env).some((q) => !q.hexes && q.side === side && (!q.defs || q.defs.includes(defId)));

/** Whether a "while in" SSR makes `p` Fanatic where it stands now (Personnel in one of its hexes). */
const fanaticHere = (env: QueryEnv, p: Piece): boolean => {
  if (p.loc.kind !== 'hex') return false;
  const k = defOf(env, p).kind;
  if (k !== 'squad' && k !== 'hs' && k !== 'crew' && k !== 'leader') return false;
  const hex = p.loc.hex;
  return paramsOf(env).some((q) => !!q.hexes && q.side === p.side && (!q.defs || q.defs.includes(p.defId)) && q.hexes.includes(hex));
};

export const aslFanaticModule: RuleModule = {
  id: 'asl.fanatic',
  ref: 'ASLRB A10.8, A.18, A1.32, A7.9, A11.6, A19.12',
  summary: 'Fanaticism by SSR: Morale +1 (both sides), no Cowering, PAATC or Disruption; kept through Replacement; a created leader is Fanatic.',
  requires: ['sk1.status', 'sk1.rally'],
  install(r) {
    r.contribute({ id: 'asl.fanatic.morale', query: 'unit.morale', ref: 'ASLRB A10.8', label: '+1 Fanatic', when: ({ unit }, env) => isFanatic(pieceOf(env, unit)), apply: (v) => v + 1 });
    r.contribute({ id: 'asl.fanatic.paatc', query: 'paatc.exempt', ref: 'ASLRB A11.6', apply: (v, { unit }, env) => v || isFanatic(pieceOf(env, unit)) });
    // The SSR's units are Fanatic as they come on the map (set up, or entering).
    r.replace<{ piece: Piece }>({
      id: 'asl.fanatic.ssr',
      event: 'piece.created',
      when: (env, ev) => !isFanatic(ev.payload.piece) && paramsOf(env).length > 0 && fanaticBySsr(env, ev.payload.piece.side, ev.payload.piece.defId),
      replace: (_env, ev) => [{ ...ev, payload: { ...ev.payload, piece: { ...ev.payload.piece, tags: { ...ev.payload.piece.tags, [FANATIC]: true } } } } as GameEvent],
    });
    // "While in" the SSR's hexes: the tag follows each unit as it is placed, moves, is Replaced or taken prisoner.
    const follow = (ctx: Ctx) => {
      if (!paramsOf(ctx).some((q) => q.hexes)) return;
      for (const p of Object.values(ctx.state.pieces).sort(byId)) {
        const want = fanaticHere(ctx, p);
        if (want !== (p.tags[FANATIC_HERE] === true)) setTags(ctx, p.id, { [FANATIC_HERE]: want ? true : null });
      }
    };
    for (const event of ['piece.moved', 'piece.created', 'piece.replaced']) r.on({ id: `asl.fanatic.here.${event}`, event, handler: (ctx) => follow(ctx) });
    // A SMC created from a Fanatic MMC is also Fanatic (A10.8).
    r.procedure<FieldPromotionFn>(RP.fieldPromotion, (next) => (ctx, unit, morale, opts) => {
      const fanatic = ctx.state.pieces[unit] ? isFanatic(pieceOf(ctx, unit)) : false;
      const created = next!(ctx, unit, morale, opts);
      if (created && fanatic && ctx.state.pieces[created]) setTags(ctx, created, { [FANATIC]: true });
      return created;
    });
    // A Fanatic HS and a non-Fanatic HS may Recombine, "but the resulting Squad is not Fanatic" (A1.32).
    r.replace<{ squad: PieceId; removed: PieceId }>({
      id: 'asl.fanatic.recombine',
      event: 'asl.recombined',
      when: (env, ev) => {
        const keep = env.state.pieces[ev.payload.squad];
        const gone = env.state.pieces[ev.payload.removed];
        return !!keep && !!gone && isFanatic(keep) !== isFanatic(gone);
      },
      replace: (_env, ev) => [{ type: 'piece.tagged', payload: { id: ev.payload.squad, tags: { [FANATIC]: null } } } as GameEvent, ev],
    });
  },
};
