import type { HexId, Piece, PieceId, QueryEnv } from '@asl/engine';
import { defOf, hexOf, isVehicleDef, swHeldBy } from '../common/pieces';
import type { SwDef, VehicleDef } from '../common/statics';
import { pieceOf } from '../sk1/status';
import { T2 } from '../sk2/status';
import { stepAt } from '../sk2/ammo';

/**
 * Tag keys of the SK3 vehicle rules (on vehicle pieces). The Main Armament's Covered Arc is SK2's
 * `ca` tag (the Turret Covered Arc of a turreted vehicle, the VCA of a non-turreted one), so the
 * ordnance code's arc handling applies to a vehicle unchanged; `vca` is the hull's arc.
 */
export const T3 = {
  /** Vehicle Covered Arc: the hexspine the front of the vehicle points at, 0–5 (SK4 3.2.4). */
  vca: 'vca',
  /** Crew Exposed (SK4 7.7); absent = Buttoned Up. */
  ce: 'ce',
  /** In Motion (SK4 3.3.2): ended its MPh moving, or made a Motion Status attempt. */
  motion: 'motion',
  /** Entered a new hex, or began or ended its MPh in Motion, this Player Turn: a moving target (3.3.2). */
  movingTarget: 'movingTarget',
  /** Bogged or Mired (SK4 7.6). */
  bog: 'bog',
  /** Immobilized (SK4 7.10): never moves again. */
  immob: 'immob',
  /** Dug in at setup by SSR (S28 SSR 3): never leaves its hex or changes its VCA. */
  dugIn: 'dugIn',
  /** Shocked, or under an Unconfirmed Kill counter (SK4 7.10). */
  shock: 'shock',
  /** Stunned this Player Turn ('fresh'), or carrying the +1 Stun counter for the rest of the game ('plus1'). */
  stun: 'stun',
  /** The `stun` counter is a STUN (SK4 7.10; ASLRB D5.34), written in capitals, as against a Stun: set with the Recall, never removed. */
  stunRecall: 'stunRecall',
  /** Recalled (SK4 7.10): must leave the map by the shortest route. */
  recall: 'recall',
  /** A wreck (SK4 7.4): the counter stays on the map flipped. */
  wreck: 'wreck',
  /** The phase in which the crew last went CE or BU voluntarily (once per phase, 7.7). */
  ceChanged: 'ceChanged',
  /** Used its smoke dispenser this Player Turn (7.5). */
  smokeUsed: 'smokeUsed',
  /** Main Armament permanently disabled (7.2). SK1's `malf` tag on the vehicle is a malfunctioned MA. */
  maDisabled: 'maDisabled',
  /** Low Ammo (7.2.1): the MA's B# is one less than the circled number and a further B# result disables it. */
  lowAmmo: 'lowAmmo',
  /** Fired Bounding First Fire this MPh (3.3.2.2): no Advancing Fire unless only the MA fired and kept ROF. */
  bff: 'bff',
  /** A vehicular MG piece: permanently disabled (7.8). */
  mgDisabled: 'mgDisabled',
  /** Stalled on a Mechanical Reliability DR of 11 (Russian Vehicle Note M) this MPh. */
  stalled: 'stalled',
  /** The MP trail of its last move this Player Turn (JSON), for "MP spent in the firer's LOS" after the move (case 24). */
  mpTrail: 'mpTrail',
  /** Fired Bounding First Fire with only the MA and kept ROF: one more shot in the AFPh (SK4 3.5). */
  bffRof: 'bffRof',
  /** Full ASL: Abandoned, its crew outside in counter form (ASLRB D5.41, D5.5): it may not move or fire. Never in the Starter Kit. */
  abandoned: 'abandoned',
  /**
   * Full ASL: its Inherent crew broke inside it, attacked through an unarmored Target Facing (ASLRB D5.311); it takes counter
   * form beneath the vehicle at its next RtPh. Never in the Starter Kit.
   */
  crewBroken: 'crewBroken',
} as const;

