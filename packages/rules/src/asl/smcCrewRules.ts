import type { Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, swHeldBy } from '../common/pieces';
import { P as MP, type CasualtyFn } from '../sk1/morale';
import { T, fireMarker, setTags } from '../sk1/status';
import { T3, inMotion, isCe, isWreck, vehicle, vehicleMgs, type VehicleMgKind } from '../sk3/status';
import { loneSmcCrewed, smcCrewOf, smcCrewed, isSmcCrew, eliminateSmcCrew } from './smcCrew';

/*
 * The limits and fate of a SMC crew (ASLRB A21.21, A21.22, D5.343).
 *
 * - A21.22: "A vehicle captured by a SMC is both Immobile and limited to AAMG attacks while he is CE in an AFV. If not CE the
 *   vehicle may move, or fire either its BMG or CMG [EXC: CMG/MA if an AFV with a one man turret; D1.322], but may never
 *   both move and fire in the same Player Turn. Such fire is not halved due to fire by a SMC, but captured weapon penalties
 *   do apply." One SMC alone (`tempCrew` 'smc'): no start, turn or Motion attempt while CE in an AFV (`vehicle.cannotStart`,
 *   `vehicle.cannotTurn`, `vehicle.cannotAttemptMotion`), nor after it fired this Player Turn; its fire (`fire.illegal`,
 *   `ordnance.illegal`, its CC MG, `vehicle.ccMg`) only from the AAMG while CE, else from the BMG or the CMG (the CMG or the MA
 *   in a One Man Turret), one of them a Player Turn ("either"), and none after it moved this Player Turn. Nothing halves it;
 *   the captured weapon penalties are `asl/vehicleCapture.ts`'s (A21.11-.12, normal for a lone SMC). Two or more SMC man it
 *   as an Infantry HS (or crew), whose limits are that HS's (A21.22), so these apply to a lone SMC only.
 * - D5.343: "A SMC acting as a Temporary crew (A21.22) also becomes Wounded if he suffers a Stun result (even while in a 1MT
 *   AFV). If he suffers Recall [EXC: due to Disabled MA (3.7); Stunned in a 1MT AFV (5.341)] he is eliminated." A Stun, or a
 *   1MT AFV's Stun that is a STUN, wounds the lone SMC (the Casualty Reduction of a SMC, A17); any other STUN (a second Stun,
 *   a KIA/K, an Original 12 on the crew's MC) eliminates him. A Recall for a Disabled MA sets no Stun and does nothing to him.
 * - A vehicle whose SMC crew is gone has no crew: it is Abandoned (D5.4), its Temporary crew gone with him.
 * - A SMC crew is the vehicle's crew: the other side sees the crew, not the SMC (`piece.visibleTo`), and his loss checks no
 *   one outside the vehicle (A10.2, as an Armor Leader's affects only his own crew, D6.651, D3.42).
 */

const isAfv = (env: QueryEnv, v: Piece): boolean => !!vehicle(env, v) && !vehicle(env, v)!.unarmored;
/** Whether the vehicle moved this Player Turn (as D5.41 reads it for Abandonment). */
const movedThisTurn = (v: Piece): boolean => !!v.tags[T.moved] || v.tags[T3.movingTarget] === true || v.tags[T3.mpTrail] !== undefined || inMotion(v);
type SmcWeapon = 'MA' | VehicleMgKind;
/** The weapons of `v` that fired this Player Turn. */
function firedWeapons(env: QueryEnv, v: Piece): SmcWeapon[] {
  const out: SmcWeapon[] = [];
  if (fireMarker(v) !== undefined || v.tags[T3.bff] !== undefined) out.push('MA');
  for (const [k, mg] of Object.entries(vehicleMgs(env, v.id)) as [VehicleMgKind, Piece][]) if (fireMarker(mg) !== undefined) out.push(k);
  return out;
}
const firedThisTurn = (env: QueryEnv, v: Piece): boolean => firedWeapons(env, v).length > 0 || swHeldBy(env.state, v.id).some((w) => fireMarker(w) !== undefined);

/** Why a vehicle manned by a lone SMC may not move now (A21.22), or null. */
export function smcMoveRefusal(env: QueryEnv, vid: PieceId): string | null {
  const v = env.state.pieces[vid];
  if (!v || !loneSmcCrewed(v)) return null;
  if (isAfv(env, v) && isCe(v)) return 'Manned by a lone SMC who is CE, the AFV is Immobile (ASLRB A21.22)';
  if (firedThisTurn(env, v)) return 'Manned by a lone SMC, the vehicle may not both move and fire in one Player Turn (ASLRB A21.22)';
  return null;
}

/** Why a vehicle manned by a lone SMC may not fire weapon `k` now (A21.22), or null. */
export function smcFireRefusal(env: QueryEnv, v: Piece, k: SmcWeapon): string | null {
  if (!loneSmcCrewed(v)) return null;
  const d = vehicle(env, v);
  if (!d) return null;
  if (isAfv(env, v) && isCe(v)) {
    if (k !== 'aamg') return 'A lone SMC who is CE fires only the AAMG (ASLRB A21.22)';
  } else {
    const oneMan = isAfv(env, v) && d.turret === '1MT';
    const allowed: SmcWeapon[] = oneMan ? ['cmg', 'MA'] : ['bmg', 'cmg'];
    if (!allowed.includes(k)) return oneMan ? 'A lone SMC crew fires only the CMG or the MA of a One Man Turret AFV (ASLRB A21.22, D1.322)' : 'A lone SMC crew who is not CE fires only the BMG or the CMG (ASLRB A21.22)';
    const other = firedWeapons(env, v).find((w) => w !== k);
    if (other) return `A lone SMC crew fires either weapon, not both: the ${other === 'MA' ? 'MA' : other.toUpperCase()} fired this Player Turn (ASLRB A21.22)`;
  }
  if (v.side === env.state.attacker && movedThisTurn(v)) return 'Manned by a lone SMC, the vehicle may not both move and fire in one Player Turn (ASLRB A21.22)';
  return null;
}

