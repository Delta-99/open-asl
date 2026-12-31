import type { Ctx, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, isVehicleDef, statics } from '../common/pieces';
import { locOf } from '../common/location';
import { T, isBroken, isCx, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { vehicle } from '../sk3/status';
import { VCC_ATMM, type VehicleCcAtmmFn } from '../sk3/vehicleCc';
import { isMotorcycleDef } from './cycles';
import { isPrisoner, isUnarmedDef } from './prisoners';

/*
 * Anti-Tank Magnetic Mines (ASLRB C13.7-C13.74; footnote 37; errata J10 "unbroken"):
 *
 * - "considered possibly inherent in any German Infantry unit during or after 1944": no counter. "An ATMM can be used at the
 *   option of any unbroken and unpinned German Infantry unit against a vehicle [EXC: wagon or motorcycle] in the same hex as part
 *   of the CC process": a CC attack on a vehicle (or CC Reaction Fire, D7.21) names its attackers that make an ATMM Check
 *   (`CcAttack.atmm`); an unarmed unit or escaped prisoner "has no inherent SW" (Q&A [K33] to A20.5 ... C13.7).
 * - "after designating but prior to resolving its CC attack vs a vehicle ... making an ATMM Check dr. On an ATMM Check dr of 1-3
 *   ... adds a -3 DRM to the CC attack by that unit. If the dr is a 4-5 ... the unit may attempt CC normally that turn. If the
 *   ATMM Check dr is an Original 6, the unit is pinned (even if berserk) and consequently has its CCV reduced by one during the
 *   subsequent CC attack": the pin before the CCV is read; it still attacks (Q&A [K33] to C13.7 & D7.213, "in the commission of
 *   its attack"). One -3 per attack however many checks pass (it is "the ATMM DRM", 13.73).
 * - drm: "A HS/Crew must add +1 and a SMC +2 ... A CX unit must also add +1 ..., as would any unit using it vs a non-armored
 *   vehicle." 13.71: no leadership or heroism on the check (the CC DR keeps them).
 * - 13.73: a SMC's successful check gives the DRM to its combined attack, predesignated before the check; then no unit attacking
 *   with it checks; its failure pins only the SMC.
 * - 13.74: "An ATMM malfunctions on an Original CC DR of 12 and therefore its CC DRM is not applicable" (`sk3/vehicleCc.ts`).
 * - 13.72: no effect on other units in the hex beyond a destroyed vehicle's PRC (nothing to do).
 */

export const ATMM_CHECK_EVENT = 'asl.atmm.check';
export interface AtmmCheckEvent {
  unit: PieceId;
  vehicle: PieceId;
  dr: number;
  drm: number;
  final: number;
  notes: string[];
  result: 'placed' | 'none' | 'pinned';
}
/** An ATMM Check finds a man in position on a Final dr ≤ 3 (ASLRB C13.7). */
export const ATMM_NEED = 3;
export const ATMM_DRM = -3;

const yearOf = (env: QueryEnv): number | null => {
  const y = /\b(19\d\d)\b/.exec(statics(env).scenario.date ?? '');
  return y ? Number(y[1]) : null;
};

/** The ATMM Check drm of `unit` against `v` (ASLRB C13.7). */
export function atmmCheckDrm(env: QueryEnv, unit: PieceId, v: PieceId): { drm: number; notes: string[] } {
  const p = pieceOf(env, unit);
  const kind = defOf(env, p).kind;
  const notes: string[] = [];
  let drm = 0;
  if (kind === 'hs' || kind === 'crew') (drm += 1), notes.push('+1 half-squad/crew');
  if (smc(env, p)) (drm += 2), notes.push('+2 SMC');
  if (isCx(p)) (drm += 1), notes.push('+1 CX');
  const vp = env.state.pieces[v];
  if (vp && vehicle(env, vp)?.unarmored) (drm += 1), notes.push('+1 non-armored vehicle');
  return { drm, notes };
}

/** Why `unit` may not make an ATMM Check against vehicle `v` (ASLRB C13.7), or null. */
export function atmmUnitIllegal(env: QueryEnv, unit: PieceId, v: PieceId): string | null {
  const year = yearOf(env);
  if (year === null || year < 1944) return 'ATMM exist only from 1944 (ASLRB C13.7)';
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex') return 'No such unit';
  const d = defOf(env, p);
  if (d.nationality !== 'ge' || !(mmc(env, p) || smc(env, p))) return 'Only German Infantry may use an ATMM (ASLRB C13.7)';
  if (isPrisoner(p) || isUnarmedDef(env, p)) return 'An unarmed unit has no inherent SW';
  if (isBroken(p) || isPinned(p)) return 'An ATMM is used by an unbroken, unpinned unit (ASLRB C13.7)';
  const vp = env.state.pieces[v];
  if (!vp || !isVehicleDef(defOf(env, vp)) || locOf(env.state, vp) !== locOf(env.state, p)) return 'An ATMM is placed on a vehicle in the same Location (ASLRB C13.7)';
  const vd = defOf(env, vp) as { vehicleClass?: string; movementType?: string };
  if (vd.vehicleClass === 'wagon' || vd.movementType === 'horseDrawn') return 'No ATMM against a wagon (ASLRB C13.7 EXC)';
  if (isMotorcycleDef(vd)) return 'No ATMM against a motorcycle (ASLRB C13.7 EXC)';
  return null;
}

/** Why an attack's attackers may not make the ATMM Checks `atmm` names (ASLRB C13.7, C13.73), or null. */
export function atmmIllegal(env: QueryEnv, attackers: PieceId[], atmm: PieceId[], v: PieceId): string | null {
  if (new Set(atmm).size !== atmm.length || atmm.some((u) => !attackers.includes(u))) return 'Only the units of the attack make its ATMM Checks';
  for (const u of atmm) {
    const why = atmmUnitIllegal(env, u, v);
    if (why) return why;
  }
  // 13.73: "If a SMC attempts an ATMM Check dr, no unit attacking with it may make an ATMM Check dr of its own."
  if (atmm.length > 1 && atmm.some((u) => !!smc(env, pieceOf(env, u)))) return 'A SMC making an ATMM Check makes it for the attack: no unit with it checks too (ASLRB C13.73)';
  return null;
}

/** The attackers of a CC attack on vehicle `v` able to make an ATMM Check: the MMC, or else the SMC (ASLRB C13.7, C13.73). */
export function atmmCandidates(env: QueryEnv, attackers: PieceId[], v: PieceId): PieceId[] {
  const able = attackers.filter((u) => !atmmUnitIllegal(env, u, v));
  const mmcs = able.filter((u) => !!mmc(env, pieceOf(env, u)));
  return mmcs.length ? mmcs : able.slice(0, 1);
}

function atmmChecks(ctx: Ctx, _side: SideId, attackers: PieceId[], v: PieceId, atmm: PieceId[]) {
  let placed = false;
  for (const u of atmm) {
    if (!attackers.includes(u) || atmmUnitIllegal(ctx, u, v)) continue;
    const { drm, notes } = atmmCheckDrm(ctx, u, v);
    const dr = ctx.roll(`ATMM Check by ${u}: dr ≤ ${ATMM_NEED - drm}`, 1).total;
    const final = dr + drm;
    const result: AtmmCheckEvent['result'] = dr === 6 ? 'pinned' : final <= ATMM_NEED ? 'placed' : 'none';
    ctx.emit(ATMM_CHECK_EVENT, { unit: u, vehicle: v, dr, drm, final, notes, result } satisfies AtmmCheckEvent);
    if (result === 'pinned') setTags(ctx, u, { [T.pinned]: true });
    if (result === 'placed') placed = true;
  }
  return placed ? { drm: ATMM_DRM, label: '-3 ATMM (ASLRB C13.7)' } : null;
}

export const aslAtmmModule: RuleModule = {
  id: 'asl.atmm',
  ref: 'ASLRB C13.7-C13.74',
  summary: 'Anti-Tank Magnetic Mines: German Infantry from 1944 make an ATMM Check before a CC attack on a vehicle; 1-3 gives -3, an Original 6 pins.',
  install(r) {
    r.event<AtmmCheckEvent>({ type: ATMM_CHECK_EVENT, apply() {} });
    r.contribute({ id: 'asl.atmm.illegal', query: 'cc.atmmIllegal', ref: 'ASLRB C13.7, C13.73', apply: (_v, { attackers, atmm, vehicle: v }, env) => atmmIllegal(env, attackers, atmm, v) });
    // `legal()` lists each CC attack on a vehicle also with the ATMM Checks its attackers may make.
    r.contribute({
      id: 'asl.atmm.options',
      query: 'cc.options',
      ref: 'ASLRB C13.7',
      apply(v, _c, env) {
        const extra = v
          .filter((at) => !at.atmm && at.targets.length === 1 && !!env.state.pieces[at.targets[0]!] && isVehicleDef(defOf(env, env.state.pieces[at.targets[0]!]!)))
          .map((at) => ({ at, who: atmmCandidates(env, at.attackers, at.targets[0]!) }))
          .filter((x) => x.who.length > 0)
          .map((x) => ({ ...x.at, atmm: x.who }));
        return [...v, ...extra];
      },
    });
    r.procedure<VehicleCcAtmmFn>(VCC_ATMM, () => (ctx, side, attackers, v, atmm) => atmmChecks(ctx, side, attackers, v, atmm));
  },
};