export const vehicle = (env: QueryEnv, p: Piece): VehicleDef | null => {
  const d = defOf(env, p);
  return isVehicleDef(d) ? d : null;
};

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * The vehicle type a piece that is no vehicle moves as, or null: full ASL, a 5/8" Dummy stack moving as the vehicle it
     * claims (ASLRB A12.11; Q&A [K33] to A9.8 & A12.11). Null in the Starter Kit.
     */
    'vehicle.movesAs': { ctx: { piece: PieceId }; value: VehicleDef | null };
    /** The VCA of a moving piece that carries none of its own (full ASL: a 5/8" Dummy stack's Covered Arc, ASLRB A12.11); 0 otherwise. */
    'vehicle.moverVca': { ctx: { piece: PieceId }; value: number };
    /**
     * Whether the vehicle is manned by an Inherent crew that can check morale, bail out, survive or abandon it (SK4 7.9: every
     * vehicle). Full ASL: an unarmed vehicle has only an Inherent Driver "who never leaves the vehicle and is never treated
     * as a crew" (ASLRB D5.1).
     */
    'vehicle.hasInherentCrew': { ctx: { vehicle: PieceId }; value: boolean };
  }
}

/** Whether the vehicle has an Inherent crew (`vehicle.hasInherentCrew`): always in the Starter Kit. */
export const vehicleHasCrew = (env: QueryEnv, id: PieceId): boolean => env.query('vehicle.hasInherentCrew', { vehicle: id }, true);

/** The vehicle type whose MP, costs and Covered Arc rules a moving piece follows: its own, or the one it moves as (`'vehicle.movesAs'`). */
export const moverDef = (env: QueryEnv, p: Piece): VehicleDef | null => vehicle(env, p) ?? env.query('vehicle.movesAs', { piece: p.id }, null);

/**
 * The vehicle's smoke dispenser at the scenario date, with its usage number then (SK4 7.5), or undefined when it has
 * none yet: "sD becomes available in 1944—as signified by the superscript '4+'" (SK4 Japanese Vehicle Notes).
 */
export function smokeDispenser(env: QueryEnv, d: VehicleDef): { kind: 'sD' | 'sM' | 'sP' | 'sN'; n: number } | undefined {
  for (const s of d.smoke ?? []) {
    const n = s.steps ? stepAt(env, s.steps) : s.n;
    if (n !== null) return { kind: s.kind, n };
  }
  return undefined;
}

/** A dispenser as the counter back shows it, its dates spelt out: "sD5", "sN7 (1944+) / 8 (1945+)". */
export function smokeDispenserLabel(s: NonNullable<VehicleDef['smoke']>[number]): string {
  const when = (f: { year: number; month?: number } | undefined) => (f ? ` (${f.month ? `${f.month}/` : ''}${f.year}+)` : '');
  if (!s.steps?.length) return `${s.kind}${s.n}`;
  return s.steps.map((st, i) => `${i ? '' : s.kind}${st.n}${when(st.from)}`).join(' / ');
}
export const vehicleById = (env: QueryEnv, id: PieceId): Piece => {
  const p = pieceOf(env, id);
  if (!vehicle(env, p)) throw new Error(`${id} is not a vehicle`);
  return p;
};

export const isWreck = (p: Piece) => p.tags[T3.wreck] === true;
export const isCe = (p: Piece) => p.tags[T3.ce] === true;
/**
 * Whether vehicle `v`'s crew mans its AAMG now: only while Crew Exposed (SK4 7.8; ASLRB D1.83), or only while Buttoned Up for
 * a remote-controlled AAMG (`vehicle.aamgRemote`: full ASL German Multi-Applicable Vehicle Note O).
 */
