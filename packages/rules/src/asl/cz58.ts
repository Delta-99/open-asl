import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, QueryResult, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, isVehicleDef, otherSide, statics, vehiclesInHex } from '../common/pieces';
import { UNKNOWN_DEF_ID, type VehicleDef } from '../common/statics';
import { hexOfLoc, locKey, locOf, type LocId } from '../common/location';
import { FP, discloseDrm, ffmoApplies, partLoc, type FireAttackCtx, type FireSecretDecidedFn, type FireSecretForcedFn } from '../sk1/fire';
import { OP, shotLosFrom, type OrdnanceSecretDecidedFn, type ResolveHitFn, type ShotCtx } from '../sk2/ordnance';
import { heightOf } from '../sk2/elevation';
import { isHidden } from '../sk2/status';
import { inMotion, isMovingTarget, isWreck } from '../sk3/status';
import { hindranceExempt } from './dugIn';
import { standsAsTerrain } from '../sk3/wrecks';
import { isConcealed } from '../sk4/status';
import { PHASE_DECISION } from '../common/turn';
import { moveState } from '../sk1/movement';
import { T } from '../sk1/status';
import { concealmentActive } from '../sk4/concealment';
import { startVehicle, vehicleCannotStart } from '../sk3/vehicleMove';
import { CZ_CA, CZ_CLAIM, czAt, czLook, czOffboard, dummyClaim, dummyVehicleTypes, isCz, isCz5, isDummyStack, movingDummyVehicle, offKey, realConcealedAt, removeDummyStack } from './concealment';

/*
 * 5/8" Dummy stacks (ASLRB A12.11, A12.2). "A 5/8" Dummy stack can claim to be an Emplaced Gun (without Emplacement TEM) or a
 * vehicle but, except for moving, is treated like a 1/2-inch Dummy stack for concealment loss." Its claim and Covered Arc
 * are set at setup (`asl/concealment.ts`, tags `czClaim`/`czCa`, Q&A [K33] to A2.9, A12.3 & C3.2).
 *
 * Moving (Q&A [K33] to A9.8 & A12.11: "Can I just call it an AFV and drive it ... ? Yes"): "Moves as …" (`cz.movesAs`) starts
 * the stack as one vehicle type of its side's OB still in play, whose MP, terrain costs, start and stop MP, Delay, VCA and
 * Motion it then follows through the vehicle movement rules (`vehicle.movesAs`, `moverDef`): its top "?" is the vehicle that
 * moves, the others go with it (`asl.cz.vehicleCarry`). It may start in Reverse (`reverse`: D2.2-D2.24, the multiplied cost
 * by the type it moves as) and end in Reverse Motion. The server caps the move at that type's MP; the other side reads the
 * MP spent and the VCA, never the type (A12.16: "players should simply not ask for verification of MF/MP expended by concealed
 * moving units in exchange for not exceeding the MF capability of any concealed unit"). What a Dummy cannot claim: no
 * Mechanical Reliability DR (Q&A [Kiri Naiman] to D2.51), no Bog Check (it has no vehicle to bog), no turret, no CE/BU or
 * other status (Q&A [Probst] to A12.2), no Smoke dispenser. It may not dismantle into 1/2" "?" (Q&A [K33] to A9.8 & A12.11).
 * A 5/8" Dummy stack claiming an Emplaced Gun does not move.
 *
 * Fired on: the Vehicle Target Type may be declared at any 5/8" "?" stack (C3.31: "only when firing at a specific vehicle
 * (even if HIP/concealed)"; the firer cannot know what is beneath, and legality never rests on it). The shot aims at the
 * concealed vehicle when one is there, else at the stack's top "?"; a hit on a Dummy stack removes it (Q&A [K33] to A12.11 &
 * D4.2 answers as if any hit does), and against a stack holding no vehicle (a Gun) it affects nothing: "a hit on the target
 * vehicle cannot itself cause damage to any other ... unit" (C3.31), and the outcome says only that no vehicle was hit (A12.16,
 * the verification limited to what is needed). A concealed vehicle's Target Size is a secret contribution, shown only when it
 * decides the shot (A12.2), as a Gun's is (`asl.cz.thSecret`).
 *
 * D9.4: a concealed AFV is a +1 Hindrance like any AFV, "If the Hindrance DRM of a concealed AFV would actually change the
 * result of an attack, the owner must show that it is not a Dummy stack" (a HIP AFV alike: Q&A [K33] to A12.3 & D9.4). So a
 * concealed or hidden AFV hinders no LOS openly (`vehicle.hindersOpenly`); its +1, and that of a 5/8" Dummy stack claiming a
 * vehicle, is a secret contribution to the attack's DRM (an IFT attack's, or a To Hit DR's), with FFMO negated where it would
 * have applied. When the +1 would change the result (or, before the DR, whether a broken target goes DM), the Dummy stacks
 * giving it are removed and the attack resolved without them; a real AFV still deciding it is shown (`asl.cz.shown`, reason
 * 'hindrance') and its +1 applied. Otherwise nothing is told and the +1 is dropped for real and Dummy alike.
 */

