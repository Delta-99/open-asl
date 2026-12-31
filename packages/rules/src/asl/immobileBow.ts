import type { GameEvent, HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, statics } from '../common/pieces';
import { hexOfLoc, type LocId } from '../common/location';
import { moveState } from '../sk1/movement';
import { setTags } from '../sk1/status';
import { inCoveredArc } from '../sk2/arc';
import type { FireMode } from '../sk1/fire';
import { T3, isImmobile, isWreck, vcaOf, vehicle } from '../sk3/status';
import { bowWeapon } from './hullDown';
import { phaseKey } from './vehicleKills';

/*
 * The bow weapons of an Immobile vehicle in its own hex (ASLRB D8.5): "after the phase (A.15) in which it becomes thusly
 * Immobile, its bow mounted weapon(s) may be used against a target in that vehicle's hex only during Defensive First Fire,
 * only if the target is entering that hex from within the vehicle's VCA, and only a number of times ≤ the MF/MP expended
 * by the target to enter the hex." (Q&A [J1] to C3.2, D1.81-.82 & D8.5 agrees.)
 * - Bow-mounted: the BMG, a bow SA, a bow FT (D4.223's list), and the MA of a Non-Turreted vehicle ("All bow-mounted weapons
 *   fall into this category", D1.33: an NT MA fires through the VCA as they do).
 * - Immobile: immobilized or bogged/mired (D8.2 "therefore is Immobile"). The phase it became so is marked on the vehicle
 *   (`immobilePhase`, set as it turns Immobile, cleared at the end of that phase); in that phase its own-hex fire is as
 *   before.
 * - The target "entering": the moving stack entered the hex in this move (its expenditures since are its own; the count
 *   is of the MF/MP it spent to enter). "From within the VCA": the hex it came from lies in the vehicle's VCA.
 * - The count of shots is the Defensive First Fire record of the move (`firedHere`): no record of its own.
 */

export const IMMOBILE_PHASE = 'immobilePhase';

/** The bow-mounted weapon `weapon` is, with its vehicle: D4.223's list, or the MA of an NT vehicle (D1.33); else null. */
function bowMounted(env: QueryEnv, weapon: PieceId): { vehicle: PieceId; what: string } | null {
  const bow = bowWeapon(env, weapon);
  if (bow) return bow;
  const p = env.state.pieces[weapon];
  const d = p && vehicle(env, p);
  return d && d.ma && d.turret === 'NT' ? { vehicle: weapon, what: 'the hull-mounted Main Armament' } : null;
}

/** The MF/MP the moving stack spent to enter its present hex, or null if it did not enter it in this move. */
function entryMp(env: QueryEnv, hex: HexId): { mp: number; from: HexId } | null {
  const ms = moveState(env);
  if (!ms || ms.hex !== hex || !ms.from || ms.from === hex || !ms.hexesEntered) return null;
  const trail = ms.trail ?? [];
  let k = trail.length - 1;
  if (k < 0 || trail[k]!.hex !== hex) return null;
  while (k > 0 && trail[k - 1]!.hex === hex) k--;
  return { mp: trail[k]!.mp, from: ms.from };
}

/** Why bow-mounted `weapon` may not fire at `target` now (D8.5), or null. */
export function immobileBowIllegal(env: QueryEnv, weapon: PieceId, target: LocId, mode: FireMode): string | null {
  const bow = bowMounted(env, weapon);
  if (!bow) return null;
  const v = env.state.pieces[bow.vehicle];
  if (!v || v.loc.kind !== 'hex' || isWreck(v) || !isImmobile(v) || v.tags[IMMOBILE_PHASE] === phaseKey(env)) return null;
  const hex = v.loc.hex;
  if (hexOfLoc(target) !== hex) return null;
  const tail = 'ASLRB D8.5';
  if (mode !== 'first') return `Immobile since an earlier phase, ${bow.what} fires into its own hex only in Defensive First Fire (${tail})`;
  const entry = entryMp(env, hex);
  if (!entry) return `Immobile since an earlier phase, ${bow.what} fires into its own hex only at a unit entering it (${tail})`;
  const map = statics(env).map;
  const me = map.hex(hex);
  const from = map.hex(entry.from);
  if (!me || !from || !inCoveredArc(me.cube, vcaOf(v), from.cube)) return `Immobile since an earlier phase, ${bow.what} fires into its own hex only at a unit entering it from within its VCA (${tail})`;
  const ms = moveState(env)!;
  const limit = Math.max(1, Math.floor(entry.mp));
  if ((ms.firedHere[weapon] ?? 0) >= limit) return `Immobile since an earlier phase, ${bow.what} fires at a unit entering its hex no more times than the ${entry.mp} MF/MP it spent to enter (${tail})`;
  return null;
}

export const aslImmobileBowModule: RuleModule = {
  id: 'asl.immobileBow',
  ref: 'ASLRB D8.5',
  summary: 'After the phase it became Immobile, a vehicle’s bow weapons fire into its own hex only as Defensive First Fire at a unit entering from within its VCA.',
  requires: ['asl.hullDown'],
  install(r) {
    // Marked as it turns Immobile: an immobilization or a Bog of a vehicle that was not Immobile before (any source).
    r.replace<{ id: PieceId; tags: Record<string, unknown> }>({
      id: 'asl.immobileBow.mark',
      event: 'piece.tagged',
      when: (env, ev) => {
        const t = ev.payload.tags;
        if (t[T3.immob] !== true && !(typeof t[T3.bog] === 'string')) return false;
        const p = env.state.pieces[ev.payload.id];
        return !!p && !!vehicle(env, p) && !isWreck(p) && !isImmobile(p);
      },
      replace: (env, ev) => [ev, { type: 'piece.tagged', payload: { id: ev.payload.id, tags: { [IMMOBILE_PHASE]: phaseKey(env) } } } as GameEvent],
    });
    r.on({
      id: 'asl.immobileBow.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[IMMOBILE_PHASE] !== undefined) setTags(ctx, p.id, { [IMMOBILE_PHASE]: null });
      },
    });
    r.contribute({
      id: 'asl.immobileBow.mg',
      query: 'fire.illegal',
      ref: 'ASLRB D8.5',
      apply: (v, { decl, mode }, env) => {
        if (v) return v;
        for (const w of decl.sw) {
          const why = immobileBowIllegal(env, w, decl.target, mode);
          if (why) return why;
        }
        return null;
      },
    });
    r.contribute({ id: 'asl.immobileBow.ordnance', query: 'ordnance.illegal', ref: 'ASLRB D8.5', apply: (v, { shot, mode }, env) => v ?? immobileBowIllegal(env, shot.weapon, shot.target, mode) });
  },
};