export const aamgManned = (env: QueryEnv, v: Piece): boolean => (env.query('vehicle.aamgRemote', { vehicle: v.id }, false) ? !isCe(v) : isCe(v));
export const inMotion = (p: Piece) => p.tags[T3.motion] === true;
export const isMovingTarget = (p: Piece) => p.tags[T3.movingTarget] === true;
export const isImmobile = (p: Piece) => p.tags[T3.immob] === true || p.tags[T3.bog] !== undefined || isWreck(p);
export const isBogged = (p: Piece) => p.tags[T3.bog] !== undefined;
export const isShocked = (p: Piece) => p.tags[T3.shock] !== undefined;
export const isStunned = (p: Piece) => p.tags[T3.stun] === 'fresh';
export const hasStunPlus1 = (p: Piece) => p.tags[T3.stun] === 'plus1';
export const isRecalled = (p: Piece) => p.tags[T3.recall] === true;
export const hasSTUN = (p: Piece) => p.tags[T3.stunRecall] === true;
/** A stun's word as the rulebook writes it: a STUN in capitals, a Stun in title case, never mixed (SK4 7.10; ASLRB D5.34). */
export const stunWord = (p: Piece, word: 'Stun' | 'Stunned') => (hasSTUN(p) ? word.toUpperCase() : word);
/** The label of a Stunned vehicle's counter: `word` while the counter is fresh, "Stun +1" once it has flipped, in the case of `stunWord`. */
export const stunLabel = (p: Piece, word: 'Stun' | 'Stunned' = 'Stunned') => (hasStunPlus1(p) ? `${stunWord(p, 'Stun')} +1` : stunWord(p, word));
/** The hull's Covered Arc (hexspine 0–5). */
/** The hull turn a vehicle made this phase to fire a bow weapon, kept on it (SK4 7.8; `sk3.vehicleFire`, `sk3.vehicleMg`). */
export const BOW_TURN = { phase: 'vcaTurnPhase', spines: 'vcaTurnSpines', paid: 'vcaTurnPaid' } as const;
/**
 * The turret turn a vehicle made this phase, kept on it with the turret weapons that have paid its Case A (ASLRB D3.51;
 * `sk3.vehicleMg`); a Smoke Mortar's CA change in the opponent's MPh records one that no weapon has paid (ASLRB D13.32).
 */
export const TCA_TURN = { phase: 'tcaTurnPhase', spines: 'tcaTurnSpines', paid: 'tcaTurnPaid' } as const;
export const vcaOf = (p: Piece): number => (p.tags[T3.vca] as number | undefined) ?? 0;
/** The VCA of the piece that moves as a vehicle (`moverDef`): its own, or what `'vehicle.moverVca'` gives one that has none. */
export const moverVca = (env: QueryEnv, p: Piece): number => (p.tags[T3.vca] as number | undefined) ?? env.query('vehicle.moverVca', { piece: p.id }, 0);
/** The turret's Covered Arc: SK2's `ca` tag for a turreted vehicle, the VCA otherwise. */
export const tcaOf = (env: QueryEnv, p: Piece): number => (vehicle(env, p)?.turret === 'NT' ? vcaOf(p) : ((p.tags[T2.ca] as number | undefined) ?? vcaOf(p)));
/** A vehicle whose crew can act: not a wreck, not Shocked, not Stunned this turn, not Abandoned, its crew not broken (full ASL). */
export const crewCanAct = (p: Piece) => !isWreck(p) && !isShocked(p) && !isStunned(p) && !isAbandoned(p) && p.tags[T3.crewBroken] !== true;
/** Abandoned (full ASL, ASLRB D5.41, D5.5): no Inherent crew; "may not move or fire". */
export const isAbandoned = (p: Piece) => p.tags[T3.abandoned] === true;
/** Why an Abandoned vehicle cannot `what` (ASLRB D5.41), for the reasons that name a Shocked or Stunned crew. */
export const abandonedReason = (what: string) => `An Abandoned vehicle has no crew to ${what} (ASLRB D5.41)`;
/** Why a vehicle whose crew broke inside it cannot `what` (full ASL, ASLRB D5.311: it "may not move or fire" and routs out at its RtPh). */
export const crewBrokenReason = (what: string) => `Its crew is broken inside it and cannot ${what} (ASLRB D5.311)`;
/** Mobile (SK4 2.0): a Good Order vehicle neither Immobilized, Bogged, Shocked nor Stunned. */
export const isMobile = (p: Piece) => !isImmobile(p) && crewCanAct(p);

/** Every vehicle piece of a side on the map (wrecks included unless `mobileOnly`). */
export const vehiclesOf = (env: QueryEnv, side?: string, mobileOnly = false): Piece[] =>
  Object.values(env.state.pieces)
    .filter((p) => (side === undefined || p.side === side) && p.loc.kind !== 'eliminated' && vehicle(env, p) && (!mobileOnly || !isWreck(p)))
    .sort((a, b) => (a.id < b.id ? -1 : 1));