/** A 5/8" Dummy stack's "Moves as …": its "?" (the whole stack) and the vehicle type they move as. */
export type CzMovesAsAction = Action & { type: 'cz.movesAs'; units: PieceId[]; as: string; reverse?: true };

/** The vehicle type a 5/8" "?" moves as now: the moving Dummy stack's, without what a Dummy cannot claim (see above). */
function movesAsDef(env: QueryEnv, p: Piece): VehicleDef | null {
  if (!isCz5(p) || movingDummyVehicle(env)?.id !== p.id) return null;
  return claimedType(env, moveState(env)!.czAs!);
}
function claimedType(env: QueryEnv, defId: string): VehicleDef | null {
  const d = statics(env).counters[defId];
  if (!d || !isVehicleDef(d)) return null;
  const { redMp: _r, stallOn11: _s, stallOn12: _s12, smoke: _sm, ...rest } = d;
  void _r;
  void _s;
  void _s12;
  void _sm;
  return { ...rest, turret: 'NT' } as VehicleDef;
}

/** The "?" of the stack a 5/8" "?" belongs to: on the map, or waiting offboard to enter. */
function stackOf(env: QueryEnv, p: Piece): Piece[] {
  if (p.loc.kind === 'hex') return czAt(env, locKey(p.loc), p.side);
  return p.loc.kind === 'offboard' && offKey(p) ? czOffboard(env, p.loc.hex!, p.side) : [];
}

/** Why `units` may not start moving now as the vehicle type `as` (A12.11, A12.16), or null. */
export function movesAsIllegal(env: QueryEnv, side: string, units: PieceId[], as: string, reverse = false): string | null {
  if (!concealmentActive(env)) return 'Concealment is not in play';
  if (env.state.phase !== 'MPh' || side !== env.state.attacker) return 'Only in your Movement Phase';
  if (moveState(env)) return 'Finish moving the current stack first';
  const ps = units.map((u) => env.state.pieces[u]);
  if (!ps.length || ps.some((p) => !p || !isCz(p) || p.side !== side)) return 'Not one of your "?" stacks';
  const stack = stackOf(env, ps[0]!);
  if (!stack.length || stack.length !== ps.length || ps.some((p) => !stack.includes(p!))) return 'The whole stack moves: name every "?" of it';
  const first = ps[0]!;
  const real =
    first.loc.kind === 'hex'
      ? realConcealedAt(env, locKey(first.loc), side).length
      : Object.values(env.state.pieces).filter((q) => q.side === side && !isCz(q) && offKey(q) === offKey(first) && q.tags['concealed'] === true).length;
  if (real || !ps.every((p) => isCz5(p!))) return 'Only a 5/8" Dummy stack moves as the vehicle it claims (A12.11)';
  const claim = ps.find((p) => typeof p!.tags[CZ_CLAIM] === 'string')?.tags[CZ_CLAIM];
  if (claim === 'gun') return 'A 5/8" Dummy stack claiming an Emplaced Gun does not move (A12.11)';
  if (claim !== 'vehicle') return 'Only a 5/8" Dummy stack claiming a vehicle moves as one (A12.11)';
  if (ps.some((p) => p!.tags[T.moved])) return 'The stack has already moved this phase';
  const types = dummyVehicleTypes(env, side);
  if (!types.includes(as)) {
    if (!types.length) return 'No vehicle of your side is in play for it to move as (A12.11, A12.16)';
    return 'It moves only as a vehicle type of your side still in play (A12.16: never beyond any concealed unit\'s capability)';
  }
  const top = (ps as Piece[]).slice().sort(byId)[0]!;
  // Reverse Movement is a vehicle movement rule the stack moves by too (ASLRB D2.2, D2.23): declared on the start MP, so
  // not by a stack in Motion, which carries on in its own direction (D2.24).
  if (reverse && ps.some((p) => inMotion(p!))) return 'In Motion the stack carries on in its own direction: stop and start again to reverse (ASLRB D2.23)';
  return vehicleCannotStart(env, top.id, claimedType(env, as)!);
}

