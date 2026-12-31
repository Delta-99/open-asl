import type {
  Action,
  Ctx,
  Decision,
  GameEvent,
  Piece,
  PieceId,
  QueryEnv,
  RuleModule,
  SideId,
} from '@asl/engine';
import { isArmoredCupola } from './dugIn';
import { byId, defOf, statics } from '../common/pieces';
import type { SmcDef } from '../common/statics';
import { advancePhase } from '../common/turn';
import { directorsOf, type FireAttackCtx, type FireDeclaration, type FireMode } from '../sk1/fire';
import type { Casualty } from '../sk1/scenario';
import { setTags } from '../sk1/status';
import type { OrdnanceShot, ShotCtx } from '../sk2/ordnance';
import { crewCanAct, hasSTUN, isAbandoned, isCe, isRecalled, isWreck, vehicle } from '../sk3/status';
import { vehicleMgOf } from '../sk3/vehicleMg';
import { isHalftrackLike } from './halftracks';
import { GUN_DUEL_DECISION, GUN_DUEL_EVENT, GUN_DUEL_PENDING_EXT, type GunDuelEvent, type GunDuelQuestion } from './gunDuel';
import { HD_ATTEMPT_EVENT, hdAllowedFor, type HdAttemptEvent } from './hdManeuver';
import { ABANDON_EVENT, CREW_ENTERED } from './towing';
import { CREW_SURVIVAL_EVENT, IMMOB_TC_EVENT } from './vehicleKills';

/*
 * Armor Leaders and Inexperienced Crews (ASLRB D3.4-D3.45).
 *
 * - D3.4: an Armor Leader affects vehicular/vehicular Gun performance only, never Personnel or a non-vehicular Gun. The
 *   counter (`SmcDef.armorLeader`, 8-1 to 10-2) never enters play: a force lists its Armor Leaders (`armorLeaders`) and
 *   each is a record on its side's secret record (`AL_EXT`).
 * - D3.41: the owner assigns each to an AFV: after the side's setup (a decision beside Bore Sighting), or for a reinforcement
 *   as its group is due to enter (at the start of that MPh). Never to a Jeep (Q&A to D3.4 & D6.65). The opponent learns of
 *   him only when he is used "to verify/avoid a result": a To Hit/IFT/CC DRM he gives, a TC/MC or Bog Removal his
 *   morale/leadership decided (the "secret shown when decisive" pattern), his elimination.
 * - D3.42: the inherent crew's Morale is the Armor Leader's (`vehicle.crewMorale`); one DR for both.
 * - D3.43: only his own vehicle/crew, a captured one too; he "ceases to exist once the crew takes counter form" (Bail Out,
 *   Crew Survival, Abandonment: the record waits on the crew counter) and returns when that crew counter re-occupies a
 *   vehicle (D5.42).
 * - D3.44: his leadership modifies the MA DR (To Hit if ordnance, IFT otherwise: MA MG, IFE MA, FT MA; canister, Q&A to
 *   D3.44), the CC DR, the HD Maneuver dr, the Bog Removal DR (Q&A to D8.3: with no assisting AFV too); never a non-MA MG/FT
 *   attack, but his CE Carrier/armored halftrack's FG ("halftrack FG"; D6.65: with his Passengers/other nearby units, only
 *   when their FP is added to the non-ordnance FP of his halftrack; `halftrackFgAlVehicle`). Use of an AAMG prohibits nothing. BU does not void it. It never lets the vehicle Interdict (the Interdiction
 *   test reads no DRM). Optional for an attack (A10.72: "the player can always opt to exclude leader direction [EXC Armor
 *   Leader (D3.45)]"): a shot or attack names it (`armorLeader`); Bog Removal and the HD dr take it unasked.
 * - U.S. Vehicle Note 7 / British Vehicle Note 11 (M3 Medium, Grant): the SA may claim the direction instead of the MA.
 * - D5.341: Recall eliminates him [EXC Inexperienced Crew], and he counts for CVP; not a Disabled MA Recall (Q&A to D3.7 &
 *   D5.341). Destroyed with the vehicle and its crew, he is eliminated (CVP, A26.211); a crew that survives or abandons
 *   takes him along (no CVP).
 * - A Sniper's "2" Stuns the AFV and leaves him unaffected (Q&A to A14.3, D3.4 & D5.34); its "1" Recalls it (D5.341).
 * - D3.45: a SSR's Inexperienced Crew (`INEXPERIENCED_CREWS_MODULE`) is a quasi 6+1 Armor Leader, public, not in counter
 *   form, used whenever a normal one could be, never eliminated or removed from its crew: the crew counter keeps the mark
 *   (and Morale 6, D3.42) and brings it to any vehicle it re-crews.
 * - A16.2 Case C: "Armor Leaders are applicable" (`armorLeadership`).
 */

export const AL_EXT = 'asl.armorLeaders';
export const AL_DECISION = 'asl.armorLeaders';
export const AL_INIT_EVENT = 'asl.armorLeader.init';
export const AL_ASSIGNED_EVENT = 'asl.armorLeader.assigned';
export const AL_UNASSIGNED_EVENT = 'asl.armorLeader.unassigned';
export const AL_DONE_EVENT = 'asl.armorLeader.done';
export const AL_REVEALED_EVENT = 'asl.armorLeader.revealed';
export const AL_DORMANT_EVENT = 'asl.armorLeader.dormant';
export const AL_RESTORED_EVENT = 'asl.armorLeader.restored';
export const AL_ELIMINATED_EVENT = 'asl.armorLeader.eliminated';
export const INEXPERIENCED_EVENT = 'asl.inexperiencedCrew';
/** The vehicle and crew-counter tag of an Inexperienced Crew (D3.45). */
export const INEXP_CREW = 'inexpCrew';
export const INEXPERIENCED_CREWS_MODULE = 'inexperienced-crews';
/** The To Hit DRM contribution (Gun Duel counts it as firer-based: Q&A to C5). */
export const AL_TH = 'asl.al.th';
export const AL_IFT = 'asl.al.ift';
export const AL_CC = 'asl.al.cc';
export const AL_BOG = 'asl.al.bog';
export const AL_BOG_INEXP = 'asl.al.bogInexp';
export const AL_HDM = 'asl.al.hdm';

export interface ArmorLeaderInfo {
  /** The leadership modifier (a 9-1 -1, an Inexperienced Crew's +1). */
  drm: number;
  morale: number;
  /** An Inexperienced Crew's quasi-Armor Leader (D3.45): public, and used whenever optionally usable. */
  quasi: boolean;
  /** The record of a normal Armor Leader. */
  id?: string;
}

export interface AlRecord {
  /** `force:n`, the n-th Armor Leader its force lists. */
  id: string;
  side: SideId;
  def: string;
  /** The scenario force (index) he came with. */
  force: number;
  /** The AFV he is in. */
  vehicle?: PieceId;
  /** The crew counter he waits with, out of his vehicle (D3.43). */
  crew?: PieceId;
  revealed?: true;
  eliminated?: 'recall' | 'destroyed';
}

export interface AlState {
  records: AlRecord[];
  /** Assignment decisions done: `side` (setup) or `force:<n>` (a reinforcement group). */
  done?: string[];
  /** Crew counters of Inexperienced Crews (D3.45): their mark survives re-crewing. */
  inexpCrews?: PieceId[];
}

export type AlAssignAction = Action & { type: 'armorLeader.assign'; al: string; vehicle: PieceId };
export type AlUnassignAction = Action & { type: 'armorLeader.unassign'; al: string };
export type AlDoneAction = Action & { type: 'armorLeader.done'; auto?: true };

