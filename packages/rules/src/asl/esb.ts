import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import type { VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { moveInternals, moveState, type VehicleMoveState } from '../sk1/movement';
import { pieceOf, setTags } from '../sk1/status';
import { T3, isImmobile, isRecalled, moverDef } from '../sk3/status';
import { enemyAfvStopBar } from '../sk3/enemyAfvHex';
import { isEntrenchedVehicle } from './entrenchments';
import { hdMustStopIllegal } from './hdManeuver';
import { platoonMoving } from './platoonMove';

/*
 * Excessive Speed Breakdown (ASLRB D2.5), full ASL only (the Starter Kit has none):
 * "A tracked vehicle may attempt once per MPh (at any point during its move) to exceed its land MP allotment at the risk of
 * Immobilization. The maximum MP gain is limited to one-fourth (FRD) of the vehicle's printed MP allotment." The ESB DR adds
 * +1 per extra MP sought (FRD), +1 per MP (FRU) for a red MP allotment, and the manufacturer's nationality DRM (U.S./Czech 0,
 * Russian/Chinese +1, British/German +2, French/Italian/others +3: `esbDrm`, read from the Vehicle Listing). A Final DR ≤ 11
 * gains the MP, for one hex or several; ≥ 12 Immobilizes it where it is (a moving target still if it had entered a new hex
 * this MPh or began it in Motion: the tags it has keep that).
 * - D2.5 does not say whether a halftrack is tracked; halftracks are taken as tracked here.
 * - NA after an ALL-MP entry (D2.7 "further movement is NA even if ESB ... is declared"; Q&A [An92]), offboard (Q&A to
 *   A2.51), in an enemy AFV's hex the vehicle may not stay in (D2.6 "may not attempt ESB in that hex"), and for a
 *   Recalled AFV (D5.341 "ESB attempts are NA").
 * - Amphibious movement (Q&A to D2.5): "No – but it could be used to gain land MP in the same turn that it uses amphibious
 *   MP": refused afloat (`vehicle.esbIllegal`, the amphibian module), allowed once back on land. An ALL-MP Drift crossing
 *   (E3.752) bars it as D2.7's ALL-MP entry does (the Drift module). A platoon member using Platoon Movement may not
 *   attempt ESB (D14.21).
 */
export const ESB_EVENT = 'asl.esb';
export interface EsbEvent {
  vehicle: PieceId;
  mp: number;
  dr: [number, number];
  drm: number;
  final: number;
  result: 'gained' | 'immobilized';
}

const BY_LETTER: Record<string, number> = { a: 0, t: 0, r: 1, b: 2, g: 2, f: 3, i: 3 };
const BY_NATIONALITY: Record<string, number> = { am: 0, ru: 1, ch: 1, br: 2, ge: 2 };

/**
 * The manufacturer's ESB DRM (ASLRB D2.5 table, "by the nationality DRM of the vehicle's manufacturer (not its crew)"): the
 * Listing's value if it has one, else the piece name's "(a)", "(t)", "(r)", "(b)", "(g)", "(f)" or "(i)" (Chapter H: a
 * captured or Lend-Lease piece's "(a)" "stands for 'American' for ESB purposes"), else the counter's nationality.
 */
export function esbNationalityDrm(d: VehicleDef): number {
  if (d.esbDrm !== undefined) return d.esbDrm;
  const letter = /\(([atrbgfi])\)/.exec(d.name ?? '')?.[1];
  if (letter) return BY_LETTER[letter]!;
  return BY_NATIONALITY[d.nationality] ?? 3;
}

/** The most MP an ESB may seek: a fourth (FRD) of the printed allotment. */
export const esbMax = (d: VehicleDef): number => Math.floor(d.mp / 4);

/** The ESB DRM for `mp` sought (ASLRB D2.5): +1 per MP, FRD (FRU for a red MP allotment), plus the nationality DRM. */
export const esbDrm = (d: VehicleDef, mp: number): number => (d.redMp ? Math.ceil(mp) : Math.floor(mp)) + esbNationalityDrm(d);

/** Why the moving vehicle may not attempt ESB for `mp` now, or null. */
declare module '@asl/engine' {
  interface QueryCatalog {
    /** Why the moving `vehicle` may not attempt ESB for a reason of its own kind, or null (amphibians in water, Q&A to D2.5). */
    'vehicle.esbIllegal': { ctx: { vehicle: PieceId }; value: string | null };
  }
}

export function esbIllegal(env: QueryEnv, mp?: number): string | null {
  if (env.state.phase !== 'MPh') return 'Not the Movement Phase';
  const ms = moveState(env);
  if (!ms?.vehicle || !ms.units[0]) return 'No vehicle is moving';
  const p = pieceOf(env, ms.units[0]!);
  const d = moverDef(env, p);
  if (!d) return 'Not a vehicle';
  if (!d.tracked && d.movementType !== 'halftrack') return 'Only a tracked vehicle may attempt Excessive Speed Breakdown (ASLRB D2.5)';
  if (platoonMoving(env, p.id)) return 'Platoon Movement: no Excessive Speed Breakdown (ASLRB D14.21)';
  if (ms.vehicle.esbTried) return 'Excessive Speed Breakdown once per MPh (ASLRB D2.5)';
  if (ms.halted || ms.vehicle.ending) return 'The vehicle has ended its move';
  const hd = hdMustStopIllegal(env, p.id);
  if (hd) return hd;
  if (isImmobile(p)) return 'An Immobilized or Bogged vehicle may not';
  const own = env.query('vehicle.esbIllegal', { vehicle: p.id }, null);
  if (own) return own;
  // It never moves: no MP to gain (B27.52; a Dug-In AFV, D9.54).
  if (isEntrenchedVehicle(env, p)) return 'Beneath the trench it never moves (ASLRB B27.52)';
  if (p.tags[T3.dugIn]) return 'A dug-in vehicle never moves';
  if (isRecalled(p)) return 'A Recalled AFV may not attempt Excessive Speed Breakdown (ASLRB D5.341)';
  if (!ms.hex) return 'Not while offboard (Q&A to ASLRB A2.51)';
  if (ms.vehicle.freeStop) return 'Entered at all its MP: no further movement, even by ESB (ASLRB D2.7)';
  if (ms.vehicle.minimumMove) return 'A Minimum Move ends in Motion: no ESB after it (ASLRB D2.15, D2.7)';
  if (enemyAfvStopBar(env, ms, p)) return "It may not remain in this enemy AFV's hex, so it may not attempt ESB here (ASLRB D2.6)";
  if (esbMax(d) < 1) return 'A fourth of its printed MP is less than 1 (ASLRB D2.5)';
  if (mp !== undefined) {
    if (!(mp > 0) || mp * 2 !== Math.round(mp * 2)) return 'Name the MP sought, in halves';
    if (mp > esbMax(d)) return `At most ${esbMax(d)} MP, a fourth (FRD) of its printed ${d.mp} (ASLRB D2.5)`;
  }
  return null;
}

export const aslEsbModule: RuleModule = {
  id: 'asl.esb',
  ref: 'ASLRB D2.5',
  summary: 'Excessive Speed Breakdown: a tracked vehicle seeks up to a fourth of its MP once per MPh, Immobilized on a Final DR of 12 or more.',
  requires: ['sk1.status'],
  install(r) {
    r.event<EsbEvent>({ type: ESB_EVENT, apply() {} });
    r.action<Action & { type: 'vmove.esb'; mp: number }>({
      type: 'vmove.esb',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (esbIllegal(env)) return [];
        const d = moverDef(env, pieceOf(env, moveState(env)!.units[0]!))!;
        return Array.from({ length: esbMax(d) }, (_, i) => ({ type: 'vmove.esb' as const, mp: i + 1 }));
      },
      validate: (env, a) => esbIllegal(env, a.mp),
      resolve(ctx: Ctx, a) {
        const ms = moveState(ctx)!;
        const p: Piece = pieceOf(ctx, ms.units[0]!);
        const d = moverDef(ctx, p)!;
        const roll = ctx.roll(`ESB for ${p.id} (${a.mp} MP)`);
        const drm = esbDrm(d, a.mp);
        const final = roll.total + drm;
        const ok = final <= 11;
        ctx.emit<EsbEvent>(ESB_EVENT, { vehicle: p.id, mp: a.mp, dr: roll.dice as [number, number], drm, final, result: ok ? 'gained' : 'immobilized' });
        const cur = moveState(ctx)!;
        const vehicleState: VehicleMoveState = { ...cur.vehicle!, esbTried: true };
        if (ok) {
          ctx.emit('sk1.move.state', { state: { ...cur, allowance: { ...cur.allowance, [p.id]: cur.allowance[p.id]! + a.mp }, vehicle: vehicleState } });
          moveInternals.reAskMover(ctx);
          return;
        }
        setTags(ctx, p.id, { [T3.immob]: true, [T3.motion]: null });
        ctx.emit('sk1.move.state', { state: { ...cur, halted: true, vehicle: { ...vehicleState, stopped: true, started: false } } });
        moveInternals.reAskMover(ctx);
      },
    });
  },
};