/** Every legal "Moves as …" of `side` now: each of its 5/8" "?" stacks, as each vehicle type it may move as. */
function movesAsChoices(env: QueryEnv, side: string): CzMovesAsAction[] {
  if (!concealmentActive(env) || env.state.phase !== 'MPh' || side !== env.state.attacker || moveState(env)) return [];
  const stacks = new Map<string, PieceId[]>();
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== side || !isCz5(p) || p.tags[CZ_CLAIM] !== 'vehicle') continue;
    const units = stackOf(env, p).map((q) => q.id).sort();
    if (units.length) stacks.set(units.join(','), units);
  }
  const types = dummyVehicleTypes(env, side);
  const out: CzMovesAsAction[] = [];
  for (const units of [...stacks.values()].sort((a, b) => (a[0]! < b[0]! ? -1 : 1))) {
    for (const as of types) {
      if (!movesAsIllegal(env, side, units, as)) out.push({ type: 'cz.movesAs', units, as } as CzMovesAsAction);
      if (!movesAsIllegal(env, side, units, as, true)) out.push({ type: 'cz.movesAs', units, as, reverse: true } as CzMovesAsAction);
    }
  }
  return out;
}

/** The top "?" of an enemy 5/8" "?" stack in a Location, or its stand-in in a view that shows only that (A12.2). */
function bigStackAt(env: QueryEnv, target: LocId, side: SideId): PieceId | null {
  const enemy = otherSide(env.state, side);
  if (!enemy) return null;
  const cz = czAt(env, target, enemy);
  if (cz.length) return czLook(env, target, enemy).big ? cz[0]!.id : null;
  const standIn = Object.values(env.state.pieces).find((p) => p.defId === UNKNOWN_DEF_ID && p.side === enemy && p.tags['big'] === true && locOf(env.state, p) === target);
  return standIn?.id ?? null;
}

// ---------------------------------------------------------------- D9.4

/** A hex whose secret +1 Hindrance a LOS crosses (D9.4): the concealed or hidden AFV there, or a 5/8" Dummy stack claiming a vehicle. */
export interface SecretHinderer {
  loc: LocId;
  side: SideId;
  /** The real AFV, or null for a Dummy stack. */
  vehicle: PieceId | null;
}
export const AFV_HINDRANCE = 'asl.cz.afvHindrance';
export const AFV_HINDRANCE_TH = 'asl.cz.afvHindranceTh';

/** An AFV or wreck in `hex` whose Hindrance every LOS through it takes (`sk3.wrecks`): the step is hindered already. */
const openHinderer = (env: QueryEnv, hex: HexId) =>
  vehiclesInHex(env, hex).some((v) => standsAsTerrain(env, v) && env.query('vehicle.isTerrain', { vehicle: v.id }, true) && env.query('vehicle.hindersOpenly', { vehicle: v.id }, true));