/** The vehicle a piece is part of (a vehicular MG's holder), or the piece itself. */
export const vehicleOfPart = (env: QueryEnv, p: Piece): Piece | null => {
  if (vehicle(env, p)) return p;
  if (p.loc.kind === 'held') {
    const h = env.state.pieces[p.loc.by];
    return h && vehicle(env, h) ? h : null;
  }
  return null;
};

export type VehicleMgKind = 'bmg' | 'cmg' | 'aamg' | 'rmg';
const MG_TYPE: Record<VehicleMgKind, SwDef['type']> = { bmg: 'BMG', cmg: 'CMG', aamg: 'AAMG', rmg: 'RMG' };

/** A vehicle's MG pieces by kind (SK4 7.8), those it still has. */
export function vehicleMgs(env: QueryEnv, v: PieceId): Partial<Record<VehicleMgKind, Piece>> {
  const out: Partial<Record<VehicleMgKind, Piece>> = {};
  for (const w of swHeldBy(env.state, v)) {
    const d = defOf(env, w);
    if (d.kind !== 'sw' || !d.fixed) continue;
    // A secondary AAMG (full ASL, `SwDef.secondaryAamg`) is not the vehicle's AAMG: `secondaryAamgs` lists it.
    if (d.secondaryAamg) continue;
    for (const k of Object.keys(MG_TYPE) as VehicleMgKind[]) if (MG_TYPE[k] === d.type) out[k] = w;
  }
  return out;
}

/** Full ASL: a vehicle's secondary AAMG pieces (ASLRB U.S. Multi-Applicable Vehicle Notes E, H, I); none in the Starter Kit. */
export function secondaryAamgs(env: QueryEnv, v: PieceId): Piece[] {
  return swHeldBy(env.state, v).filter((w) => {
    const d = defOf(env, w);
    return d.kind === 'sw' && !!d.fixed && !!d.secondaryAamg;
  });
}

/**
 * The turret Rear MG and the MA never fire in one phase (ASLRB D1.82: a turret Rear MG "may not be used ... in the same
 * phase in which the MA fires"). SK4 7.8 still ties every vehicular MG to "the same fire phase as the vehicle's MA
 * (counting MPh and DFPh as one)" and forfeits it in the others but the CCPh. Combined: 7.8 is judged by that fire-phase
 * class (the MG fire markers), D1.82 by the phase itself, so each vehicle records the phase (turn, ATTACKER, phase) in
 * which its MA (a To Hit shot or its IFE) and its turret RMG last fired: `maFiredPhase`, `rmgFiredPhase`. In a Player
 * Turn in which the MA fires the turret RMG thus fires only in the CCPh, except in the one case the two rules leave
 * open: MA in the MPh (Defensive First Fire), turret RMG in the DFPh, or the other way round, which 7.8 counts as one
 * fire phase and D1.82, read as written, as two. A hull RMG (D1.81, an NT vehicle's) is a BMG and not bound by D1.82.
 */
export const FIRED_PHASE = { ma: 'maFiredPhase', rmg: 'rmgFiredPhase' } as const;
export const firePhaseKeyOf = (env: QueryEnv) => `${env.state.turn}${env.state.attacker}${env.state.phase}`;
/** Whether the vehicle's MA (`ma`) or turret RMG (`rmg`) has fired in the current phase (ASLRB D1.82). */
export const firedThisPhase = (env: QueryEnv, v: Piece, what: keyof typeof FIRED_PHASE) => v.tags[FIRED_PHASE[what]] === firePhaseKeyOf(env);

/** The def id of a vehicle's MG piece (generated by the content package from the vehicle's `mg`). */
export const vehicleMgDefId = (vehicleDefId: string, kind: VehicleMgKind) => `${vehicleDefId}.${kind}`;

/** The hex a vehicle (or a part of one) is in. */
export const vehicleHex = (env: QueryEnv, p: Piece): HexId | null => hexOf(env.state, p);