export interface InexperiencedCrewsParams {
  side: SideId;
  /** Vehicle counters with Inexperienced Crews: every one of them, or the first `count` of each (in piece order). */
  defs?: string[];
  count?: number;
  /** Named vehicles. */
  pieces?: PieceId[];
  /** The card's name for the rule, e.g. 'SSR 3'. */
  rule?: string;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /** The Armor Leader (or an Inexperienced Crew's quasi one) in a vehicle, as the viewer's state holds it (ASLRB D3.4-D3.45). */
    'vehicle.armorLeader': { ctx: { vehicle: PieceId }; value: ArmorLeaderInfo | null };
    /** The AFV assisting `vehicle`'s Bog Removal this MPh (ASLRB D8.3), or null. */
    'vehicle.bogAssistant': { ctx: { vehicle: PieceId }; value: PieceId | null };
  }
}

export const alState = (env: QueryEnv): AlState =>
  (env.state.ext[AL_EXT] as AlState | undefined) ?? { records: [] };
const alRecord = (env: QueryEnv, id: string) => alState(env).records.find((r) => r.id === id);
const alDef = (env: QueryEnv, r: AlRecord): SmcDef | undefined =>
  statics(env).counters[r.def] as SmcDef | undefined;

/** The normal Armor Leader record in `vehicle`, if the viewer's state holds one. */
export const armorLeaderRecordIn = (env: QueryEnv, vehicleId: PieceId): AlRecord | undefined =>
  alState(env).records.find((r) => r.vehicle === vehicleId && !r.eliminated);

/** Whether `p` (a vehicle or its crew counter) is marked as an Inexperienced Crew (D3.45). */
export const isInexperienced = (p: Piece | undefined): boolean =>
  !!p && p.tags[INEXP_CREW] === true;

/** The Armor Leader in `vehicleId` (D3.4-D3.45), or null: none, a wreck, an Abandoned vehicle (no crew inside). */
export function armorLeaderOf(env: QueryEnv, vehicleId: PieceId): ArmorLeaderInfo | null {
  return env.query('vehicle.armorLeader', { vehicle: vehicleId }, null);
}

/**
 * The Armor Leader whose modifier a Bog Removal DR takes, with the AFV he is in (D3.44; D8.3 "One armor leader in either AFV
 * also modifies the colored dr"): the bogged vehicle's own (an Inexperienced Crew's quasi one too, D3.45), else a normal one in
 * the assisting AFV. A secret one counts as well; he is revealed only when his modifier decides the outcome (D3.41).
 */
export function bogRemovalLeader(env: QueryEnv, vehicleId: PieceId): { vehicle: PieceId; al: ArmorLeaderInfo } | null {
  const own = armorLeaderOf(env, vehicleId);
  if (own) return { vehicle: vehicleId, al: own };
  const assistant = env.query('vehicle.bogAssistant', { vehicle: vehicleId }, null);
  const al = assistant ? armorLeaderOf(env, assistant) : null;
  return assistant && al && !al.quasi ? { vehicle: assistant, al } : null;
}

function baseArmorLeader(env: QueryEnv, vehicleId: PieceId): ArmorLeaderInfo | null {
  const v = env.state.pieces[vehicleId];
  if (!v || !vehicle(env, v) || isWreck(v) || isAbandoned(v)) return null;
  const rec = armorLeaderRecordIn(env, vehicleId);
  const d = rec ? alDef(env, rec) : undefined;
  if (rec && d) return { drm: d.leadership, morale: d.morale, quasi: false, id: rec.id };
  if (isInexperienced(v)) return { drm: 1, morale: 6, quasi: true };
  return null;
}

/** The vehicle firing `weapon`: the vehicle itself (its MA) or the one holding it (its SA, MA MG, FT). */
export function firerVehicleOf(env: QueryEnv, weapon: PieceId): Piece | null {
  const w = env.state.pieces[weapon];
  if (!w) return null;
  if (vehicle(env, w)) return w;
  const by = w.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
  return by && vehicle(env, by) ? by : null;
}

/**
 * Whether `weapon` is a weapon an Armor Leader's leadership may modify (D3.44): the vehicle's MA, the MG or FT that is its
 * MA, and the SA of an M3 Medium/Grant (U.S. Vehicle Note 7, British Vehicle Note 11: "Either the MA or SA can claim ...
 * armor-leader-direction"). Never another MG/FT (an AAMG, CMG, BMG, RMG, a bow FT).
 */
export function alWeapon(env: QueryEnv, weapon: PieceId): boolean {
  const v = firerVehicleOf(env, weapon);
  if (!v) return false;
  const d = vehicle(env, v)!;
  if (weapon === v.id) return !!d.ma;
  const w = env.state.pieces[weapon]!;
  const wd = defOf(env, w) as { vehicleSa?: boolean; type?: string; maMg?: boolean };
  if (wd.vehicleSa)
    return (d.nationality === 'am' && d.note === 7) || (d.nationality === 'br' && d.note === 11);
  if (d.maMg && w.defId === `${d.id}.${d.maMg.mg}`) return true;
  if (d.ft?.ma && w.defId === `${d.id}.ft`) return true;
  return false;
}

/**
 * U.S. Vehicle Note 7, British Vehicle Note 11: "Either the MA or SA can claim the possibility of Multiple-ROF/armor-leader-
 * direction, but only the one that fires first in a phase (treating Defensive First and Final Fire as one Phase) can
 * actually use it." Why `weapon` may not take its vehicle's Armor Leader in a shot of `mode` (the other Gun fired first),
 * or null.
 */
function otherGunFiredFirst(env: QueryEnv, weapon: PieceId, mode: FireMode | undefined): string | null {
  const v = mode ? firerVehicleOf(env, weapon) : null;
  if (!v) return null;
  const first = env.query('vehicle.firstFirer', { vehicle: v.id, mode: mode! }, null);
  if (!first || first === weapon) return null;
  const note = vehicle(env, v)?.nationality === 'br' ? 'British Vehicle Note 11' : 'U.S. Vehicle Note 7';
  return `${first === v.id ? 'The MA' : 'The SA'} fired first this phase: only it may use the Armor Leader (${note})`;
}

/** The Armor Leader whose leadership a shot/attack by `weapon` takes, or null (`asked`: the player named him, A10.72). */
function leaderFor(env: QueryEnv, weapon: PieceId, asked: boolean, mode?: FireMode): ArmorLeaderInfo | null {
  if (!alWeapon(env, weapon) || otherGunFiredFirst(env, weapon, mode)) return null;
  const al = armorLeaderOf(env, firerVehicleOf(env, weapon)!.id);
  if (!al || (!al.quasi && !asked)) return null;
  return al;
}

/** Why a shot/attack may not name the Armor Leader's direction, or null. */
export function alDirectionIllegal(env: QueryEnv, weapons: PieceId[], mode?: FireMode): string | null {
  const v = weapons.length ? firerVehicleOf(env, weapons[0]!) : null;
  const al = v ? armorLeaderOf(env, v.id) : null;
  if (!v || !al || weapons.some((w) => firerVehicleOf(env, w)?.id !== v.id))
    return 'No Armor Leader is in the firing vehicle (ASLRB D3.41)';
  if (al.quasi) return "An Inexperienced Crew's +1 applies whenever it may (ASLRB D3.45)";
  if (!weapons.every((w) => alWeapon(env, w)))
    return "An Armor Leader directs only the vehicle's Main Armament, never another MG or FT (ASLRB D3.44)";
  for (const w of weapons) {
    const first = otherGunFiredFirst(env, w, mode);
    if (first) return first;
  }
  return null;
}