/** The secret AFV Hindrances a same-level LOS from `from` to `to` passes through, once per hex (D9.4; SK4 7.4.1). */
export function secretHinderers(env: QueryEnv, from: LocId, to: LocId): SecretHinderer[] {
  if (!concealmentActive(env)) return [];
  const map = statics(env).map;
  const [fromHex, toHex] = [hexOfLoc(from), hexOfLoc(to)];
  const lo = heightOf(env, from);
  if (heightOf(env, to) !== lo || fromHex === toHex) return [];
  const cands = new Map<HexId, SecretHinderer>();
  for (const p of Object.values(env.state.pieces).sort(byId)) {
    if (p.loc.kind !== 'hex' || p.loc.hex === fromHex || p.loc.hex === toHex) continue;
    const loc = locKey(p.loc);
    if (isVehicleDef(defOf(env, p)) && !isWreck(p) && !hindranceExempt(env, p) && (isConcealed(p) || isHidden(p)) && standsAsTerrain(env, p) && env.query('vehicle.isTerrain', { vehicle: p.id }, true)) {
      if (!cands.get(p.loc.hex)?.vehicle) cands.set(p.loc.hex, { loc, side: p.side, vehicle: p.id });
    } else if (isCz5(p) && !cands.has(p.loc.hex) && dummyClaim(env, loc, p.side) === 'vehicle' && !czAt(env, loc, p.side).some(isMovingTarget)) {
      cands.set(p.loc.hex, { loc, side: p.side, vehicle: null });
    }
  }
  if (!cands.size) return [];
  const steps = map.lineSteps ? map.lineSteps(fromHex, toHex) : map.los(fromHex, toHex).crossed.filter((c) => c.hex !== fromHex && c.hex !== toHex).map((c) => [c.hex]);
  const seenByBoth = (h: HexId) => map.los(fromHex, h).clear && map.los(toHex, h).clear;
  const out: SecretHinderer[] = [];
  for (const step of steps) {
    if (step.some((h) => openHinderer(env, h))) continue;
    const h = step.find((x) => cands.has(x) && (map.hex(x)?.elevation ?? 0) === lo && seenByBoth(x));
    if (h) out.push(cands.get(h)!);
  }
  return out;
}
/** The worst of an IFT attack's firing Locations (as the LOS Hindrance is, SK1 3.3.1). */
const attackHinderers = (env: QueryEnv, attack: FireAttackCtx): SecretHinderer[] =>
  attack.losBlind ? [] : [...new Set(attack.parts.map((p) => partLoc(env, p)))].map((from) => secretHinderers(env, from, attack.target)).sort((a, b) => b.length - a.length)[0] ?? [];
const shotHinderers = (env: QueryEnv, sc: ShotCtx): SecretHinderer[] => (sc.losBlind ? [] : secretHinderers(env, shotLosFrom(sc), sc.target));

/**
 * D9.4's showing. The secret Hindrance counts every concealed or hidden hinderer, real or Dummy, as the firer would have to
 * reckon with it; it is settled alike for all of them, so the firer learns nothing that tells a Dummy from a real AFV:
 * - when that +1 changes what the attack does (`decisive`: the result after the DR; before it, whether a broken target goes
 *   DM), every hinderer is shown: a Dummy stack cannot be, and is removed (the DRM worked out again without it, `recompute`;
 *   A12.11: a Dummy is no AFV); a real AFV is shown (`asl.cz.shown`, reason 'hindrance') and its +1 applies, as a public DRM;
 * - otherwise (`quiet`) the +1 is dropped from the DRM for real and Dummy alike: it changes nothing a player sees, and a Dummy's
 *   must never reach a result. Before the DR nothing is dropped yet: the DR may still make it decide.
 */
function settleHindrance(ctx: Ctx, full: QueryResult<number>, id: string, decisive: (r: QueryResult<number>) => boolean, recompute: () => QueryResult<number>, hinderers: SecretHinderer[], quiet: 'drop' | 'keep'): QueryResult<number> {
  const entry = (r: QueryResult<number>) => r.trace.find((t) => t.id === id && !t.suppressedBy && t.before !== t.after);
  const e = entry(full);
  // None, or already shown (public) before the DR.
  if (!e || !e.secret) return full;
  if (!decisive(full)) return quiet === 'drop' ? dropEntry(full, id) : full;
  const dummies = hinderers.filter((h) => !h.vehicle && czAt(ctx, h.loc, h.side).length);
  for (const d of dummies) removeDummyStack(ctx, d.loc, d.side, 'hindrance');
  const out = dummies.length ? recompute() : full;
  if (!entry(out)) return out;
  if (!decisive(out)) return quiet === 'drop' ? dropEntry(out, id) : out;
  for (const h of hinderers) {
    const v = h.vehicle ? ctx.state.pieces[h.vehicle] : undefined;
    if (v && (isConcealed(v) || isHidden(v))) ctx.emit('asl.cz.shown', { loc: h.loc, side: h.side, def: v.defId, reason: 'hindrance' });
  }
  return { value: out.value, trace: out.trace.map((t) => (t.id === id ? (({ secret: _s, ...rest }) => rest)(t) : t)) as QueryResult<number>['trace'] };
}
/** `r` without the secret Hindrance's entry. */
function dropEntry(r: QueryResult<number>, id: string): QueryResult<number> {
  const e = r.trace.find((t) => t.id === id && !t.suppressedBy);
  if (!e) return r;
  return { value: r.value - ((e.after as number) - (e.before as number)), trace: r.trace.filter((t) => t !== e) };
}
/** `r` with only the secret Hindrance kept secret: what `discloseDrm` decides of it alone. */
const onlySecret = (r: QueryResult<number>, id: string): QueryResult<number> => ({ value: r.value, trace: r.trace.map((t) => ({ ...t, secret: t.id === id ? (true as const) : undefined })) as QueryResult<number>['trace'] });

