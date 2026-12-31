import type { Action, Ctx, Decision, GameEvent, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { Layer } from '@asl/engine';
import { byId, statics, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import type { SwDef, VehicleDef } from '../common/statics';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { FP, type FireDeclaration, type FireMode, type FireResolvedFn } from '../sk1/fire';
import { PHASE_FIRE_MODE, phaseOwner } from '../sk1/firePhases';
import { FIRST_FIRE, moveState } from '../sk1/movement';
import { T, fireMarker, inMelee, pieceOf, setTags, sideNationalities } from '../sk1/status';
import { scenarioDate } from '../sk2/ammo';
import { ordnanceOf } from '../sk2/status';
import { weaponKillsOrShocksOnFive } from '../sk3/enemyAfvHex';
import { T3, isAbandoned, isShocked, isStunned, isWreck, vehicle } from '../sk3/status';
import { freshId } from './freshId';
import { passengersOf, ppAboard, ppCapacity } from './passengers';
import { CARRIED_REMOVED, carriedAt } from './removal';
import { NO_CAPTURED_PENALTY } from './scrounge';

/*
 * A vehicle's inherent SW fired by its Inherent crew (ASLRB Chapter H, U.S. Multi-Applicable Vehicle Note Z; German Vehicle
 * Note 65; the Carrier C's PIAT, British Vehicle Note 64 and Q&A to D5.42 & D6.631). Full ASL only.
 *
 * - Note Z: "This vehicle starts each scenario carrying one BAZ of the latest model ... which does apply to the vehicle's PP
 *   capacity (D6.1) when it takes counter form. (Thus it must remain inherent if the vehicle currently has no unused PP
 *   capacity.) In a single Player Turn the Inherent crew may fire either the vehicle's normal armament or the BAZ (as per
 *   C13.8-.81). Otherwise, the BAZ may only be removed (D6.631) by the crew or a Passenger ..., or Scrounged (D10.5). These
 *   principles also apply to the inherent SW in the German SPW 251/10 (German Vehicle Note 65)": its ATR, or from 9/43 its PSK.
 * - Q&A to D5.42 & D6.631 (the Carrier C PIAT): "Must the PIAT take counter form when it is fired by the inherent Crew from the
 *   vehicle? A. It must take counter form to fire, thus requiring that there be room for the 1PP"; and once in counter form
 *   "they become inherent again" rather than remaining counters.
 *
 * How it is played:
 * - `inherentSw.form` (a wheel entry on the vehicle, in a friendly fire phase or Defensive First Fire): the inherent SW takes
 *   counter form, a SW piece the vehicle holds (`INHERENT_FORM` = the vehicle's id, the vehicle's `INHERENT_FORM_SW` = the
 *   piece), counted against the Passenger PP (`vehicle.ppCapacity` less its PP). Refused without that unused PP, before the
 *   SW's date, once Removed, with the crew unable to act (Stunned, Shocked, broken, Abandoned, in Melee), or once the crew has
 *   fired the vehicle's normal armament this Player Turn.
 * - The counter is fired through the ordnance rules as any SW, the vehicle (its Inherent crew) its firer. "As per C13.8-.81":
 *   a BAZ/PSK from inside a vehicle fires only with the Desperation penalty (`ordnance.backblastAt`), and its Backblast attack
 *   falls on the vehicle's Passengers (`ordnance.backblastVictims`), not on the Inherent crew, as for a Passenger's shot
 *   (`asl/prcOrdnance.ts`). From a moving, Non-Stopped or Motion vehicle its To Hit DR takes Case C as a non-Stabilized NT
 *   Gun's and C4, as a Passenger's does (Q&A to C5.35, C13.8 & D6.1; `passengerCaseC`). The ATR and PIAT have no Backblast.
 * - Either/or in a Player Turn: the vehicle's `INHERENT_SW_FIRED` records which the crew fired ('sw' or 'armament'); the
 *   other is refused until the next Player Turn begins (the MA by `ordnance.maIllegal`, its MG, FT and IFE by `fire.illegal`).
 * - At the end of the phase the counter becomes inherent again (`turn.phaseEnded`). One its X# eliminated is gone from the
 *   vehicle for good (`CARRIED_REMOVED`, as a Removed one is).
 * - Bounding First Fire (D3.3): in its own MPh the moving vehicle's crew may give it counter form and fire it, as the
 *   vehicle's own weapon (`vehicle.bffWeapon`); the vehicle becomes a Bounding First Firer. It is inherent again at the MPh's
 *   end.
 * - A counter-form SW that malfunctioned stays malfunctioned as the vehicle's inherent SW (`CARRIED_MALF`): it takes counter
 *   form again only to be repaired (A9.72, D3.7: "a malfunctioned weapon may be repaired ... by its crew"), in the RPh by the
 *   Inherent crew, on the SW's repair number; X# eliminates it (`asl/swRepair.ts` with the counter as the crew's).
 * - Stopping in an enemy AFV's hex (D2.6): Q&A to D2.6 & D6.1-.2, "Can a vehicle whose MA cannot comply with D2.6, stop in an
 *   enemy AFV's hex if the vehicle's Inherent crew has access to an inherent SW of the vehicle and that SW can comply with
 *   D2.6? ... A. Yes" (a Passenger's or Rider's SW: No). Access: the SW is aboard (not Removed), not malfunctioned, and could
 *   take counter form for want of no PP (Note Z: else "it must remain inherent"), or is in counter form now. It complies when
 *   its HEAT (the ATR's AP) destroys or Shocks the AFV on an Original TK DR of 5 from the hexside of entry
 *   (`vehicle.killsOnFive`; `sk3/enemyAfvHex.ts`).
 */

/** SW tag: the vehicle whose inherent SW this counter is, while in counter form. */
export const INHERENT_FORM = 'inherentForm';
/** Vehicle tag: the counter its inherent SW is in, while in counter form. */
export const INHERENT_FORM_SW = 'inherentFormSw';
/** Vehicle tag: what its Inherent crew fired this Player Turn, `sw` (the inherent SW) or `armament` (its normal armament). */
export const INHERENT_SW_FIRED = 'inherentSwFired';
/** Vehicle tag: its inherent SW malfunctioned in counter form. */
export const CARRIED_MALF = 'carriedMalf';
export const INHERENT_FORM_EVENT = 'asl.inherentSw.form';
/** The reason of the `piece.eliminated` that takes the counter back to inherent form. */
export const INHERENT_AGAIN = 'inherent again (Q&A to ASLRB D5.42 & D6.631)';

export type InherentSwAction = Action & { type: 'inherentSw.form'; vehicle: PieceId };

const removedKinds = (v: Piece): string[] => (typeof v.tags[CARRIED_REMOVED] === 'string' && v.tags[CARRIED_REMOVED] ? (v.tags[CARRIED_REMOVED] as string).split(',') : []);

/** The SW counter an inherent SW of `kind` takes the form of: the vehicle nationality's, a BAZ of the latest model (C13.1). */
export function inherentSwDef(env: QueryEnv, d: VehicleDef, kind: string): string | null {
  const counters = statics(env).counters;
  if (kind === 'BAZ') {
    const y = scenarioDate(env).year ?? 1943;
    for (let yy = Math.min(45, Math.max(43, y - 1900)); yy >= 43; yy--) if (counters[`${d.nationality}.BAZ${yy}`]) return `${d.nationality}.BAZ${yy}`;
    return null;
  }
  return counters[`${d.nationality}.${kind}`] ? `${d.nationality}.${kind}` : null;
}

/** The inherent SW kind `v` carries now (none Removed), or null. */
export function inherentSwOf(env: QueryEnv, v: Piece): string | null {
  const d = vehicle(env, v);
  if (!d?.carriedSw?.length) return null;
  const k = carriedAt(env, d);
  return k && !removedKinds(v).includes(k) ? k : null;
}

/** The fire mode the inherent SW would fire in now for `side`, or null when it may take counter form for no shot. */
function formMode(env: QueryEnv, side: SideId, d?: Decision, vid?: PieceId): FireMode | null {
  const ph = env.state.phase;
  if (ph === 'MPh') {
    if (side !== env.state.attacker) return !d || d.kind === FIRST_FIRE ? 'first' : null;
    // The moving vehicle's crew fires it as its Bounding First Fire (D3.3), in place of the MA.
    const ms = moveState(env);
    return vid !== undefined && !!ms?.vehicle && ms.units[0] === vid && !!ms.hex && (!d || d.kind === PHASE_DECISION) ? 'bounding' : null;
  }
  const m = PHASE_FIRE_MODE[ph];
  return m && phaseOwner(env) === side ? m : null;
}

/** Why the crew may not fire `v`'s normal armament or its inherent SW (`what`) this Player Turn, by what it fired, or null. */
const eitherOr = (v: Piece, what: 'sw' | 'armament'): string | null => {
  const fired = v.tags[INHERENT_SW_FIRED];
  if (fired === undefined || fired === what) return null;
  return what === 'sw'
    ? 'Its crew fired the vehicle\'s normal armament this Player Turn: either that or the inherent SW (ASLRB U.S. Vehicle Note Z)'
    : 'Its crew fired the inherent SW this Player Turn: either that or the vehicle\'s normal armament (ASLRB U.S. Vehicle Note Z)';
};

/**
 * Why the crew may not fire `v`'s inherent SW again this Player Turn, or null. A BAZ, PSK, ATR or PIAT has no Multiple ROF
 * on its counter, so it fires once: in its MPh a vehicle fires Bounding First Fire again only with a weapon that kept Multiple
 * ROF (D3.3, C2.24), and its counter form for another shot in a later phase of the Player Turn would be a second firing of
 * the same SW.
 */
const onceFired = (env: QueryEnv, v: Piece): string | null => {
  if (v.tags[INHERENT_SW_FIRED] !== 'sw') return null;
  const kind = inherentSwOf(env, v) ?? 'inherent SW';
  const d = vehicle(env, v);
  const defId = d && inherentSwDef(env, d, kind);
  if (defId && (statics(env).counters[defId] as SwDef | undefined)?.rof) return null;
  return `Its crew fired the ${kind} this Player Turn, and a ${kind} has no ROF (ASLRB C2.24, D3.3)`;
};

/** D3.3: a vehicle with a Prep Fire or Bounding Fire counter does not fire in its AFPh. */
const afphBar = (v: Piece, mode: FireMode): string | null => {
  const m = fireMarker(v);
  return mode === 'advancing' && m && m !== 'opp' ? 'A vehicle with a Prep Fire or Bounding Fire counter cannot fire in its AFPh (ASLRB D3.3)' : null;
};

/** Why the crew of `vid` cannot act for its inherent SW, or null. */
function crewIllegal(env: QueryEnv, v: Piece): string | null {
  if (isWreck(v)) return 'A wreck';
  if (isAbandoned(v)) return 'An Abandoned vehicle has no crew to fire it (ASLRB D5.41)';
  if (isStunned(v) || isShocked(v)) return 'Its crew is Stunned or Shocked (ASLRB D5.34, C7.42)';
  if (v.tags[T3.crewBroken] === true) return 'Its crew is broken inside it (ASLRB D5.311)';
  if (inMelee(env, locOf(env.state, v) ?? null)) return 'Its crew is in Melee (ASLRB A11.15)';
  return null;
}

/**
 * Whether `v`'s Inherent crew has access to its inherent SW and that SW could destroy or Shock the enemy AFV `target` with an
 * Original TK DR of 5, entered from `from` (D2.6; Q&A to D2.6 & D6.1-.2).
 */
export function inherentSwKillsOnFive(env: QueryEnv, v: Piece, target: Piece, from: string | null): boolean {
  const d = vehicle(env, v);
  const kind = d && inherentSwOf(env, v);
  if (!d || !kind || v.tags[CARRIED_MALF] !== undefined) return false;
  const held = typeof v.tags[INHERENT_FORM_SW] === 'string' ? env.state.pieces[v.tags[INHERENT_FORM_SW] as string] : undefined;
  const defId = held?.defId ?? inherentSwDef(env, d, kind);
  if (!defId) return false;
  if (held) {
    if (held.tags[T.malf] !== undefined) return false;
  } else {
    const pp = (statics(env).counters[defId] as SwDef | undefined)?.pp ?? 1;
    if (ppCapacity(env, v.id) - ppAboard(env, v.id) < pp) return false;
  }
  // The SW as the weapon it fires as (a LATW's HEAT, the ATR's AP; `ordnanceOf`).
  const def = ordnanceOf(env, held ?? { id: `${v.id}.inherent`, defId, side: v.side, loc: { kind: 'held', by: v.id }, tags: {} });
  return !!def && weaponKillsOrShocksOnFive(env, def, target, from);
}

/** Why `vid`'s inherent SW may not take counter form now for `side`, or null. */
export function inherentFormIllegal(env: QueryEnv, vid: PieceId, side: SideId, d?: Decision): string | null {
  const v = env.state.pieces[vid];
  const def = v && vehicle(env, v);
  if (!v || !def?.carriedSw?.length) return 'No inherent SW (ASLRB U.S. Vehicle Note Z)';
  if (v.side !== side) return 'Not your vehicle';
  if (v.loc.kind !== 'hex') return 'Not on the map';
  const kind = carriedAt(env, def);
  if (!kind) {
    const first = def.carriedSw.find((c) => c.from)?.from;
    return `It carries no inherent SW before ${first ? `${first.month ?? 1}/${String(first.year).slice(-2)}` : 'its date'} (ASLRB German Vehicle Note 65)`;
  }
  if (removedKinds(v).includes(kind)) return `Its inherent ${kind} is no longer aboard: Removed, Scrounged or eliminated (ASLRB D6.631)`;
  if (v.tags[CARRIED_MALF] !== undefined) return `Its inherent ${kind} malfunctioned`;
  if (v.tags[INHERENT_FORM_SW] !== undefined) return `Its inherent ${kind} is already in counter form`;
  const mode = formMode(env, side, d, vid);
  if (!mode) return 'The crew fires it in a friendly fire phase, as Defensive First Fire, or as Bounding First Fire while its vehicle moves (ASLRB D3.3)';
  const crew = crewIllegal(env, v);
  if (crew) return crew;
  const either = onceFired(env, v) ?? eitherOr(v, 'sw') ?? afphBar(v, mode);
  if (either) return either;
  const defId = inherentSwDef(env, def, kind);
  if (!defId) return `No ${kind} counter of its nationality`;
  const pp = (statics(env).counters[defId] as SwDef | undefined)?.pp ?? 1;
  const room = ppCapacity(env, vid) - ppAboard(env, vid);
  if (room < pp) return `No unused PP capacity: the ${kind} needs ${pp} PP of room to take counter form, else it remains inherent (ASLRB U.S. Vehicle Note Z)`;
  return null;
}

/** The vehicle tag of a Rally Phase's repair attempt of its inherent SW (cleared as the RPh ends, `sk3/vehicleStatus.ts`). */
const REPAIR_TRIED_CARRIED = 'repairTried_carried';
export const INHERENT_REPAIR_EVENT = 'asl.inherentSw.repair';
export type InherentSwRepairAction = Action & { type: 'inherentSw.repair'; vehicle: PieceId };

/** Why `vid`'s crew may not try to repair its malfunctioned inherent SW now (A9.72, D3.7), or null. */
export function inherentRepairIllegal(env: QueryEnv, vid: PieceId, side: SideId): string | null {
  const v = env.state.pieces[vid];
  const def = v && vehicle(env, v);
  if (!v || !def?.carriedSw?.length) return 'No inherent SW (ASLRB U.S. Vehicle Note Z)';
  if (v.side !== side) return 'Not your vehicle';
  if (env.state.phase !== 'RPh') return 'A malfunctioned weapon is repaired in the Rally Phase (ASLRB A9.72)';
  if (v.tags[CARRIED_MALF] === undefined) return 'Its inherent SW is not malfunctioned';
  const kind = carriedAt(env, def);
  if (!kind || removedKinds(v).includes(kind)) return 'Its inherent SW is no longer aboard (ASLRB D6.631)';
  const crew = crewIllegal(env, v);
  if (crew) return crew;
  if (v.tags[REPAIR_TRIED_CARRIED] !== undefined) return 'Already attempted this Rally Phase';
  const defId = inherentSwDef(env, def, kind);
  const repair = defId ? (statics(env).counters[defId] as SwDef | undefined)?.repair : undefined;
  if (repair === undefined) return `A ${kind} cannot be repaired`;
  return null;
}

/** The vehicle whose inherent SW `w` is in counter form, or null. */
export const inherentFormVehicle = (env: QueryEnv, w: Piece | undefined): Piece | null => {
  const vid = w?.tags[INHERENT_FORM];
  return typeof vid === 'string' ? (env.state.pieces[vid] ?? null) : null;
};

/** The vehicle firing its inherent SW when `firer` is the vehicle holding it in counter form, or null. */
export const inherentFirerVehicle = (env: QueryEnv, firer: PieceId | undefined): Piece | null => {
  if (firer === undefined) return null;
  const v = env.state.pieces[firer];
  return v && typeof v.tags[INHERENT_FORM_SW] === 'string' && vehicle(env, v) ? v : null;
};

/** Why the counter-form SW `weapon` may not fire now in `mode` (the crew's state, the either/or, D3.3), or null. */
function formShotIllegal(env: QueryEnv, weapon: PieceId, mode: FireMode): string | null {
  const v = inherentFormVehicle(env, env.state.pieces[weapon]);
  if (!v) return null;
  if (mode === 'bounding') {
    const ms = moveState(env);
    if (!ms?.vehicle || ms.units[0] !== v.id) return 'Only the moving vehicle\'s crew fires it as Bounding First Fire (ASLRB D3.3)';
  }
  const crew = crewIllegal(env, v);
  if (crew) return crew;
  return onceFired(env, v) ?? eitherOr(v, 'sw') ?? afphBar(v, mode);
}

/** The vehicle a weapon piece (or the vehicle itself, its MA) belongs to, other than its inherent SW in counter form. */
function armamentVehicle(env: QueryEnv, id: PieceId): Piece | null {
  const p = env.state.pieces[id];
  if (!p || p.tags[INHERENT_FORM] !== undefined) return null;
  if (vehicle(env, p)) return p;
  const holder = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
  return holder && vehicle(env, holder) ? holder : null;
}

/** The vehicles a fire declaration fires the normal armament of (its MG, FT or IFE). */
const declVehicles = (env: QueryEnv, decl: FireDeclaration): Piece[] => {
  const out = new Map<PieceId, Piece>();
  for (const id of [...decl.units, ...decl.sw]) {
    const v = armamentVehicle(env, id);
    if (v) out.set(v.id, v);
  }
  return [...out.values()].sort(byId);
};

function markArmament(ctx: Ctx, ids: PieceId[]) {
  for (const id of [...ids].sort()) {
    const v = armamentVehicle(ctx, id);
    if (v && v.tags[INHERENT_SW_FIRED] === undefined && inherentSwOf(ctx, v)) setTags(ctx, v.id, { [INHERENT_SW_FIRED]: 'armament' });
  }
}

export const aslInherentSwModule: RuleModule = {
  id: 'asl.inherentSw',
  ref: 'ASLRB U.S. Vehicle Note Z, German Vehicle Note 65',
  summary: 'A vehicle\'s inherent BAZ/ATR/PSK/PIAT takes counter form (with unused PP) for its Inherent crew to fire as a Desperation attack on its Passengers, in place of its normal armament that Player Turn; inherent again at the phase end.',
  requires: ['asl.passengers', 'asl.removal', 'asl.prcOrdnance'],
  install(r) {
    r.event<{ vehicle: PieceId; sw: PieceId; defId: string; kind: string }>({ type: INHERENT_FORM_EVENT, apply() {} });

    r.action<InherentSwAction>({
      type: 'inherentSw.form',
      decisionKinds: [PHASE_DECISION, FIRST_FIRE],
      legal(env, d) {
        const out: Omit<InherentSwAction, 'side' | 'decisionId'>[] = [];
        for (const v of Object.values(env.state.pieces).sort(byId))
          if (v.side === d.owner && v.tags[INHERENT_FORM_SW] === undefined && vehicle(env, v)?.carriedSw?.length && !inherentFormIllegal(env, v.id, d.owner, d)) out.push({ type: 'inherentSw.form', vehicle: v.id });
        return out;
      },
      validate: (env, a, d) => inherentFormIllegal(env, a.vehicle, a.side, d),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const d = vehicle(ctx, v)!;
        const kind = carriedAt(ctx, d)!;
        const defId = inherentSwDef(ctx, d, kind)!;
        const id = freshId(ctx, `${v.side}.${kind}`);
        // The decision stays open: the counter is now the crew's to fire through the ordnance rules.
        // A Lend-Lease vehicle's inherent SW is its side's own (as a Removed one is, `asl/removal.ts`; A25.35): no Captured use.
        const nats = sideNationalities(ctx, v.side);
        const own = nats.includes(statics(ctx).counters[defId]?.nationality ?? '') ? null : nats[0];
        ctx.emit('piece.created', { piece: { id, defId, side: v.side, loc: { kind: 'held', by: v.id }, tags: { [INHERENT_FORM]: v.id, ...(own ? { [NO_CAPTURED_PENALTY]: own } : {}) } } });
        setTags(ctx, v.id, { [INHERENT_FORM_SW]: id });
        ctx.emit(INHERENT_FORM_EVENT, { vehicle: v.id, sw: id, defId, kind });
      },
    });

    // A9.72, D3.7: the Inherent crew tries to repair the malfunctioned inherent SW in the RPh: a dr ≤ its repair number repairs
    // it, a 6 eliminates it for good (it is no longer aboard).
    r.event<{ vehicle: PieceId; kind: string; dr: number; repair: number; result: 'repaired' | 'eliminated' | 'none' }>({ type: INHERENT_REPAIR_EVENT, apply() {} });
    r.action<InherentSwRepairAction>({
      type: 'inherentSw.repair',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh') return [];
        return Object.values(env.state.pieces)
          .filter((v) => v.side === d.owner && v.tags[CARRIED_MALF] !== undefined && !inherentRepairIllegal(env, v.id, d.owner))
          .sort(byId)
          .map((v) => ({ type: 'inherentSw.repair' as const, vehicle: v.id }));
      },
      validate: (env, a) => inherentRepairIllegal(env, a.vehicle, a.side),
      resolve(ctx, a) {
        const v = pieceOf(ctx, a.vehicle);
        const d = vehicle(ctx, v)!;
        const kind = carriedAt(ctx, d)!;
        const repair = (statics(ctx).counters[inherentSwDef(ctx, d, kind)!] as SwDef).repair!;
        const dr = ctx.roll(`Repair the inherent ${kind} of ${v.id}`, 1).total;
        const result = dr === 6 ? 'eliminated' : dr <= repair ? 'repaired' : 'none';
        setTags(ctx, v.id, {
          [REPAIR_TRIED_CARRIED]: true,
          ...(result === 'none' ? {} : { [CARRIED_MALF]: null }),
          ...(result === 'eliminated' ? { [CARRIED_REMOVED]: [...removedKinds(v), kind].sort().join(',') } : {}),
        });
        ctx.emit(INHERENT_REPAIR_EVENT, { vehicle: v.id, kind, dr, repair, result });
        ctx.popDecision();
        askPhaseOwner(ctx, a.side, { side: a.side });
      },
    });

    // D2.6 (Q&A to D2.6 & D6.1-.2): the Inherent crew's inherent SW may make the stop in an enemy AFV's hex.
    r.contribute({
      id: 'asl.inherentSw.killsOnFive',
      query: 'vehicle.killsOnFive',
      ref: 'ASLRB D2.6',
      apply: (v, { vehicle: id, target, from }, env) => v || (!!env.state.pieces[id] && !!env.state.pieces[target] && inherentSwKillsOnFive(env, pieceOf(env, id), pieceOf(env, target), from)),
    });
    // Note Z: the counter takes PP room while it is a counter (it is held by the vehicle, not lying in it).
    r.contribute({
      id: 'asl.inherentSw.pp',
      query: 'vehicle.ppCapacity',
      ref: 'ASLRB U.S. Vehicle Note Z',
      apply: (cap, { vehicle: vid }, env) => {
        const sw = env.state.pieces[vid]?.tags[INHERENT_FORM_SW];
        const w = typeof sw === 'string' ? env.state.pieces[sw] : undefined;
        return w && w.loc.kind === 'held' ? cap - ((statics(env).counters[w.defId] as SwDef | undefined)?.pp ?? 1) : cap;
      },
    });
    // The Inherent crew mans it (an MMC of no counter of its own).
    r.contribute({ id: 'asl.inherentSw.mans', query: 'gun.smcMans', ref: 'ASLRB U.S. Vehicle Note Z', apply: (v, { gun, unit }, env) => v || (inherentFormVehicle(env, env.state.pieces[gun])?.id === unit) });
    r.contribute({
      id: 'asl.inherentSw.illegal',
      query: 'ordnance.illegal',
      ref: 'ASLRB U.S. Vehicle Note Z, D3.3',
      apply: (v, { shot, mode }, env) => v ?? formShotIllegal(env, shot.weapon, mode),
    });
    r.contribute({ id: 'asl.inherentSw.weaponIllegal', query: 'ordnance.weaponIllegal', ref: 'ASLRB U.S. Vehicle Note Z', apply: (v, { weapon, mode }, env) => v ?? formShotIllegal(env, weapon, mode) });
    // C13.8: from inside a vehicle only with the Desperation penalty; C13.81: on its Passengers (the crew is no unit of its own).
    r.contribute({
      id: 'asl.inherentSw.backblastAt',
      query: 'ordnance.backblastAt',
      ref: 'ASLRB C13.8',
      layer: Layer.Clamp,
      apply: (v, { firer }, env) => (inherentFirerVehicle(env, firer) ? 'desperation' : v),
    });
    r.contribute({
      id: 'asl.inherentSw.victims',
      query: 'ordnance.backblastVictims',
      ref: 'ASLRB C13.81',
      apply: (v, { firer }, env) => {
        const veh = inherentFirerVehicle(env, firer);
        return veh ? passengersOf(env, veh.id).map((p) => p.id) : v;
      },
    });

    // Either/or: the normal armament refused after the inherent SW fired this Player Turn.
    r.contribute({
      id: 'asl.inherentSw.maIllegal',
      query: 'ordnance.maIllegal',
      ref: 'ASLRB U.S. Vehicle Note Z',
      apply: (v, { shot }, env) => {
        if (v) return v;
        const veh = armamentVehicle(env, shot.weapon);
        return veh ? eitherOr(veh, 'armament') : null;
      },
    });
    // The wheel's vehicle MG entries, greyed with that reason while its crew would fire them (after the base answer of who
    // may fire the MG at all).
    r.contribute({
      id: 'asl.inherentSw.mgFirer',
      query: 'vehicle.mgFirerIllegal',
      ref: 'ASLRB U.S. Vehicle Note Z',
      priority: 10,
      apply: (v, { vehicle: id, firer }, env) => {
        if (v || firer !== id) return v;
        const veh = env.state.pieces[id];
        return veh ? eitherOr(veh, 'armament') : null;
      },
    });
    r.contribute({
      id: 'asl.inherentSw.fireIllegal',
      query: 'fire.illegal',
      ref: 'ASLRB U.S. Vehicle Note Z',
      apply: (v, { decl }, env) => {
        if (v) return v;
        for (const veh of declVehicles(env, decl)) {
          const why = eitherOr(veh, 'armament');
          if (why) return why;
        }
        return null;
      },
    });

    // D3.3: the moving vehicle's crew fires it as Bounding First Fire, as the vehicle's own weapon.
    r.contribute({ id: 'asl.inherentSw.bffWeapon', query: 'vehicle.bffWeapon', ref: 'ASLRB D3.3, U.S. Vehicle Note Z', apply: (v, { vehicle: id, weapon }, env) => v || inherentFormVehicle(env, env.state.pieces[weapon])?.id === id });
    // What the crew fired this Player Turn; a Bounding First Fire shot makes the vehicle a Bounding First Firer (D3.3).
    const shotFired = (ctx: Ctx, weapon: PieceId, bounding: boolean) => {
      const v = inherentFormVehicle(ctx, ctx.state.pieces[weapon]);
      if (!v) {
        markArmament(ctx, [weapon]);
        return;
      }
      setTags(ctx, v.id, { [INHERENT_SW_FIRED]: 'sw' });
      const ms = moveState(ctx);
      if (bounding && ms?.vehicle && ms.units[0] === v.id) {
        setTags(ctx, v.id, { [T3.bff]: true });
        ctx.emit('sk1.move.state', { state: { ...ms, vehicle: { ...ms.vehicle, bffFrom: ms.vehicle.bffFrom ?? ms.hex ?? undefined, weaponBffAt: { ...(ms.vehicle.weaponBffAt ?? {}), [weapon]: ms.trail?.length ?? 0 } } } });
      }
    };
    r.on<{ weapon: PieceId; mode?: string; outcome?: string }>({
      id: 'asl.inherentSw.shot',
      event: 'sk2.ordnance.shot',
      handler: (ctx, ev: GameEvent<{ weapon: PieceId; mode?: string; outcome?: string }>) => shotFired(ctx, ev.payload.weapon, ev.payload.mode === 'bounding' && ev.payload.outcome !== 'noAmmo'),
    });
    // A shot found to have no LOS was still fired (its To Hit DR is made, A6.11): Note Z's "fire" either way. In the MPh only
    // the moving vehicle's own crew fires it, as Bounding First Fire.
    r.on<{ weapon: PieceId; noAmmo?: boolean }>({
      id: 'asl.inherentSw.shot-noLos',
      event: 'sk2.ordnance.noLos',
      handler: (ctx, ev: GameEvent<{ weapon: PieceId; noAmmo?: boolean }>) => shotFired(ctx, ev.payload.weapon, ctx.state.phase === 'MPh' && !ev.payload.noAmmo),
    });
    r.procedure<FireResolvedFn>(FP.fireResolved, (next) => (ctx, info) => {
      next?.(ctx, info);
      markArmament(ctx, info.attack.parts.map((p) => p.piece));
    });

    // Back to inherent at the end of the phase (Q&A to D5.42 & D6.631).
    r.on<{ phase: string }>({
      id: 'asl.inherentSw.revert',
      event: 'turn.phaseEnded',
      handler(ctx) {
        for (const v of Object.values(ctx.state.pieces).filter((p) => typeof p.tags[INHERENT_FORM_SW] === 'string').sort(byId)) {
          const w = ctx.state.pieces[v.tags[INHERENT_FORM_SW] as string];
          const kind = (() => {
            const d = vehicle(ctx, v);
            return d ? carriedAt(ctx, d) : null;
          })();
          if (!w || w.loc.kind === 'eliminated') {
            // Its X# removed it (or it went with its vehicle): gone for good.
            if (kind && v.loc.kind !== 'eliminated') setTags(ctx, v.id, { [INHERENT_FORM_SW]: null, [CARRIED_REMOVED]: [...removedKinds(v), kind].sort().join(',') });
            else setTags(ctx, v.id, { [INHERENT_FORM_SW]: null });
            continue;
          }
          setTags(ctx, v.id, { [INHERENT_FORM_SW]: null, ...(w.tags[T.malf] !== undefined ? { [CARRIED_MALF]: true } : {}) });
        }
        for (const w of Object.values(ctx.state.pieces).filter((p) => p.tags[INHERENT_FORM] !== undefined && p.loc.kind !== 'eliminated').sort(byId)) ctx.emit('piece.eliminated', { id: w.id, reason: INHERENT_AGAIN });
      },
    });
    r.on({
      id: 'asl.inherentSw.clear',
      event: 'turn.playerTurn',
      handler(ctx: Ctx) {
        for (const v of Object.values(ctx.state.pieces).filter((p) => p.tags[INHERENT_SW_FIRED] !== undefined).sort(byId)) setTags(ctx, v.id, { [INHERENT_SW_FIRED]: null });
      },
    });
  },
};

/** The counter-form SW a vehicle holds, if any (for the fire wheel). */
export const inherentFormHeld = (env: QueryEnv, vid: PieceId): Piece[] => swHeldBy(env.state, vid).filter((w) => w.tags[INHERENT_FORM] !== undefined);