/**
 * D3.44 "halftrack FG (3.4)", D6.65: "a CE (or exposed) Armor Leader can direct the fire of his Passengers/other nearby
 * units only if their FP is added to the non-ordnance FP of his halftrack to form a FG; he cannot direct them separately".
 * The Carrier/armored halftrack whose Armor Leader may direct the units `units` and weapons `sw` as such a FG: its
 * non-ordnance MGs are in it with other FP, and it is the only vehicle of the FG with one; or null.
 */
export function halftrackFgAlVehicle(env: QueryEnv, units: PieceId[], sw: PieceId[]): Piece | null {
  const mgsOf = new Map<PieceId, PieceId[]>();
  let others = units.length;
  for (const id of sw) {
    const mg = vehicleMgOf(env, id);
    const ft = (defOf(env, env.state.pieces[id]!) as { vehicleFt?: unknown }).vehicleFt !== undefined;
    if (mg && !ft) mgsOf.set(mg.vehicle, [...(mgsOf.get(mg.vehicle) ?? []), id]);
    else others++;
  }
  const led = [...mgsOf.keys()].filter((v) => !!armorLeaderOf(env, v));
  if (led.length !== 1) return null;
  const v = env.state.pieces[led[0]!]!;
  const d = vehicle(env, v);
  if (!isHalftrackLike(d)) return null;
  others += [...mgsOf.keys()].filter((x) => x !== v.id).length;
  return others > 0 ? v : null;
}

/** Why the Armor Leader may not direct `decl` as his halftrack's FG (D6.65), or null. */
function halftrackFgAlIllegal(env: QueryEnv, decl: FireDeclaration): string | null {
  const v = halftrackFgAlVehicle(env, decl.units, decl.sw)!;
  const al = armorLeaderOf(env, v.id)!;
  if (al.quasi) return "An Inexperienced Crew's +1 applies whenever it may (ASLRB D3.45)";
  if (!isCe(v)) return 'Only a CE Armor Leader directs his halftrack\'s Fire Group (ASLRB D6.65)';
  if (directorsOf(decl).length) return 'One leader directs a Fire Group: the Armor Leader or another (ASLRB A7.53, D6.65)';
  return null;
}

/** The Armor Leader whose leadership an IFT attack takes: every part fired by the one vehicle's MA (D3.44). */
function iftLeader(env: QueryEnv, attack: FireAttackCtx): ArmorLeaderInfo | null {
  // His CE halftrack's FG with other units' FP (D3.44, D6.65).
  if (attack.parts.length && !attack.parts.some((p) => p.kind === 'mol')) {
    const units = attack.parts.filter((p) => p.kind === 'inherent').map((p) => p.firer);
    const sw = attack.parts.filter((p) => p.kind === 'sw').map((p) => p.piece);
    const v = halftrackFgAlVehicle(env, units, sw);
    if (v) {
      const al = armorLeaderOf(env, v.id);
      return al && isCe(v) && (al.quasi || attack.armorLeader) ? al : null;
    }
  }
  if (!attack.parts.length || attack.parts.some((p) => p.kind === 'mol' || p.kind === 'inherent'))
    return null;
  const v = firerVehicleOf(env, attack.parts[0]!.piece);
  if (
    !v ||
    attack.parts.some((p) => firerVehicleOf(env, p.piece)?.id !== v.id || !alWeapon(env, p.piece) || otherGunFiredFirst(env, p.piece, attack.mode))
  )
    return null;
  const al = armorLeaderOf(env, v.id);
  if (!al || (!al.quasi && !attack.armorLeader)) return null;
  return al;
}

/** The leadership modifiers of `side`'s Armor Leaders in Good Order AFV on the map (A16.2 Case C: "Armor Leaders are applicable"). */
export function armorLeaderships(env: QueryEnv, side: SideId): number[] {
  const out: number[] = [];
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || p.loc.kind !== 'hex' || !vehicle(env, p) || !crewCanAct(p)) continue;
    const al = armorLeaderOf(env, p.id);
    if (al) out.push(al.drm);
  }
  return out;
}

/** Whether `p` may have an Armor Leader assigned to it (D3.41): a friendly armored AFV, not a Jeep (Q&A to D3.4 & D6.65). */
export function alVehicleIllegal(
  env: QueryEnv,
  side: SideId,
  vehicleId: PieceId,
  al?: string,
): string | null {
  const p = env.state.pieces[vehicleId];
  const d = p ? vehicle(env, p) : null;
  if (!p || !d || p.side !== side)
    return 'An Armor Leader is assigned to a friendly AFV (ASLRB D3.41)';
  if ((d as { unarmored?: boolean }).unarmored)
    return 'An Armor Leader is assigned to an AFV, not an unarmored vehicle (ASLRB D3.41)';
  if (isArmoredCupola(env, p)) return 'An Armored Cupola can hold no other unit—even a SMC—and is subject to no leadership DRM (ASLRB D9.51)';
  if (/\bjeep\b/i.test(d.name))
    return 'An Armor Leader cannot be in a Jeep (ASLRB D3.4; Q&A to D3.4 & D6.65)';
  if (isWreck(p) || p.loc.kind === 'eliminated') return 'A wreck has no crew to lead (ASLRB D3.41)';
  if (isAbandoned(p)) return 'An Abandoned vehicle has no crew to lead (ASLRB D3.41)';
  if (isInexperienced(p))
    return 'An Inexperienced Crew already holds its quasi-Armor Leader, who can never be removed from it (ASLRB D3.45)';
  const other = armorLeaderRecordIn(env, vehicleId);
  if (other && other.id !== al) return 'That AFV already has an Armor Leader (ASLRB D3.41)';
  return null;
}

// ---------------------------------------------------------------------------------------------------- assignment

/** Whether a force's Armor Leaders are assigned after the setup (on-map setup) rather than as it is due to enter. */
const setsUp = (env: QueryEnv, force: number) =>
  statics(env).scenario.forces[force]?.setup.kind !== 'enter';

/** The key of an assignment decision: the side (setup) or the reinforcement force. */
const doneKey = (d: Decision) =>
  d.data?.['force'] !== undefined ? `force:${d.data['force'] as number}` : (d.owner as string);

/** The Armor Leaders an assignment decision is about. */
export function alPending(env: QueryEnv, d: Decision): AlRecord[] {
  const force = d.data?.['force'] as number | undefined;
  return alState(env).records.filter(
    (r) =>
      r.side === d.owner &&
      !r.eliminated &&
      (force !== undefined ? r.force === force : setsUp(env, r.force)),
  );
}

/** The AFV an assignment decision may give an Armor Leader to: the side's on the map, or the reinforcement group's own. */
export function alCandidates(env: QueryEnv, d: Decision, al?: string): PieceId[] {
  const force = d.data?.['force'] as number | undefined;
  return Object.values(env.state.pieces)
    .filter(
      (p) =>
        p.side === d.owner &&
        !!vehicle(env, p) &&
        (force !== undefined
          ? p.tags['force'] === force && (p.loc.kind === 'offboard' || p.loc.kind === 'hex')
          : p.loc.kind === 'hex'),
    )
    .filter((p) => !alVehicleIllegal(env, d.owner, p.id, al))
    .sort(byId)
    .map((p) => p.id);
}

function needsAssigning(env: QueryEnv, d: Decision): boolean {
  if ((alState(env).done ?? []).includes(doneKey(d))) return false;
  return alPending(env, d).some((r) => !r.vehicle && !r.crew) && alCandidates(env, d).length > 0;
}