/** The vehicle weapon a fired piece is: the MA (the vehicle itself, its IFE) or one of its MGs. */
function weaponOf(env: QueryEnv, id: PieceId): { v: Piece; k: SmcWeapon } | null {
  const p = env.state.pieces[id];
  if (!p) return null;
  if (vehicle(env, p)) return { v: p, k: 'MA' };
  if (p.loc.kind !== 'held') return null;
  const v = env.state.pieces[p.loc.by];
  if (!v || !vehicle(env, v)) return null;
  const k = (Object.entries(vehicleMgs(env, v.id)) as [VehicleMgKind, Piece][]).find(([, mg]) => mg.id === id)?.[0];
  return k ? { v, k } : null;
}
const refusalFor = (env: QueryEnv, ids: PieceId[]): string | null => {
  for (const id of ids) {
    const w = weaponOf(env, id);
    const why = w && smcFireRefusal(env, w.v, w.k);
    if (why) return why;
  }
  return null;
};

export const aslSmcCrewModule: RuleModule = {
  id: 'asl.smcCrew',
  ref: 'ASLRB A21.21, A21.22, D5.343',
  summary: 'A lone SMC crew: an AFV Immobile and AAMG-only while he is CE, else move or fire the BMG/CMG, never both in one Player Turn; Wounded by a Stun, eliminated by a Recall.',
  requires: ['asl.towing', 'asl.vehicleCapture'],
  install(r) {
    for (const query of ['vehicle.cannotStart', 'vehicle.cannotTurn', 'vehicle.cannotAttemptMotion'] as const) {
      r.contribute({ id: `asl.smcCrew.${query}`, query, ref: 'ASLRB A21.22', apply: (v, { vehicle: id }, env) => v ?? smcMoveRefusal(env, id) });
    }
    r.contribute({
      id: 'asl.smcCrew.fire',
      query: 'fire.illegal',
      ref: 'ASLRB A21.22',
      apply: (v, { decl }, env) => v ?? refusalFor(env, [...decl.units, ...decl.sw]),
    });
    r.contribute({
      id: 'asl.smcCrew.ordnance',
      query: 'ordnance.illegal',
      ref: 'ASLRB A21.22',
      apply: (v, { shot }, env) => v ?? refusalFor(env, [shot.weapon]),
    });
    // In CC, only what he may fire: the AAMG while CE, else the CMG (a BMG never attacks in CC).
    r.contribute({
      id: 'asl.smcCrew.ccMg',
      query: 'vehicle.ccMg',
      ref: 'ASLRB A21.22',
      layer: 100,
      apply: (v, { vehicle: id, kind }, env) => {
        const p = env.state.pieces[id];
        if (!v || !p || !loneSmcCrewed(p)) return v;
        return isAfv(env, p) && isCe(p) ? kind === 'aamg' : kind === 'cmg';
      },
    });

    // D5.343: Wounded by a Stun, eliminated by a Recall.
    r.on<{ vehicle: PieceId; status: string; fromStun?: true }>({
      id: 'asl.smcCrew.stun',
      event: 'sk3.vehicle.status',
      handler(ctx, ev) {
        const { vehicle: vid, status, fromStun } = ev.payload;
        const v = ctx.state.pieces[vid];
        if (!v || !loneSmcCrewed(v) || (status !== 'stun' && status !== 'STUN')) return;
        const smc = smcCrewOf(ctx, vid)[0];
        if (!smc) return;
        const oneManStun = status === 'STUN' && !!fromStun && vehicle(ctx, v)?.turret === '1MT';
        if (status === 'stun' || oneManStun) ctx.proc<CasualtyFn>(MP.casualtyReduce)(ctx, smc.id, 'Wounded: a SMC crew suffered a Stun (ASLRB D5.343)');
        else eliminateSmcCrew(ctx, vid, 'a SMC crew suffered Recall (ASLRB D5.343)');
      },
    });
    // A vehicle whose SMC crew is gone has no crew left: Abandoned.
    r.afterAction({
      id: 'asl.smcCrew.crewless',
      run(ctx) {
        for (const v of Object.values(ctx.state.pieces).filter((p) => smcCrewed(p) && p.loc.kind === 'hex' && !isWreck(p) && p.tags[T3.abandoned] !== true).sort(byId)) {
          if (smcCrewOf(ctx, v.id).length) continue;
          setTags(ctx, v.id, { [T3.abandoned]: true, tempCrew: null, [T3.ce]: null, [T3.stun]: null, [T3.stunRecall]: null, [T3.recall]: null, [T3.motion]: null });
        }
      },
    });
    r.contribute({
      id: 'asl.smcCrew.hidden',
      query: 'piece.visibleTo',
      ref: 'ASLRB A21.22',
      apply: (v, { piece, viewer }, env) => {
        const p = env.state.pieces[piece];
        return v && !!p && isSmcCrew(p) && viewer !== p.side ? false : v;
      },
    });
    r.contribute({ id: 'asl.smcCrew.noLlmc', query: 'leaderLoss.only', ref: 'ASLRB A10.2, D6.651', apply: (v, { unit }, env) => (isSmcCrew(env.state.pieces[unit]) ? [] : v) });
  },
};
