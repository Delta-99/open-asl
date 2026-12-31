import type { Ctx, Piece, PieceId, QueryEnv, Scalar } from '@asl/engine';
import { byId, defOf, isPersonnelDef } from '../common/pieces';
import { eliminate } from '../sk1/morale';
import { T, pieceOf, setTags, smc } from '../sk1/status';
import { vehicle } from '../sk3/status';
import { isHeroDef } from './heatOfBattle';
import { isUnarmedPiece } from './inherentDriver';

/*
 * SMC crews of a vehicle (ASLRB A21.21, A21.22, D5.343, D5.41, D5.42): the shared helpers. A SMC that mans a vehicle is not
 * represented by a crew counter: the SMC itself goes aboard it as its crew (Location `{ kind: 'aboard', as: 'crew' }`) and
 * comes back out as he went in (Q&A to A21.22, D5.4 & D5.6: "In all cases, they exit as they entered. One DR.").
 * - A21.21: "If the vehicle was captured by a SMC, that SMC is removed until the vehicle takes on a new crew (D5.42) or is
 *   Abandoned": an unarmed vehicle's Temporary Driver (`tempCrew` 'driver').
 * - A21.22: one SMC manning an armed vehicle is a crew of its own (`tempCrew` 'smc'); "If two or more SMC capture and man a
 *   vehicle, it is considered to be manned by an Infantry HS unless all of the SMC are heroes, in which case the vehicle is
 *   considered manned by an Infantry crew" (`tempCrew` 'hs:smc' or 'crew:smc'; an unarmed vehicle's SMC Driver 'driver:smc').
 */

/** The SMC manning vehicle `vid` as its crew (A21.21, A21.22), in id order. */
export const smcCrewOf = (env: QueryEnv, vid: PieceId): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => p.loc.kind === 'aboard' && p.loc.by === vid && p.loc.as === 'crew' && isPersonnelDef(defOf(env, p)))
    .sort(byId);

/** Whether `p` is a SMC manning a vehicle as its crew. */
export const isSmcCrew = (p: Piece | undefined): boolean => p?.loc.kind === 'aboard' && p.loc.as === 'crew';

/** Whether vehicle `v` is manned by one SMC alone, with A21.22's limits (`tempCrew` 'smc'). */
export const loneSmcCrewed = (v: Piece | undefined): boolean => v?.tags['tempCrew'] === 'smc';
/** Whether vehicle `v`'s Temporary crew is made of SMC (`tempCrew` 'smc', or "<kind>:smc"). */
export const smcCrewed = (v: Piece | undefined): boolean => typeof v?.tags['tempCrew'] === 'string' && (v.tags['tempCrew'] === 'smc' || (v.tags['tempCrew'] as string).endsWith(':smc'));

/**
 * The Temporary crew `smcs` make of vehicle `v` (A21.21, A21.22): an unarmed vehicle's Temporary Driver; one SMC a crew of
 * his own; two or more an Infantry HS, or an Infantry crew when all are heroes.
 */
export function smcCrewKind(env: QueryEnv, smcs: Piece[], v: Piece): 'driver' | 'smc' | 'hs' | 'crew' {
  const d = vehicle(env, v);
  if (d && isUnarmedPiece(env, v)) return 'driver';
  if (smcs.length === 1) return 'smc';
  return smcs.every((p) => isHeroDef(env, p)) ? 'crew' : 'hs';
}

/** Put `smcs` aboard vehicle `vid` as its crew and name the Temporary crew they make (A21.21, A21.22). */
export function seatSmcCrew(ctx: Ctx, vid: PieceId, smcs: PieceId[]) {
  const v = pieceOf(ctx, vid);
  const ps = [...smcs].sort().map((id) => pieceOf(ctx, id));
  const kind = smcCrewKind(ctx, ps, v);
  for (const p of ps) ctx.emit('piece.moved', { id: p.id, loc: { kind: 'aboard', by: vid, as: 'crew' } });
  setTags(ctx, vid, { tempCrew: kind === 'smc' ? kind : `${kind}:smc` });
}

/** Bring vehicle `v`'s SMC crew out beneath it, each with `tags` (A21.21, Q&A to A21.22: as they entered); their ids. */
export function releaseSmcCrew(ctx: Ctx, v: Piece, tags: Record<string, unknown> = {}): PieceId[] {
  if (v.loc.kind !== 'hex') return [];
  const out: PieceId[] = [];
  const loc = { kind: 'hex' as const, hex: v.loc.hex, ...(v.loc.level !== undefined ? { level: v.loc.level } : {}), ...(v.loc.sub !== undefined ? { sub: v.loc.sub } : {}) };
  for (const p of smcCrewOf(ctx, v.id)) {
    ctx.emit('piece.moved', { id: p.id, loc });
    if (Object.keys(tags).length) setTags(ctx, p.id, tags as Record<string, Scalar>);
    out.push(p.id);
  }
  return out;
}

/** Eliminate vehicle `vid`'s SMC crew, gone with it (no Crew Survival, or a failed one, D5.6). */
export function eliminateSmcCrew(ctx: Ctx, vid: PieceId, reason: string) {
  for (const p of smcCrewOf(ctx, vid)) eliminate(ctx, p.id, reason);
}

/** Whether `unit` (a SMC on foot) may count among a vehicle's SMC crew: a SMC holding nothing. */
export const mayCrewAsSmc = (env: QueryEnv, unit: Piece): boolean => !!smc(env, unit) && unit.tags[T.broken] === undefined;