/** Ask the next side whose Armor Leaders wait to be assigned after the setup; false when none does. */
function askSetup(ctx: Ctx): boolean {
  const sides = [...new Set(statics(ctx).scenario.sides.map((s) => s.side))];
  for (const side of sides) {
    const d = {
      kind: AL_DECISION,
      owner: side,
      deadlineClass: 'turn',
      data: {},
    } as unknown as Decision;
    if (!needsAssigning(ctx, d)) continue;
    ctx.pushDecision({ kind: AL_DECISION, owner: side, deadlineClass: 'turn', data: {} });
    return true;
  }
  return false;
}

/** Ask the ATTACKER to assign the Armor Leaders of a reinforcement group due this MPh (or entered already); false when none. */
function askReinforcement(ctx: Ctx): boolean {
  const forces = statics(ctx).scenario.forces;
  for (let fi = 0; fi < forces.length; fi++) {
    const f = forces[fi]!;
    if (f.side !== ctx.state.attacker || !f.armorLeaders?.length || setsUp(ctx, fi)) continue;
    const due = Object.values(ctx.state.pieces).some(
      (p) =>
        p.tags['force'] === fi &&
        (p.loc.kind === 'hex' ||
          (p.loc.kind === 'offboard' &&
            ((p.tags['entryTurn'] as number | undefined) ?? 99) <= ctx.state.turn &&
            (p.tags['entryTurn'] as number) > 0)),
    );
    if (!due) continue;
    const d = {
      kind: AL_DECISION,
      owner: f.side,
      deadlineClass: 'turn',
      data: { force: fi },
    } as unknown as Decision;
    if (!needsAssigning(ctx, d)) continue;
    ctx.pushDecision({
      kind: AL_DECISION,
      owner: f.side,
      deadlineClass: 'turn',
      data: { force: fi },
    });
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------------- reveal

const hiddenFrom = (r: { side: SideId; revealed?: true }, viewer: SideId | null) =>
  !r.revealed && r.side !== viewer;

function reveal(ctx: Ctx, vehicleId: PieceId, why: string) {
  const rec = armorLeaderRecordIn(ctx, vehicleId);
  if (rec && !rec.revealed)
    ctx.emit(AL_REVEALED_EVENT, {
      al: rec.id,
      side: rec.side,
      vehicle: vehicleId,
      def: rec.def,
      why,
    });
}

/** A Gun Duel attack as a pending duel holds it: a shot or an attack on the IFT. */
type DuelAttack = { shot?: OrdnanceShot; decl?: FireDeclaration };
const unnamed = (att: DuelAttack): DuelAttack => {
  const strip = <T extends { armorLeader?: true }>(x: T | undefined): T | undefined => {
    if (!x) return x;
    const { armorLeader: _al, ...rest } = x;
    void _al;
    return rest as T;
  };
  return { ...att, ...(att.shot ? { shot: strip(att.shot) } : {}), ...(att.decl ? { decl: strip(att.decl) } : {}) };
};
/** The secret Armor Leader a Gun Duel attack names (D3.44) when `viewer` may not know of him, or null. */
function secretNamed(env: QueryEnv, att: DuelAttack, viewer: SideId | null): ArmorLeaderInfo | null {
  const weapon = att.shot?.armorLeader ? att.shot.weapon : att.decl?.armorLeader ? att.decl.sw[0] : undefined;
  const v = weapon ? firerVehicleOf(env, weapon) : null;
  const rec = v ? armorLeaderRecordIn(env, v.id) : undefined;
  const al = v ? armorLeaderOf(env, v.id) : null;
  return rec && al && !al.quasi && hiddenFrom(rec, viewer) ? al : null;
}
/** Who fires first by the two Gun Duel DRM (C2.2401). */
const duelOrder = (vehicle: number, defender: number) => (vehicle < defender ? ('vehicle' as const) : vehicle > defender ? ('defender' as const) : ('drOff' as const));
/** The AFV of a Gun Duel side whose attack named its Armor Leader, or null. */
function duelSideVehicle(env: QueryEnv, ev: GunDuelEvent, side: 'vehicle' | 'defender'): PieceId | null {
  if (!ev.armorLeader?.[side]) return null;
  return side === 'vehicle' ? ev.vehicle : (firerVehicleOf(env, ev.weapon)?.id ?? null);
}
/** Whether that side's normal Armor Leader changed who fires first (C2.2401). */
function gunDuelDecisive(env: QueryEnv, ev: GunDuelEvent, side: 'vehicle' | 'defender'): boolean {
  const v = duelSideVehicle(env, ev, side);
  const al = v ? armorLeaderOf(env, v) : null;
  if (!al || al.quasi) return false;
  const without = { ...ev.drm, [side]: ev.drm[side] - al.drm };
  return duelOrder(ev.drm.vehicle, ev.drm.defender) !== duelOrder(without.vehicle, without.defender);
}

/** Whether a normal Armor Leader's modifier changed the HD hexsides an attempt's Final dr gives (D4.22): he shows then. */
function hdmDecisive(env: QueryEnv, ev: HdAttemptEvent): boolean {
  if (!ev.explain.some((n) => n.id === AL_HDM)) return false;
  const al = armorLeaderOf(env, ev.vehicle);
  const v = env.state.pieces[ev.vehicle];
  if (!al || al.quasi || !v) return false;
  return hdAllowedFor(env, v, ev.final) !== hdAllowedFor(env, v, ev.final - al.drm);
}

/** The crew's printed Morale (the counter's), before an Armor Leader's (D3.42). */
const printedMorale = (env: QueryEnv, vehicleId: PieceId): number | null => {
  const v = env.state.pieces[vehicleId];
  return v ? (vehicle(env, v)?.crewMorale ?? null) : null;
};

/** Whether a TC/MC came out otherwise than on the printed crew Morale: the Armor Leader's decided it (D3.41). */
function moraleDecisive(
  p: { kind?: string; dr: [number, number]; mod?: number; morale: number },
  printed: number,
): boolean {
  const final = p.dr[0] + p.dr[1] + (p.mod ?? 0);
  if (final <= p.morale !== final <= printed) return true;
  return (p.kind === 'MC' || p.kind === undefined) && (final === p.morale) !== (final === printed);
}

/** The Bog Removal outcome of a colored dr (D8.3: freed ≤ 4, mired 5, immobilized ≥ 6). */
const bogOutcome = (c: number) => (c <= 4 ? 0 : c === 5 ? 1 : 2);

// ---------------------------------------------------------------------------------------------------- the module

export const aslArmorLeadersModule: RuleModule = {
  id: 'asl.armorLeaders',
  ref: 'ASLRB D3.4-D3.45, D5.341, A10.72, A16.2, A26.211',
  summary:
    "Armor Leaders: assigned secretly to AFV, their Morale the crew's, their leadership on the MA, CC and Bog Removal DR; Recall eliminates them. Inexperienced Crews: a public quasi 6+1.",
  requires: ['sk1.scenario', 'sk1.fire', 'asl.vehicleKills', 'asl.towing'],
  install(r) {
    const write = (d: { ext: Record<string, unknown> }, f: (st: AlState) => AlState) => {
      d.ext[AL_EXT] = f((d.ext[AL_EXT] as AlState | undefined) ?? { records: [] });
    };
    const update = (id: string, f: (rec: AlRecord) => AlRecord) => (st: AlState) => ({
      ...st,
      records: st.records.map((x) => (x.id === id ? f(x) : x)),
    });
    const strip = ({ vehicle: _v, crew: _c, ...rest }: AlRecord): AlRecord => rest;
    r.event<{ records: AlRecord[] }>({
      type: AL_INIT_EVENT,
      apply: (d, p) => write(d, (st) => ({ ...st, records: [...st.records, ...p.records] })),
    });
    r.event<{ al: string; side: SideId; vehicle: PieceId }>({
      type: AL_ASSIGNED_EVENT,
      apply: (d, p) =>
        write(
          d,
          update(p.al, (x) => ({ ...strip(x), vehicle: p.vehicle })),
        ),
    });
    r.event<{ al: string; side: SideId }>({
      type: AL_UNASSIGNED_EVENT,
      apply: (d, p) => write(d, update(p.al, strip)),
    });
    r.event<{ side: SideId; key: string }>({
      type: AL_DONE_EVENT,
      apply: (d, p) =>
        write(d, (st) => ({ ...st, done: [...new Set([...(st.done ?? []), p.key])].sort() })),
    });
    r.event<{ al: string; side: SideId; vehicle: PieceId; def: string; why: string }>({
      type: AL_REVEALED_EVENT,
      apply: (d, p) =>
        write(
          d,
          update(p.al, (x) => ({ ...x, vehicle: p.vehicle, revealed: true })),
        ),
    });
    r.event<{ al: string; side: SideId; vehicle: PieceId; crew: PieceId }>({
      type: AL_DORMANT_EVENT,
      apply: (d, p) =>
        write(
          d,
          update(p.al, (x) => ({ ...strip(x), crew: p.crew })),
        ),
    });
    r.event<{ al: string; side: SideId; crew: PieceId; vehicle: PieceId }>({
      type: AL_RESTORED_EVENT,
      apply: (d, p) =>
        write(
          d,
          update(p.al, (x) => ({ ...strip(x), vehicle: p.vehicle })),
        ),
    });
    r.event<{
      al: string;
      side: SideId;
      vehicle: PieceId;
      def: string;
      cause: 'recall' | 'destroyed';
    }>({
      type: AL_ELIMINATED_EVENT,
      apply: (d, p) =>
        write(
          d,
          update(p.al, (x) => ({
            ...strip(x),
            vehicle: p.vehicle,
            revealed: true,
            eliminated: p.cause,
          })),
        ),
    });
    r.event<{ side: SideId; crew: PieceId; on: boolean }>({
      type: INEXPERIENCED_EVENT,
      apply: (d, p) =>
        write(d, (st) => {
          const list = new Set(st.inexpCrews ?? []);
          if (p.on) list.add(p.crew);
          else list.delete(p.crew);
          const { inexpCrews: _drop, ...rest } = st;
          return list.size ? { ...rest, inexpCrews: [...list].sort() } : rest;
        }),
    });

    // The force's Armor Leaders, unassigned, as the game is created.
    r.setup({
      id: 'asl.armorLeaders.init',
      run(ctx) {
        const records: AlRecord[] = [];
        statics(ctx).scenario.forces.forEach((f, fi) =>
          (f.armorLeaders ?? []).forEach((def, n) =>
            records.push({ id: `${fi}:${n + 1}`, side: f.side, def, force: fi }),
          ),
        );
        if (records.length) ctx.emit(AL_INIT_EVENT, { records });
      },
    });

    // After the setup and before play: each side assigns its Armor Leaders (D3.41).
    r.procedure<(c: Ctx) => void>('sk1.scenario.begin', (next) => (ctx) => {
      if (askSetup(ctx)) return;
      next?.(ctx);
    });
    // A reinforcement group's, as it is due to enter (on top of the MPh's own decision).
    r.on<{ phase: string }>({
      id: 'asl.armorLeaders.reinforcements',
      event: 'turn.phaseStarted',
      priority: 50,
      handler(ctx, ev) {
        if (ev.payload.phase === 'MPh') askReinforcement(ctx);
      },
    });

    r.action<AlAssignAction>({
      type: 'armorLeader.assign',
      decisionKinds: [AL_DECISION],
      legal: (env, d) => {
        const taken = new Set<PieceId>();
        const out: AlAssignAction[] = [];
        for (const rec of alPending(env, d).filter((x) => !x.vehicle && !x.crew)) {
          const v = alCandidates(env, d, rec.id).find((c) => !taken.has(c));
          if (!v) continue;
          taken.add(v);
          out.push({ type: 'armorLeader.assign', al: rec.id, vehicle: v } as AlAssignAction);
        }
        return out;
      },
      validate: (env, a, d) => {
        const rec = alRecord(env, a.al);
        if (!rec || rec.side !== d.owner || !alPending(env, d).some((x) => x.id === a.al))
          return 'No such Armor Leader of yours to assign';
        if (!alCandidates(env, d, a.al).includes(a.vehicle))
          return (
            alVehicleIllegal(env, d.owner, a.vehicle, a.al) ??
            'An Armor Leader goes into an AFV of his own group (ASLRB D3.41)'
          );
        return null;
      },
      resolve(ctx, a, d) {
        ctx.emit(AL_ASSIGNED_EVENT, { al: a.al, side: d.owner, vehicle: a.vehicle });
      },
    });
    r.action<AlUnassignAction>({
      type: 'armorLeader.unassign',
      decisionKinds: [AL_DECISION],
      legal: (env, d) =>
        alPending(env, d)
          .filter((x) => x.vehicle)
          .map((x) => ({ type: 'armorLeader.unassign', al: x.id }) as AlUnassignAction),
      validate: (env, a, d) =>
        alPending(env, d).some((x) => x.id === a.al && x.vehicle)
          ? null
          : 'That Armor Leader is not assigned',
      resolve(ctx, a, d) {
        ctx.emit(AL_UNASSIGNED_EVENT, { al: a.al, side: d.owner });
      },
    });
    r.action<AlDoneAction>({
      type: 'armorLeader.done',
      decisionKinds: [AL_DECISION],
      legal: (env, d) =>
        alPending(env, d).every((x) => x.vehicle || x.crew) || !alCandidates(env, d).length
          ? [{ type: 'armorLeader.done' } as AlDoneAction]
          : [],
      validate: (env, a, d) => {
        if (a.auto) return null;
        const left = alPending(env, d).filter((x) => !x.vehicle && !x.crew);
        return left.length && alCandidates(env, d).length
          ? 'Assign every Armor Leader to an AFV first (ASLRB D3.41)'
          : null;
      },
      resolve(ctx, a, d) {
        // A timeout assigns those left to the first AFV free for them.
        if (a.auto) {
          for (const rec of alPending(ctx, d).filter((x) => !x.vehicle && !x.crew)) {
            const v = alCandidates(ctx, d, rec.id)[0];
            if (v) ctx.emit(AL_ASSIGNED_EVENT, { al: rec.id, side: d.owner, vehicle: v });
          }
        }
        ctx.emit(AL_DONE_EVENT, { side: d.owner, key: doneKey(d) });
        ctx.popDecision(d.id);
        if (ctx.state.decisions.length) return;
        if (ctx.state.phase === 'setup') {
          if (askSetup(ctx)) return;
          ctx.proc<(c: Ctx) => void>('sk1.scenario.begin')(ctx);
          return;
        }
        if (askReinforcement(ctx)) return;
        advancePhase(ctx);
      },
    });
    r.autoResolver({
      id: 'asl.armorLeaders.timeout',
      decisionKind: AL_DECISION,
      resolve: (_env, _d, reason) =>
        reason === 'timeout' ? { type: 'armorLeader.done', auto: true } : null,
    });

    // ---------------------------------------------------------------- who is in the vehicle
    r.contribute({
      id: 'asl.al.vehicle',
      query: 'vehicle.armorLeader',
      layer: 0,
      apply: (_v, { vehicle: id }, env) => baseArmorLeader(env, id),
    });
    // D3.42: the crew's Morale is the Armor Leader's.
    r.contribute({
      id: 'asl.al.morale',
      query: 'vehicle.crewMorale',
      ref: 'ASLRB D3.42',
      apply: (v, { vehicle: id }, env) => armorLeaderOf(env, id)?.morale ?? v,
    });
    // An Inexperienced crew counter keeps its quasi-Armor Leader's Morale (D3.45, D3.42).
    r.contribute({
      id: 'asl.inexperienced.crewCounter',
      query: 'unit.morale',
      layer: 6,
      ref: 'ASLRB D3.45, D3.42',
      when: ({ unit }, env) =>
        isInexperienced(env.state.pieces[unit]) && !vehicle(env, env.state.pieces[unit]!),
      apply: () => 6,
    });

    // ---------------------------------------------------------------- D3.44: the DR he modifies
    const lead = (drm: number) => `${drm > 0 ? '+' : ''}${drm}`;
    r.contribute({
      id: AL_TH,
      query: 'ordnance.thDrm',
      ref: 'ASLRB D3.44, D3.45',
      label: (sc: ShotCtx, env) => {
        const al = leaderFor(env, sc.weapon, !!sc.shot.armorLeader, sc.mode)!;
        return al.quasi ? `${lead(al.drm)} Inexperienced Crew` : `${lead(al.drm)} Armor Leader`;
      },
      when: (sc, env) => !!leaderFor(env, sc.weapon, !!sc.shot.armorLeader, sc.mode),
      apply: (v, sc, env) => v + leaderFor(env, sc.weapon, !!sc.shot.armorLeader, sc.mode)!.drm,
    });
    r.contribute({
      id: AL_IFT,
      query: 'fire.drm',
      ref: 'ASLRB D3.44, D3.45',
      label: ({ attack }, env) => {
        const al = iftLeader(env, attack)!;
        return al.quasi ? `${lead(al.drm)} Inexperienced Crew` : `${lead(al.drm)} Armor Leader`;
      },
      when: ({ attack }, env) => !!iftLeader(env, attack),
      apply: (v, { attack }, env) => v + iftLeader(env, attack)!.drm,
    });
    // CC: the vehicle's own CC attack (D3.44). Taken unasked: a lower DR is never worse in CC.
    const ccLeader = (env: QueryEnv, attackers: PieceId[]): ArmorLeaderInfo | null => {
      if (attackers.length !== 1) return null;
      const p = env.state.pieces[attackers[0]!];
      return p && vehicle(env, p) ? armorLeaderOf(env, p.id) : null;
    };
    r.contribute({
      id: AL_CC,
      query: 'cc.drm',
      ref: 'ASLRB D3.44, D3.45',
      label: ({ attackers }, env) => {
        const al = ccLeader(env, attackers)!;
        return al.quasi ? `${lead(al.drm)} Inexperienced Crew` : `${lead(al.drm)} Armor Leader`;
      },
      when: ({ attackers }, env) => !!ccLeader(env, attackers),
      apply: (v, { attackers }, env) => v + ccLeader(env, attackers)!.drm,
    });
    // Bog Removal (D3.44; D8.3 "One armor leader in either AFV also modifies the colored dr"; Q&A to D8.3: with no assisting AFV too).
    r.contribute({
      id: AL_BOG,
      query: 'vehicle.bogRemovalDrm',
      ref: 'ASLRB D3.44, D8.3',
      label: 'Armor Leader (D3.44)',
      when: ({ vehicle: id }, env) => !armorLeaderOf(env, id)?.quasi,
      apply: (v, { vehicle: id }, env) => v + (armorLeaderOf(env, id)?.drm ?? 0),
    });
    r.contribute({
      id: AL_BOG_INEXP,
      query: 'vehicle.bogRemovalDrm',
      ref: 'ASLRB D3.45',
      label: 'Inexperienced Crew (D3.45)',
      when: ({ vehicle: id }, env) => !!armorLeaderOf(env, id)?.quasi,
      apply: (v, { vehicle: id }, env) => v + (armorLeaderOf(env, id)?.drm ?? 0),
    });
    // The HD Maneuver dr: "+x for that vehicle's Armor Leader modifier" (D4.22, D3.44). Taken unasked: a 9-1's -1 is
    // never worse, and an Inexperienced Crew's +1 is used whenever usable (D3.45). A normal one shows only when decisive.
    r.contribute({
      id: AL_HDM,
      query: 'vehicle.hdManeuverDrm',
      ref: 'ASLRB D4.22, D3.44, D3.45',
      label: ({ vehicle: id }, env) => {
        const al = armorLeaderOf(env, id)!;
        return al.quasi ? `${lead(al.drm)} Inexperienced Crew` : `${lead(al.drm)} Armor Leader`;
      },
      when: ({ vehicle: id }, env) => !!armorLeaderOf(env, id),
      apply: (v, { vehicle: id }, env) => v + armorLeaderOf(env, id)!.drm,
    });
    // Naming his direction for a shot or attack (A10.72): only with one there to give it.
    r.contribute({
      id: 'asl.al.shotIllegal',
      query: 'ordnance.illegal',
      ref: 'ASLRB D3.44, A10.72',
      apply: (v, { shot, mode }, env) =>
        v ?? (shot.armorLeader ? alDirectionIllegal(env, [shot.weapon], mode) : null),
    });
    r.contribute({
      id: 'asl.al.fireIllegal',
      query: 'fire.illegal',
      ref: 'ASLRB D3.44, A10.72',
      apply: (v, { decl, mode }, env) =>
        v ??
        (decl.armorLeader
          ? halftrackFgAlVehicle(env, decl.units, decl.sw)
            ? halftrackFgAlIllegal(env, decl)
            : decl.units.length
              ? "An Armor Leader directs only his vehicle's Main Armament, or his CE halftrack's Fire Group with other units (ASLRB D3.44, D6.65)"
              : alDirectionIllegal(env, decl.sw, mode)
          : null),
    });

    // ---------------------------------------------------------------- reveal
    r.on<{ weapon: PieceId; explain?: { id: string }[] }>({
      id: 'asl.al.revealTh',
      event: 'sk2.ordnance.shot',
      handler: (ctx, ev) => {
        if (!ev.payload.explain?.some((n) => n.id === AL_TH)) return;
        const v = firerVehicleOf(ctx, ev.payload.weapon);
        if (v) reveal(ctx, v.id, 'To Hit');
      },
    });
    r.on<{ attack: { parts: PieceId[] }; explain?: { id: string }[] }>({
      id: 'asl.al.revealIft',
      event: 'sk1.fire.attack',
      handler: (ctx, ev) => {
        if (!ev.payload.explain?.some((n) => n.id === AL_IFT || n.id === 'asl.ovr.leader')) return;
        const v = ev.payload.attack.parts.length
          ? firerVehicleOf(ctx, ev.payload.attack.parts[0]!)
          : null;
        if (v) reveal(ctx, v.id, 'IFT');
      },
    });
    r.on<{ attack: { attackers: PieceId[] } }>({
      id: 'asl.al.revealCc',
      event: 'sk1.cc.attack',
      handler: (ctx, ev) => {
        const [a] = ev.payload.attack.attackers;
        if (
          ev.payload.attack.attackers.length === 1 &&
          a &&
          ctx.state.pieces[a] &&
          vehicle(ctx, ctx.state.pieces[a]!)
        )
          reveal(ctx, a, 'CC');
      },
    });
    r.on<{ vehicle: PieceId; kind?: string; dr: [number, number]; mod?: number; morale: number }>({
      id: 'asl.al.revealCheck',
      event: 'sk3.vehicle.check',
      handler: (ctx, ev) => {
        const printed = printedMorale(ctx, ev.payload.vehicle);
        if (
          printed !== null &&
          ev.payload.morale !== printed &&
          moraleDecisive(ev.payload, printed)
        )
          reveal(ctx, ev.payload.vehicle, 'TC');
      },
    });
    r.on<{ vehicle: PieceId; dr: [number, number]; mod: number; morale: number }>({
      id: 'asl.al.revealImmobTc',
      event: IMMOB_TC_EVENT,
      handler: (ctx, ev) => {
        const printed = printedMorale(ctx, ev.payload.vehicle);
        if (
          printed !== null &&
          ev.payload.morale !== printed &&
          moraleDecisive({ ...ev.payload, kind: 'TC' }, printed)
        )
          reveal(ctx, ev.payload.vehicle, 'TC');
      },
    });
    r.on<{ vehicle: PieceId; colored: number; drm?: number }>({
      id: 'asl.al.revealBog',
      event: 'sk3.vehicle.unbog',
      handler: (ctx, ev) => {
        const lead = bogRemovalLeader(ctx, ev.payload.vehicle);
        if (
          lead &&
          !lead.al.quasi &&
          ev.payload.drm !== undefined &&
          bogOutcome(ev.payload.colored) !== bogOutcome(ev.payload.colored - lead.al.drm)
        )
          reveal(ctx, lead.vehicle, 'Bog Removal');
      },
    });

    r.on<HdAttemptEvent>({
      id: 'asl.al.revealHdm',
      event: HD_ATTEMPT_EVENT,
      handler: (ctx, ev) => {
        if (hdmDecisive(ctx, ev.payload)) reveal(ctx, ev.payload.vehicle, 'HD Maneuver');
      },
    });

    // A Gun Duel's order his modifier decided (C2.2401: the lower DRM fires first; D3.41: used "to verify/avoid a result").
    r.on<GunDuelEvent>({
      id: 'asl.al.revealGunDuel',
      event: GUN_DUEL_EVENT,
      handler: (ctx, ev) => {
        for (const side of ['vehicle', 'defender'] as const) {
          const v = duelSideVehicle(ctx, ev.payload, side);
          if (v && gunDuelDecisive(ctx, ev.payload, side)) reveal(ctx, v, 'Gun Duel');
        }
      },
    });

    // ---------------------------------------------------------------- D3.43: out with the crew, back with it
    const crewOut = (ctx: Ctx, vehicleId: PieceId, crew: PieceId | undefined) => {
      if (!crew || !ctx.state.pieces[crew]) return;
      const v = ctx.state.pieces[vehicleId];
      const rec = armorLeaderRecordIn(ctx, vehicleId);
      if (rec) ctx.emit(AL_DORMANT_EVENT, { al: rec.id, side: rec.side, vehicle: vehicleId, crew });
      if (isInexperienced(v)) {
        setTags(ctx, vehicleId, { [INEXP_CREW]: null });
        setTags(ctx, crew, { [INEXP_CREW]: true });
        ctx.emit(INEXPERIENCED_EVENT, { side: v!.side, crew, on: true });
      }
    };
    r.on<{ vehicle: PieceId; crew?: PieceId }>({
      id: 'asl.al.survival',
      event: CREW_SURVIVAL_EVENT,
      handler: (ctx, ev) => crewOut(ctx, ev.payload.vehicle, ev.payload.crew),
    });
    r.on<{ vehicle: PieceId; crew?: PieceId }>({
      id: 'asl.al.immobTc',
      event: IMMOB_TC_EVENT,
      priority: 1,
      handler: (ctx, ev) => crewOut(ctx, ev.payload.vehicle, ev.payload.crew),
    });
    r.on<{ vehicle: PieceId; crew: PieceId }>({
      id: 'asl.al.abandon',
      event: ABANDON_EVENT,
      handler: (ctx, ev) => crewOut(ctx, ev.payload.vehicle, ev.payload.crew),
    });
    r.on<{ crew: PieceId; vehicle: PieceId }>({
      id: 'asl.al.recrew',
      event: CREW_ENTERED,
      handler: (ctx, ev) => {
        const st = alState(ctx);
        for (const rec of st.records.filter((x) => x.crew === ev.payload.crew && !x.eliminated))
          ctx.emit(AL_RESTORED_EVENT, {
            al: rec.id,
            side: rec.side,
            crew: ev.payload.crew,
            vehicle: ev.payload.vehicle,
          });
        const inexp = (st.inexpCrews ?? []).includes(ev.payload.crew);
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (inexp) {
          ctx.emit(INEXPERIENCED_EVENT, { side: v?.side ?? '', crew: ev.payload.crew, on: false });
          setTags(ctx, ev.payload.vehicle, { [INEXP_CREW]: true });
        } else if (isInexperienced(v)) setTags(ctx, ev.payload.vehicle, { [INEXP_CREW]: null });
      },
    });

    // ---------------------------------------------------------------- D5.341, A26.211: his elimination
    r.afterAction({
      id: 'asl.armorLeaders.eliminate',
      run(ctx) {
        const st = ctx.state.ext[AL_EXT] as AlState | undefined;
        if (!st?.records.length) return;
        for (const rec of st.records) {
          if (!rec.vehicle || rec.eliminated) continue;
          const v = ctx.state.pieces[rec.vehicle];
          const destroyed = !v || v.loc.kind === 'eliminated' || isWreck(v);
          // Recall eliminates him; a Disabled MA Recall does not (Q&A to D3.7 & D5.341): only the Stun's Recall does.
          const recalled = !!v && !destroyed && isRecalled(v) && hasSTUN(v);
          if (!destroyed && !recalled) continue;
          const cause = destroyed ? 'destroyed' : 'recall';
          ctx.emit(AL_ELIMINATED_EVENT, {
            al: rec.id,
            side: rec.side,
            vehicle: rec.vehicle,
            def: rec.def,
            cause,
          });
          const d = alDef(ctx, rec);
          const vp = d ? 1 + Math.max(0, -d.leadership) : 1;
          ctx.emit('sk1.casualty', {
            unit: `${rec.vehicle}:al`,
            side: rec.side,
            kind: 'eliminated',
            defId: rec.def,
            vp,
            turn: ctx.state.turn,
            phase: ctx.state.phase,
            reason:
              cause === 'recall'
                ? 'Armor Leader eliminated by Recall (ASLRB D5.341)'
                : 'Armor Leader eliminated with his AFV',
          } satisfies Casualty);
        }
      },
    });

    // ---------------------------------------------------------------- the opponent's view
    // A Gun Duel against an attack that named a secret Armor Leader: the other side sees that attack's DRM, and the order it
    // gives, without him until he decides it (D3.41).
    r.redact({
      id: 'asl.armorLeaders.gunDuel',
      ext: GUN_DUEL_PENDING_EXT,
      redactExt(slice, viewer, env) {
        const p = slice as { action: Action; duel?: { def: DuelAttack; veh: DuelAttack } };
        const strip = (att: DuelAttack | undefined) => (att && secretNamed(env, att, viewer) ? unnamed(att) : att);
        const action = p.action as Action & DuelAttack;
        const out = { ...p, action: secretNamed(env, action, viewer) ? ({ ...action, ...unnamed(action) } as Action) : p.action };
        return p.duel ? { ...out, duel: { ...p.duel, def: strip(p.duel.def)!, veh: strip(p.duel.veh)! } } : out;
      },
      events: [GUN_DUEL_EVENT],
      redactEvent(ev, viewer, env) {
        const p = ev.payload as GunDuelEvent;
        let drm = p.drm;
        let named = p.armorLeader;
        for (const side of ['vehicle', 'defender'] as const) {
          const v = duelSideVehicle(env, p, side);
          const rec = v ? armorLeaderRecordIn(env, v) : undefined;
          const al = v ? armorLeaderOf(env, v) : null;
          if (!v || !rec || !al || al.quasi || !hiddenFrom(rec, viewer) || gunDuelDecisive(env, p, side)) continue;
          drm = { ...drm, [side]: drm[side] - al.drm };
          const { [side]: _gone, ...rest } = named ?? {};
          void _gone;
          named = rest;
        }
        if (drm === p.drm) return ev;
        const { armorLeader: _al, ...base } = p;
        void _al;
        return { ...ev, payload: { ...base, drm, ...(named && (named.vehicle || named.defender) ? { armorLeader: named } : {}) } };
      },
      redactDecision(d, viewer, env) {
        if (d.kind !== GUN_DUEL_DECISION) return d;
        const pending = env.state.ext[GUN_DUEL_PENDING_EXT] as { action: Action & DuelAttack } | undefined;
        const al = pending ? secretNamed(env, pending.action, viewer) : null;
        if (!al) return d;
        const q = d.data as unknown as GunDuelQuestion;
        if (q.vsBff) {
          const vDrm = (q.vDrm ?? 0) - al.drm;
          const options = q.options.map((o) => ({ ...o, order: o.drm < vDrm ? ('defender' as const) : ('drOff' as const) }));
          return { ...d, data: { ...q, vDrm, options } as unknown as Record<string, unknown> };
        }
        const defDrm = q.defDrm - al.drm;
        const options = q.options.map((o) => ({ ...o, order: duelOrder(o.drm, defDrm) }));
        return { ...d, data: { ...q, defDrm, options } as unknown as Record<string, unknown> };
      },
    });
    r.redact({
      id: 'asl.armorLeaders.redact',
      ext: AL_EXT,
      redactExt(slice, viewer) {
        const st = slice as AlState;
        const records = st.records.map((x) => (hiddenFrom(x, viewer) ? strip(x) : x));
        return { ...st, records };
      },
      events: [
        AL_ASSIGNED_EVENT,
        AL_UNASSIGNED_EVENT,
        AL_DORMANT_EVENT,
        AL_RESTORED_EVENT,
        'sk3.vehicle.check',
        IMMOB_TC_EVENT,
        'sk3.vehicle.unbog',
        HD_ATTEMPT_EVENT,
      ],
      redactEvent(ev: GameEvent, viewer, env) {
        if (
          ev.type === AL_ASSIGNED_EVENT ||
          ev.type === AL_UNASSIGNED_EVENT ||
          ev.type === AL_DORMANT_EVENT ||
          ev.type === AL_RESTORED_EVENT
        ) {
          const p = ev.payload as { al: string; side: SideId };
          const rec = alRecord(env, p.al);
          return rec && hiddenFrom(rec, viewer) ? null : ev;
        }
        if (ev.type === HD_ATTEMPT_EVENT) {
          // An attempt he did not decide shows the dr without him (D3.41).
          const h = ev.payload as HdAttemptEvent;
          const rec = armorLeaderRecordIn(env, h.vehicle);
          const al = armorLeaderOf(env, h.vehicle);
          if (!rec || !al || al.quasi || !hiddenFrom(rec, viewer) || !h.explain.some((n) => n.id === AL_HDM) || hdmDecisive(env, h)) return ev;
          return { ...ev, payload: { ...h, drm: h.drm - al.drm, final: h.final - al.drm, explain: h.explain.filter((n) => n.id !== AL_HDM) } };
        }
        const p = ev.payload as {
          vehicle: PieceId;
          kind?: string;
          dr: [number, number];
          mod?: number;
          morale: number;
          colored?: number;
          drm?: number;
          explain?: { id: string; label: string }[];
        };
        if (ev.type === 'sk3.vehicle.unbog') {
          // His own vehicle's Armor Leader, or the assisting AFV's (D8.3): a secret one he did not decide is left out.
          const lead = bogRemovalLeader(env, p.vehicle);
          const rec = lead ? armorLeaderRecordIn(env, lead.vehicle) : undefined;
          const al = lead?.al;
          if (
            !rec ||
            !hiddenFrom(rec, viewer) ||
            !al ||
            al.quasi ||
            p.drm === undefined ||
            p.colored === undefined ||
            bogOutcome(p.colored) !== bogOutcome(p.colored - al.drm)
          )
            return ev;
          const { drm: _drm, explain: _explain, ...rest } = p;
          const drm = p.drm - al.drm;
          // His line in the modifiers goes too: the own AFV's (D3.44) or the assisting AFV's (D8.3).
          const explain = (p.explain ?? []).filter((x) => x.id !== AL_BOG && x.id !== 'asl.bogAssist.leader');
          return {
            ...ev,
            payload: { ...rest, colored: p.colored - al.drm, ...(drm ? { drm } : {}), ...(explain.length ? { explain } : {}) },
          };
        }
        const rec = armorLeaderRecordIn(env, p.vehicle);
        if (!rec || !hiddenFrom(rec, viewer)) return ev;
        // A TC/MC his Morale did not decide shows the printed crew Morale (D3.41).
        const printed = printedMorale(env, p.vehicle);
        if (
          printed === null ||
          p.morale === printed ||
          moraleDecisive({ ...p, kind: ev.type === IMMOB_TC_EVENT ? 'TC' : p.kind }, printed)
        )
          return ev;
        return { ...ev, payload: { ...p, morale: printed } };
      },
    });
  },
};

// ---------------------------------------------------------------------------------------------------- D3.45 by SSR

const inexpParams = (env: QueryEnv): InexperiencedCrewsParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === INEXPERIENCED_CREWS_MODULE && s.params)
    .map((s) => s.params as unknown as InexperiencedCrewsParams);

/** The vehicles a scenario's `inexperienced-crews` rules name. */
export function inexperiencedVehicles(env: QueryEnv): PieceId[] {
  const out = new Set<PieceId>();
  for (const q of inexpParams(env)) {
    for (const id of q.pieces ?? []) out.add(id);
    for (const def of q.defs ?? []) {
      const all = Object.values(env.state.pieces)
        .filter((p) => p.side === q.side && p.defId === def && !!vehicle(env, p))
        .sort(byId);
      for (const p of q.count !== undefined ? all.slice(0, q.count) : all) out.add(p.id);
    }
  }
  return [...out].sort();
}

/**
 * Inexperienced Crews by SSR (ASLRB D3.45: "A SSR may specify certain armed vehicles to have Inexperienced Crews"): the named
 * vehicles' crews are marked as the game is created. The mark is public, as the SSR is; its effects are `asl.armorLeaders`'.
 */
export const inexperiencedCrewsModule: RuleModule = {
  id: 'ssr.inexperienced-crews',
  ref: 'ASLRB D3.45',
  summary:
    'A SSR gives certain armed vehicles Inexperienced Crews: each a quasi 6+1 Armor Leader (+1 on its MA, CC and Bog DR; Morale 6).',
  requires: ['asl.armorLeaders'],
  install(r) {
    r.setup({
      id: 'ssr.inexperienced-crews.mark',
      run(ctx) {
        for (const id of inexperiencedVehicles(ctx))
          if (ctx.state.pieces[id]) setTags(ctx, id, { [INEXP_CREW]: true });
      },
    });
  },
};
