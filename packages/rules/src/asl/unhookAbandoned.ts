import type { Action, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals, moveState, type MoveState } from '../sk1/movement';
import { T, fireMarker, gun, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { crewGroupIllegal, smcCrewGroups } from './gunCrew';
import { SPINES } from '../sk2/arc';
import { isAbandoned, isWreck, vehicle } from '../sk3/status';
import { isTi } from './labor';
import { TOW_UNHOOK, towedGunOf } from './towing';
import { vbmOf } from './vbm';

/*
 * Unhooking a Gun from an Abandoned vehicle (ASLRB D8.32): "A towed Gun may be unhooked from a bogged/immobilized/Abandoned
 * vehicle with no special penalty for the vehicle's status." A bogged or immobilized vehicle's crew unhooks as usual
 * (`tow.unhook`, C10.12). An Abandoned one has no crew to spend its MP, so the unhooking is the Infantry's:
 * - `tow.unhookAbandoned {vehicle, crew}`: in its MPh a Good Order, unpinned crew (or HS, or squad for its inherent HS:
 *   C10.111) of the Gun's side on foot in the vehicle's Location, which has not moved or fired this Player Turn, spends half
 *   (FRU) of its MF allotment, two-thirds (FRU) for a circled M# Gun, the C10.12 rate with MF for MP. The vehicle may not be
 *   in Bypass (C10.12 "not in Bypass").
 * - The Defensive First Fire on that expenditure is resolved first (D5.43); then, if the crew is still unpinned and in
 *   Good Order in that Location and the Gun still in tow, the Gun is unhooked to it: crew and Gun TI for the rest of the
 *   Player Turn (C10.12). `asl/towing.ts` settles it as it settles any unhooking (its pending record on the vehicle).
 * - Five SMC are a crew for this (C10.111 "a crew counter or its equivalent (five SMC)"): `crew` the SMC who takes the Gun,
 *   `smc` the four others, each meeting the crew's conditions; they spend half (FRU) a SMC's MF allotment.
 */

export const UNHOOK_ABANDONED_EVENT = 'asl.tow.unhookAbandoned';
export type UnhookAbandonedAction = Action & { type: 'tow.unhookAbandoned'; vehicle: PieceId; crew: PieceId; ca?: number; smc?: PieceId[] };

const unitMf = (env: QueryEnv, u: PieceId) => env.query('unit.mf', { unit: u, stack: [u], doubleTime: false }, 4);
/** The MF `crew` spends to unhook `gunId` (C10.12 rates). */
export function unhookAbandonedCost(env: QueryEnv, crew: PieceId, gunId: PieceId): number {
  const circled = !!gun(env, pieceOf(env, gunId))?.mCircled;
  return Math.ceil((unitMf(env, crew) * (circled ? 2 : 1)) / (circled ? 3 : 2));
}

/** Why `crewId` (with the four SMC `smcs` if a SMC, C10.111) may not unhook the Gun of the Abandoned vehicle `vid` now (D8.32, C10.12), or null. */
export function unhookAbandonedIllegal(env: QueryEnv, vid: PieceId, crewId: PieceId, smcs?: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return 'Only in the Movement Phase (ASLRB C10.12)';
  if (moveState(env)) return 'Finish moving the current stack first';
  const v = env.state.pieces[vid];
  if (!v || !vehicle(env, v) || v.loc.kind !== 'hex' || isWreck(v)) return 'No such vehicle';
  if (!isAbandoned(v)) return 'The vehicle is not Abandoned: its crew unhooks the Gun (ASLRB C10.12)';
  const g = towedGunOf(env, vid);
  if (!g) return 'The vehicle tows no Gun';
  if (g.side !== env.state.attacker) return 'Not your Gun';
  if (vbmOf(env.state, v)) return 'Not while the vehicle is in Bypass (ASLRB C10.12)';
  const c = env.state.pieces[crewId];
  if (!c || c.side !== g.side || !(mmc(env, c) || smc(env, c))) return 'Only a crew, a HS, a squad with its inherent HS, or five SMC unhook a Gun (ASLRB C10.111)';
  const group = crewGroupIllegal(env, c, smcs);
  if (group) return group;
  for (const id of smcs ?? []) {
    const why = memberIllegal(env, v, id);
    if (why) return why;
  }
  return memberIllegal(env, v, crewId);
}

/** The crew's conditions for one of its pieces (C10.111, C10.12). */
function memberIllegal(env: QueryEnv, v: Piece, crewId: PieceId): string | null {
  const c = pieceOf(env, crewId);
  if (c.loc.kind !== 'hex' || locOf(env.state, c) !== locOf(env.state, v)) return `${crewId} must be on foot in the vehicle's Location (ASLRB C10.12)`;
  if (!isGoodOrder(env, c) || isPinned(c) || isBroken(c)) return `${crewId} must be unpinned and in Good Order (ASLRB C10.111)`;
  if (c.tags[T.moved]) return `${crewId} has already moved this phase`;
  if (isTi(c)) return `${crewId} is TI this Player Turn (ASLRB A4.8)`;
  if (fireMarker(c) || swHeldBy(env.state, c.id).some((w) => !!fireMarker(w))) return `${crewId} fired this Player Turn (ASLRB C10.12)`;
  if (swHeldBy(env.state, c.id).some((w) => gun(env, w))) return `${crewId} already possesses a Gun`;
  return null;
}

/** The (vehicle, crew) pairs that may unhook now; five SMC as one choice, led by the first (C10.111). */
export function unhookAbandonedOptions(env: QueryEnv): { vehicle: PieceId; crew: PieceId; smc?: PieceId[] }[] {
  if (env.state.phase !== 'MPh' || moveState(env)) return [];
  const out: { vehicle: PieceId; crew: PieceId; smc?: PieceId[] }[] = [];
  const vs = Object.values(env.state.pieces).filter((p) => p.loc.kind === 'hex' && isAbandoned(p) && !isWreck(p) && !!towedGunOf(env, p.id)).sort(byId);
  for (const v of vs)
    for (const c of Object.values(env.state.pieces).sort(byId))
      if (c.side === env.state.attacker && c.loc.kind === 'hex' && locOf(env.state, c) === locOf(env.state, v)) {
        if (mmc(env, c) && !unhookAbandonedIllegal(env, v.id, c.id)) out.push({ vehicle: v.id, crew: c.id });
        if (smc(env, c))
          for (const rest of smcCrewGroups(env, c)) if (!rest.some((id) => id < c.id) && !unhookAbandonedIllegal(env, v.id, c.id, rest)) out.push({ vehicle: v.id, crew: c.id, smc: rest });
      }
  return out;
}

export const aslUnhookAbandonedModule: RuleModule = {
  id: 'asl.unhookAbandoned',
  ref: 'ASLRB D8.32, C10.12',
  summary: 'A crew on foot beside an Abandoned towing vehicle unhooks its Gun for half (two-thirds if circled) its MF.',
  requires: ['asl.towing'],
  install(r) {
    r.event<{ vehicle: PieceId; crew: PieceId; gun: PieceId; mf: number }>({ type: UNHOOK_ABANDONED_EVENT, apply() {} });
    r.action<UnhookAbandonedAction>({
      type: 'tow.unhookAbandoned',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => unhookAbandonedOptions(env).map((o) => ({ type: 'tow.unhookAbandoned' as const, ...o })),
      validate(env, a) {
        if (a.ca !== undefined && (!Number.isInteger(a.ca) || a.ca < 0 || a.ca >= SPINES)) return 'Covered Arc is a hexspine 0-5';
        return unhookAbandonedIllegal(env, a.vehicle, a.crew, a.smc);
      },
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const g = towedGunOf(ctx, v.id)!;
        const mf = unhookAbandonedCost(ctx, a.crew, g.id);
        const hex = (v.loc as { hex: string }).hex;
        ctx.emit(UNHOOK_ABANDONED_EVENT, { vehicle: v.id, crew: a.crew, gun: g.id, mf });
        const crew = [a.crew, ...(a.smc ?? [])];
        setTags(ctx, v.id, { [TOW_UNHOOK]: JSON.stringify({ gun: g.id, crew: a.crew, ...(a.smc?.length ? { smc: [...a.smc].sort() } : {}), ...(a.ca !== undefined ? { ca: a.ca } : {}) }) });
        for (const id of crew) setTags(ctx, id, { [T.moved]: true });
        // The crew spends the MF where it stands: the DEFENDER's First Fire follows, then the unhooking is settled (D5.43).
        const ms: MoveState = {
          units: crew,
          stopped: crew,
          started: crew,
          hex,
          off: null,
          allowance: Object.fromEntries(crew.map((id) => [id, unitMf(ctx, id)])),
          spent: Object.fromEntries(crew.map((id) => [id, mf])),
          doubleTime: false,
          assault: false,
          hexesEntered: 0,
          roadOnly: false,
          viaRoad: false,
          mfHere: Math.max(1, mf),
          firedHere: {},
          residualDrmHere: null,
          smokeTried: false,
          leaderBonus: [],
          from: null,
          trail: [{ hex, mp: Math.max(1, mf) }],
          halted: true,
        };
        ctx.emit('sk1.move.state', { state: ms });
        moveInternals.afterMfExpenditure(ctx);
      },
    });
  },
};
