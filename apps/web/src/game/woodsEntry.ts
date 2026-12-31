import type { Action, HexId, QueryEnv } from '@asl/engine';
import { isCz, moverDef, terrainOf, vehicleEntryTerrain, type MoveState } from '@asl/rules';

/*
 * A Fully Tracked vehicle moving into woods chooses its cost (SK4 1.1.1, ASLRB B13.41, B13.42): half its MP allotment with
 * a Bog Check DRM, or all its MP without it. The half-MP step is the plain step's cost, which also carries what the hex adds
 * on top (D2.14: one MP per wreck or vehicle already there; Smoke; a climb), so the choice is offered for any woods hex
 * entered off the road, not only where the step costs exactly half the printed allotment.
 */

export interface WoodsChoice {
  /** The plain step's cost: half the MP allotment plus what the hex adds (D2.14). */
  half: number;
  /** The MP the vehicle has left, which the all-MP entry declares. */
  left: number;
  /** Why the all-MP entry is refused now (the vehicle has moved, ASLRB D2.7), or null. */
  allErr: string | null;
  /** The Bog Check DRM of each entry; null for a Dummy stack moving as a vehicle (A12.11: no vehicle to bog). */
  bogHalf: number | null;
  bogAll: number | null;
}

/**
 * The half/all choice for the moving vehicle's step into `hex`, or null when the step offers none: not a Fully Tracked
 * vehicle, not woods, along the road (B13.41 "without using Road"), or with half its allotment or less left (the plain step
 * is then already the all-MP entry, B13.41). `check` is the session's validation of an action.
 */
export function woodsChoice(env: QueryEnv, ms: MoveState | null, hex: HexId, legal: Action[], check: (a: Record<string, unknown>) => string | null): WoodsChoice | null {
  if (!ms?.vehicle || !(ms.hex || ms.off) || !legal.some((a) => a.type === 'move.step' && a['to'] === hex)) return null;
  const v = env.state.pieces[ms.units[0]!];
  const vd = v && moverDef(env, v);
  if (!v || !vd || !vd.tracked || terrainOf(env, hex).id !== 'woods' || vehicleEntryTerrain(env, ms, hex) !== 'woods') return null;
  const left = (ms.allowance[v.id] ?? 0) - (ms.spent[v.id] ?? 0);
  const half = env.query('move.stepCost', { ms, to: hex }, 0);
  if (left <= vd.mp / 2 || half >= left) return null;
  const dummy = isCz(v);
  const bog = (halfMp: boolean) => (dummy ? null : env.query('vehicle.bogDrm', { vehicle: v.id, hex, halfMp }, 0));
  return { half, left, allErr: check({ type: 'move.step', to: hex, declared: left }), bogHalf: bog(true), bogAll: bog(false) };
}