export const aslCz58Module: RuleModule = {
  id: 'asl.cz58',
  ref: 'ASLRB A12.11, A12.2, A12.16',
  summary: '5/8" Dummy stacks: moving as the vehicle they claim.',
  requires: ['asl.concealment', 'sk3.vehicleMove'],
  install(r) {
    r.contribute({ id: 'asl.cz58.movesAs', query: 'vehicle.movesAs', ref: 'ASLRB A12.11', apply: (v, { piece }, env) => v ?? (env.state.pieces[piece] ? movesAsDef(env, env.state.pieces[piece]!) : null) });
    // Its VCA is the Covered Arc it was placed with until it turns (Q&A [K33] to A2.9, A12.3 & C3.2).
    r.contribute({
      id: 'asl.cz58.vca',
      query: 'vehicle.moverVca',
      ref: 'ASLRB A12.11',
      apply: (v, { piece }, env) => (typeof env.state.pieces[piece]?.tags[CZ_CA] === 'number' ? (env.state.pieces[piece]!.tags[CZ_CA] as number) : v),
    });
    // No Bog Check for a Dummy stack: there is no vehicle to bog (A12.11, A12.16).
    r.contribute({ id: 'asl.cz58.noBog', query: 'vehicle.bogIn', ref: 'ASLRB A12.11', apply: (v, { vehicle }, env) => v && !isCz(env.state.pieces[vehicle]) });

    // ---------------------------------------------------------------- fired on (C3.31, A12.11, A12.2)
    r.event<{ loc: LocId; side: SideId; weapon: PieceId }>({ type: 'asl.cz.noVehicle', apply() {} });
    r.contribute({
      id: 'asl.cz58.vttStack',
      query: 'ordnance.vttStack',
      ref: 'ASLRB C3.31, A12.2, A12.11',
      apply: (v, { target, side }, env) => v ?? (concealmentActive(env) ? bigStackAt(env, target, side) : null),
    });
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      const p = sc.shot.targetType === 'VTT' && sc.targetVehicle ? ctx.state.pieces[sc.targetVehicle] : undefined;
      // A hit on the Infantry or Area Target Type at a 5/8" Dummy stack removes it too ("any hit": Q&A [K33] to A12.11 &
      // D4.2); the Known units there take the hit as they would.
      if (!p && hit.hit && sc.shot.targetType !== 'VTT' && concealmentActive(ctx)) {
        const enemy = otherSide(ctx.state, sc.side);
        if (enemy && isDummyStack(ctx, sc.target, enemy) && czAt(ctx, sc.target, enemy).some(isCz5)) removeDummyStack(ctx, sc.target, enemy, 'hit');
      }
      if (!p || !isCz(p) || p.loc.kind !== 'hex') return next!(ctx, sc, hit, targets, results);
      if (!hit.hit) return [];
      const loc = locKey(p.loc);
      // A Dummy stack hit is removed; a stack with no vehicle in it (a Gun beneath) is not harmed by a hit on a vehicle.
      if (isDummyStack(ctx, loc, p.side)) removeDummyStack(ctx, loc, p.side, 'hit');
      else ctx.emit('asl.cz.noVehicle', { loc, side: p.side, weapon: sc.weapon });
      return [];
    });

    // ---------------------------------------------------------------- D9.4
    r.contribute({ id: 'asl.cz58.hindersOpenly', query: 'vehicle.hindersOpenly', ref: 'ASLRB D9.4', apply: (v, { vehicle }, env) => v && !(concealmentActive(env) && !!env.state.pieces[vehicle] && !isWreck(env.state.pieces[vehicle]!) && (isConcealed(env.state.pieces[vehicle]!) || isHidden(env.state.pieces[vehicle]!))) });
    r.contribute({
      id: AFV_HINDRANCE,
      query: 'fire.drm',
      ref: 'ASLRB D9.4',
      secret: true,
      label: ({ attack }, env) => `+${attackHinderers(env, attack).length} AFV Hindrance${ffmoApplies(env, attack) ? ', FFMO negated' : ''}`,
      when: ({ attack }, env) => attackHinderers(env, attack).length > 0,
      apply: (v, { attack }, env) => v + attackHinderers(env, attack).length + (ffmoApplies(env, attack) ? 1 : 0),
    });
    r.contribute({
      id: AFV_HINDRANCE_TH,
      query: 'ordnance.thDrm',
      ref: 'ASLRB D9.4',
      secret: true,
      label: (sc, env) => `+${shotHinderers(env, sc).length} AFV Hindrance`,
      when: (sc, env) => shotHinderers(env, sc).length > 0,
      // A Hindrance negates FFMO too (SK4 To Hit case 19): the -1 FFMO taken back where it applied without it.
      apply: (v, sc, env) => v + shotHinderers(env, sc).length + (sc.movingInfo && !sc.movingInfo.pinned && sc.hindrance === 0 && env.query('hex.openGround', { hex: sc.target }, false) ? 1 : 0),
    });
    r.procedure<FireSecretDecidedFn>(FP.secretDecided, (next) => (ctx, attack, column, dieTotal, full) => {
      const res = next!(ctx, attack, column, dieTotal, full);
      return settleHindrance(ctx, res, AFV_HINDRANCE, (r) => column !== null && discloseDrm(ctx, attack, column, dieTotal, onlySecret(r, AFV_HINDRANCE)).value === r.value, () => ctx.explain('fire.drm', { attack }, 0), attackHinderers(ctx, attack), 'drop');
    });
    // Before the DR: where the AFV Hindrance alone decides whether a broken target goes DM (SK1 3.2.1), it is settled then.
    r.procedure<FireSecretForcedFn>(FP.secretForced, (next) => (ctx, attack, full, forces) => {
      const res = next!(ctx, attack, full, forces);
      return settleHindrance(ctx, res, AFV_HINDRANCE, (r) => forces(onlySecret(r, AFV_HINDRANCE)), () => ctx.explain('fire.drm', { attack }, 0), attackHinderers(ctx, attack), 'keep');
    });
    r.procedure<OrdnanceSecretDecidedFn>(OP.secretDecided, (next) => (ctx, sc, full, outcome) => {
      const res = next!(ctx, sc, full, outcome);
      const n = (r: QueryResult<number>) => r.trace.filter((t) => t.id === AFV_HINDRANCE_TH && !t.suppressedBy).reduce((a, t) => a + ((t.after as number) - (t.before as number)), 0);
      return settleHindrance(ctx, res, AFV_HINDRANCE_TH, (r) => outcome(r.value) !== outcome(r.value - n(r)), () => ctx.explain('ordnance.thDrm', sc, 0), shotHinderers(ctx, sc), 'drop');
    });

    r.action<CzMovesAsAction>({
      type: 'cz.movesAs',
      decisionKinds: [PHASE_DECISION],
      // Every legal start, for random play; the computer opponent never moves a 5/8" Dummy stack (it leaves `cz.movesAs`
      // out of its candidates): its owner's choice, from the stack's wheel.
      legal: (env, d) => movesAsChoices(env, d.owner),
      validate: (env, a) => movesAsIllegal(env, a.side, a.units, a.as, !!a.reverse),
      resolve(ctx: Ctx, a) {
        const top = a.units.map((u) => ctx.state.pieces[u]!).sort(byId)[0]!;
        startVehicle(ctx, top.id, { def: claimedType(ctx, a.as)!, czAs: a.as });
        const ms = moveState(ctx);
        if (a.reverse && ms?.vehicle?.started) ctx.emit('sk1.move.state', { state: { ...ms, vehicle: { ...ms.vehicle, reverse: true } } });
      },
    });
  },
};
