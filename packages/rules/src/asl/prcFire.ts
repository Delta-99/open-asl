import type { Action, Ctx, Piece, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { defOf, swHeldBy } from '../common/pieces';
import { locOf, type LocId } from '../common/location';
import type { SwDef, VehicleDef } from '../common/statics';
import { PHASE_DECISION } from '../common/turn';
import { FP, directorsOf, simpleDeclarations, type FireDeclaration, type FireMode, type ResolveFireFn } from '../sk1/fire';
import { isFireTargetFor } from '../sk1/known';
import { OP, type OrdnancePauseFn, type OrdnanceResumeFn } from '../sk2/ordnance';
import { moveInternals, moveState } from '../sk1/movement';
import { T, fireMarker, isGoodOrder, pieceOf, smc } from '../sk1/status';
import { T3, inMotion, isMovingTarget, vehicle } from '../sk3/status';
import { entrySpent } from '../sk3/vehicleMove';
import { fireGroupIllegal } from './halftrackFg';
import { isHalftrackLike } from './halftracks';
import { isRider, prcOf, prcVehicleOf } from './passengers';

/*
 * Passengers and Riders as firers (ASLRB D6.1, D6.22, D6.63-D6.65, D6.72, D.3, D2.4, D2.42, D3.3). Full ASL only: no Starter
 * Kit unit is ever aboard a vehicle, so `fire.extraFirers` keeps its empty default there.
 * - Who fires (`fire.extraFirers`): a vehicle's Good Order Passengers and Riders (not a SMC manning it as its crew, A21.22,
 *   who fires only its armament), each vehicle's PRC a firing stack of their own in its Location (D6.64), unless
 *   `prc.fireRefusal` says otherwise. Their LOS and range are from the vehicle's Location.
 * - SW (D6.1): "LMG, PIAT, and Thrown DC are the only SW which can be fired by Passengers [EXC: Desperation attacks by
 *   SCW/RCL as per C13.8-.81]" (Q&A A9.8 & D6.1: no assembly or dismantling aboard); D6.22 "Riders may not use SW".
 * - Mounted Fire: "Passengers ... have their FP halved for Mounted Fire [EXC: armored halftracks; 6.63] (in addition to any
 *   penalties for Bounding (First) Fire/Motion)" (D6.1, D6.72: "in addition to any other application of halved or Area
 *   Fire"); a Carrier is treated as a halftrack (D6.8). D6.63: "If an armored halftrack moves, all fire from its Passengers
 *   is halved as either Bounding First Fire during that MPh or as AFPh Fire" (Q&A to D6.63: not halved twice in the AFPh:
 *   the AFPh halving is that Bounding Fire). D6.22: Riders "must use halved FP as Mounted Fire ... (quartered if the vehicle
 *   has moved or is in Motion ...)": a quarter in all, the AFPh halving being part of it, not on top. D2.42: the PRC of a
 *   Motion/Non-Stopped vehicle are halved as Motion Fire, "cumulative with ... AFPh Fire ... and Mounted Fire".
 * - D2.4: a vehicle that starts its Player Turn in Motion "(and its PRC)" may not Prep Fire.
 * - D.3: "Should any vehicle/its-PRC fire in its PFPh, it may neither move in the subsequent MPh nor fire during that MPh or
 *   the subsequent AFPh (although Passengers/Riders that have not yet fired may unload in the MPh)": at the end of the PFPh
 *   the vehicle of a PRC that Prep Fired takes the Prep Fire counter itself, so it neither moves nor fires on, and its
 *   other PRC unload where it stands (D6.5).
 * - D3.3: PRC fire Bounding First Fire in their vehicle's MPh (`prc.bff`), halved as such, and "Passengers/Riders which fire
 *   ... during a MPh may not unload in that phase" (D6.5). "A vehicle (including its PRC) with either a Prep Fire or Bounding
 *   Fire counter cannot fire during its AFPh": the vehicle and its PRC share one Bounding Fire counter ("a vehicle/its
 *   Passengers/Riders may move and also fire ... this is termed Bounding First Fire", and C2.2401 counts "Passenger FP/SW"
 *   as the vehicle's Bounding First Fire), so once either fired it in the MPh neither fires in the AFPh
 *   (`vehicleBoundingFired`). In the MPh itself the vehicle may still fire its other weapons (D3.3: it "may move again ...
 *   after using Bounding First Fire").
 * - Fire Groups (D6.64): "A Passenger may be part of a FG composed only of other Passengers/vehicular-mounted non-ordnance
 *   weapons, and only if all elements of that FG are on the same vehicle [EXC: CE halftrack Passengers may be part of a FG
 *   composed of other Carriers/halftracks (as above), and/or other Passengers of the same or another CE halftrack, and/or
 *   Infantry/Cavalry]. AFV Riders may be part of a FG composed only of other Riders on the same vehicle and/or that
 *   vehicle's AAMG". PRC that may not join the units on foot are not bound to fire with them (A7.55, `fire.fgLoc`).
 * - Leadership (D6.65): "The leadership modifier of any CE (or otherwise exposed to fire) leader Passenger may be used to
 *   direct the fire of other Passengers in that halftrack ... However, it may not be used to direct the fire of other units
 *   in the hex if that halftrack has entered a new hex/hexside or been in Motion during that phase."
 * - Q&A A7.9: "Fire from Passengers/Riders is not considered vehicular fire for purposes of Cowering": it cowers as
 *   Infantry fire does (no contribution needed).
 * The Fire Group composition, a vehicle's own MGs included, is `asl/halftrackFg.ts`'s (D6.64).
 */

declare module '@asl/engine' {
  interface QueryCatalog {
    /**
     * Why Passenger/Rider `unit` may not fire in `mode` (with its SW `sw`, when given), or null (ASLRB D6.1, D6.22, D6.62,
     * D.3, D2.4). `target`: the Location it would fire at (A6.5 Reciprocity: a BU armored halftrack's Passengers return fire
     * at a firer high enough above them, D6.61); `anyTarget`: whether it may fire at some target now. Without either the
     * unit must be free to fire at any target (as for directing or Spotting). Contributions return the first problem found.
     */
    'prc.fireRefusal': { ctx: { unit: PieceId; mode: FireMode; sw?: PieceId; target?: LocId; anyTarget?: true }; value: string | null };
  }
}

export type PrcFireAction = Action & { type: 'prc.bff'; decl: FireDeclaration };

/** `prc.fireRefusal`: why `unit` aboard a vehicle may not fire in `mode` (with `sw`), or null. */
export const prcFireRefusal = (env: QueryEnv, unit: PieceId, mode: FireMode, sw?: PieceId, at?: { target?: LocId; anyTarget?: true }): string | null =>
  env.query('prc.fireRefusal', { unit, mode, ...(sw ? { sw } : {}), ...(at?.target ? { target: at.target } : {}), ...(at?.anyTarget ? { anyTarget: true as const } : {}) }, null);

export { prcVehicleOf };

/**
 * Whether `d` is an armored halftrack (D6.6) or a Carrier, "treated as a halftrack" (D6.8): its Passengers take no Mounted
 * Fire halving (D6.63).
 */
const armoredTransport = (d: VehicleDef | null | undefined): boolean => isHalftrackLike(d);

/** The firing unit of a part: a unit firing its own FP, or a SW's holder. */
const holderOf = (env: QueryEnv, id: PieceId): Piece | undefined => {
  const p = env.state.pieces[id];
  return p?.loc.kind === 'held' ? env.state.pieces[p.loc.by] : p;
};

/**
 * Whether `v` has moved this Player Turn, or is moving now and has expended MP (D6.22, D6.63). A vehicle that has begun its
 * MPh and expended nothing yet has not moved: its PRC may fire Bounding First Fire "at the outset of its MPh prior to
 * movement" (D3.3), and then D6.22 halves a Rider's FP only as Mounted Fire, and D6.63 ("If an armored halftrack moves")
 * does not halve a Passenger's.
 */
function vehicleMoved(env: QueryEnv, v: Piece): boolean {
  const ms = moveState(env);
  if (ms?.vehicle && ms.units[0] === v.id) return ms.hexesEntered > 0 || (ms.spent[v.id] ?? 0) > entrySpent(env, v, vehicle(env, v)?.mp ?? 0);
  return v.tags[T.moved] !== undefined && v.side === env.state.attacker;
}

/** Whether a vehicle has entered a new hex/hexside or been in Motion during the current phase (D6.65). */
const movedThisPhase = (env: QueryEnv, v: Piece): boolean => inMotion(v) || (env.state.phase === 'MPh' && vehicleMoved(env, v)) || (isMovingTarget(v) && v.side === env.state.attacker && env.state.phase === 'MPh');

/** Whether a piece fired Bounding First Fire this MPh: its fire counter, or (a unit) the SW it fired as such. */
const firedBff = (env: QueryEnv, p: Piece): boolean =>
  fireMarker(p) === 'bff' || p.tags[T.firedSwAs] === 'bff' || swHeldBy(env.state, p.id).some((w) => fireMarker(w) === 'bff');

/** Whether any PRC of vehicle `v` fired Bounding First Fire this Player Turn (D3.3), so that the vehicle wears the counter. */
export const prcBoundingFired = (env: QueryEnv, v: PieceId): boolean => prcOf(env, v).some((p) => firedBff(env, p));

/**
 * Whether vehicle `v` or its PRC wear a Bounding Fire counter (D3.3): one of its PRC fired Bounding First Fire, or the
 * vehicle did with something other than a lone weapon that kept its Multiple ROF (D3.3 EXC).
 */
export function vehicleBoundingFired(env: QueryEnv, v: PieceId): boolean {
  const p = env.state.pieces[v];
  if (!p) return false;
  if (p.tags[T3.bff] && !p.tags[T3.bffRof] && !swHeldBy(env.state, v).some((w) => w.tags[T3.bffRof])) return true;
  return prcBoundingFired(env, v);
}

/** D3.3: why vehicle `v` (with its PRC) may not fire in `mode` because it wears a Bounding Fire counter, or null. */
export const VEHICLE_BFF_NO_AFPH = 'A vehicle (including its PRC) with a Bounding Fire counter cannot fire during its AFPh (ASLRB D3.3)';
export const vehicleBffAfphBar = (env: QueryEnv, v: PieceId, mode: FireMode): string | null =>
  mode === 'advancing' && vehicleBoundingFired(env, v) ? VEHICLE_BFF_NO_AFPH : null;

/**
 * The vehicle whose own weapon `id` is (the vehicle itself firing its MA/IFE, or a MG it holds), or null. Its PRC's weapons
 * are theirs.
 */
function vehicleOfWeapon(env: QueryEnv, id: PieceId): PieceId | null {
  const p = env.state.pieces[id];
  if (!p) return null;
  if (vehicle(env, p) && p.loc.kind === 'hex') return p.id;
  const h = p.loc.kind === 'held' ? env.state.pieces[p.loc.by] : undefined;
  return h && vehicle(env, h) ? h.id : null;
}

/** The SW Passengers may fire (D6.1): LMG, PIAT and DC (thrown). */
const PASSENGER_SW = new Set(['LMG', 'PIAT', 'DC']);

/** The base refusals of `prc.fireRefusal`: the unit's own status and its vehicle's, the SW it may use, D2.4, D.3, D3.3. */
function baseRefusal(env: QueryEnv, unit: PieceId, mode: FireMode, swId?: PieceId): string | null {
  const p = env.state.pieces[unit];
  if (p?.loc.kind === 'aboard' && p.loc.as === 'crew') return 'A SMC manning a vehicle as its crew fires only its armament (ASLRB A21.22)';
  const v = prcVehicleOf(env, p);
  if (!p || !v) return null;
  if (mode === 'fpf') return 'Final Protective Fire is not for units aboard a vehicle (ASLRB A8.31, D6.1)';
  if (mode === 'prep' && inMotion(v)) return 'Its vehicle started the Player Turn in Motion: its Passengers/Riders may not Prep Fire (ASLRB D2.4)';
  if (mode === 'bounding') {
    const ms = moveState(env);
    if (!ms?.vehicle || ms.units[0] !== v.id) return 'Passengers/Riders fire Bounding First Fire only while their vehicle moves (ASLRB D3.3)';
  }
  // D.3: the vehicle took the Prep Fire counter for its PRC's (or its own) Prep Fire.
  if ((mode === 'bounding' || mode === 'advancing') && fireMarker(v) === 'prep') return 'Its vehicle or its PRC fired in the PFPh: no fire from it in this MPh or AFPh (ASLRB D.3)';
  const bff = vehicleBffAfphBar(env, v.id, mode);
  if (bff) return bff;
  if (swId) {
    const d = defOf(env, pieceOf(env, swId)) as SwDef;
    if (isRider(p)) return 'Riders may not use SW (ASLRB D6.22)';
    if (!PASSENGER_SW.has(d.type)) return 'LMG, PIAT and Thrown DC are the only SW Passengers may fire (ASLRB D6.1)';
  }
  return null;
}

/** Why a directing leader aboard may not direct this declaration (D6.65), or null. */
function directionIllegal(env: QueryEnv, decl: FireDeclaration, mode: FireMode): string | null {
  for (const id of directorsOf(decl)) {
    const l = env.state.pieces[id];
    const v = prcVehicleOf(env, l);
    if (!l || !v) continue;
    const why = prcFireRefusal(env, id, mode);
    if (why) return `${id} may not direct: ${why}`;
    const others = [...decl.units, ...decl.sw].map((x) => holderOf(env, x)).filter((h) => h && prcVehicleOf(env, h)?.id !== v.id);
    if (others.length && movedThisPhase(env, v)) return 'A Passenger leader directs only his vehicle\'s Passengers once it has entered a new hex/hexside or been in Motion this phase (ASLRB D6.65)';
  }
  return null;
}

/** The PRC of `side` that may fire in `mode` (`fire.extraFirers`). */
function prcFirers(env: QueryEnv, side: string, mode: FireMode): PieceId[] {
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'aboard' && (isGoodOrder(env, p) || p.tags['berserk'] === true))
    .filter((p) => {
      const v = prcVehicleOf(env, p);
      return !!v && v.loc.kind === 'hex' && !prcFireRefusal(env, p.id, mode, undefined, { anyTarget: true });
    })
    .map((p) => p.id)
    .sort();
}

/** The Bounding First Fire declarations open to the moving vehicle's PRC now (D3.3). */
export function prcBffDeclarations(env: QueryEnv): FireDeclaration[] {
  const ms = moveState(env);
  const vId = ms?.vehicle ? ms.units[0] : undefined;
  const v = vId ? env.state.pieces[vId] : undefined;
  if (!ms?.vehicle || !v || v.loc.kind !== 'hex' || ms.hex === undefined || ms.hex === null) return [];
  const firers = prcFirers(env, v.side, 'bounding').filter((id) => prcVehicleOf(env, env.state.pieces[id])?.id === v.id);
  if (!firers.length) return [];
  const targets = [...new Set(Object.values(env.state.pieces).filter((p) => p.side !== v.side && p.loc.kind === 'hex' && isFireTargetFor(env, p, v.side)).map((p) => locOf(env.state, p)!))].sort();
  const mine = new Set([...firers, ...firers.flatMap((id) => swHeldBy(env.state, id).map((w) => w.id))]);
  return simpleDeclarations(env, v.side, targets, 'bounding').filter((d) => d.units.length + d.sw.length > 0 && [...d.units, ...d.sw, ...directorsOf(d)].every((id) => mine.has(id)));
}

export const aslPrcFireModule: RuleModule = {
  id: 'asl.prcFire',
  ref: 'ASLRB D6.1, D6.22, D6.63-D6.65, D6.72, D.3, D2.4, D2.42, D3.3',
  summary: 'Passengers and Riders as firers: Mounted Fire, the SW they may fire, Bounding First Fire, their Fire Groups and leadership.',
  requires: ['asl.passengers', 'sk1.fire', 'sk1.movement'],
  install(r) {
    r.contribute({ id: 'asl.prcFire.base', query: 'prc.fireRefusal', layer: 0, apply: (v, { unit, mode, sw }, env) => v ?? baseRefusal(env, unit, mode, sw) });
    r.contribute({ id: 'asl.prcFire.firers', query: 'fire.extraFirers', ref: 'ASLRB D6.1, D6.22', apply: (v, { side, mode }, env) => [...v, ...prcFirers(env, side, mode)] });
    // A7.55 binds only the units that may form one Fire Group: PRC other than CE halftrack Passengers are a group apart (D6.64).
    r.contribute({
      id: 'asl.prcFire.fgLoc',
      query: 'fire.fgLoc',
      ref: 'ASLRB D6.64, A7.55',
      apply: (loc, { piece }, env) => {
        const h = holderOf(env, piece);
        const v = prcVehicleOf(env, h);
        if (!h || !v) return loc;
        if (!isRider(h) && armoredTransport(vehicle(env, v)) && !prcFireRefusal(env, h.id, 'first')) return loc;
        return `${loc}@${v.id}${isRider(h) ? ':rider' : ''}`;
      },
    });
    r.contribute({
      id: 'asl.prcFire.illegal',
      query: 'fire.illegal',
      ref: 'ASLRB D6.1, D6.22, D6.64, D6.65',
      apply: (v, { decl, mode }, env) => {
        if (v) return v;
        for (const id of decl.units) {
          if (env.state.pieces[id]?.loc.kind !== 'aboard') continue;
          const why = prcFireRefusal(env, id, mode, undefined, { target: decl.target });
          if (why) return why;
        }
        for (const id of decl.sw) {
          const h = holderOf(env, id);
          if (!h || h.id === id || h.loc.kind !== 'aboard') continue;
          const why = prcFireRefusal(env, h.id, mode, id, { target: decl.target });
          if (why) return why;
        }
        return fireGroupIllegal(env, decl) ?? directionIllegal(env, decl, mode) ?? ownWeaponsBffBar(env, [...decl.units, ...decl.sw], mode);
      },
    });
    // D3.3: the vehicle's own weapons are barred in the AFPh once its PRC fired Bounding First Fire (the vehicle's own
    // Bounding First Fire bars them through `sk3/vehicleFire.ts`).
    r.contribute({
      id: 'asl.prcFire.vehicleAfph',
      query: 'ordnance.illegal',
      ref: 'ASLRB D3.3',
      apply: (v, { shot, mode }, env) => v ?? ownWeaponsBffBar(env, [shot.weapon], mode),
    });
    // D3.3: Bounding First Fire "at the outset of its MPh prior to movement" is part of the vehicle's move: once its PRC
    // fired it, the vehicle may not be put back to act later this phase.
    r.contribute({
      id: 'asl.prcFire.noCancel',
      query: 'move.cancelIllegal',
      ref: 'ASLRB D3.3',
      apply: (v, { ms }, env) => v ?? (ms.vehicle && ms.units[0] && prcBoundingFired(env, ms.units[0]) ? PRC_BFF_NO_CANCEL : null),
    });
    // Mounted Fire (D6.1, D6.72, D6.22), Motion Fire (D2.42) and Bounding First Fire (D6.63, D3.3) of PRC.
    const prcOfPart = (env: QueryEnv, firer: PieceId) => {
      const h = env.state.pieces[firer];
      const v = prcVehicleOf(env, h);
      return h && v ? { h, v, d: vehicle(env, v) } : null;
    };
    r.contribute({
      id: 'asl.prcFire.mounted',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB D6.1, D6.22, D6.72',
      label: ({ part }, env) => (isRider(pieceOf(env, part.firer)) ? '½ Mounted Fire (Rider, ASLRB D6.22)' : '½ Mounted Fire (ASLRB D6.1, D6.72)'),
      when: ({ part }, env) => {
        const x = prcOfPart(env, part.firer);
        return !!x && (isRider(x.h) || !armoredTransport(x.d));
      },
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.prcFire.riderMoved',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB D6.22, D2.42',
      label: '½ Rider on a vehicle that moved or is in Motion (ASLRB D6.22)',
      // The AFPh halving is already the other half of the quarter (D6.22: a quarter in all).
      when: ({ part, attack }, env) => {
        const x = prcOfPart(env, part.firer);
        return !!x && isRider(x.h) && attack.mode !== 'advancing' && (inMotion(x.v) || vehicleMoved(env, x.v));
      },
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.prcFire.motion',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB D2.42',
      label: '½ Motion Fire (ASLRB D2.42)',
      when: ({ part, attack }, env) => {
        const x = prcOfPart(env, part.firer);
        return !!x && !isRider(x.h) && attack.mode !== 'bounding' && inMotion(x.v);
      },
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.prcFire.bff',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB D3.3, D6.1, D6.63',
      label: '½ Bounding First Fire (ASLRB D6.63)',
      when: ({ part, attack }, env) => {
        const x = prcOfPart(env, part.firer);
        return !!x && !isRider(x.h) && attack.mode === 'bounding' && (inMotion(x.v) || vehicleMoved(env, x.v));
      },
      apply: (v) => v / 2,
    });

    // D.3: the vehicle of a PRC that Prep Fired is itself under the Prep Fire counter once the PFPh ends.
    r.on<{ phase: string }>({
      id: 'asl.prcFire.prepFreezes',
      event: 'turn.phaseEnded',
      handler(ctx: Ctx, ev) {
        if (ev.payload.phase !== 'PFPh') return;
        const frozen = new Set<PieceId>();
        for (const p of Object.values(ctx.state.pieces)) {
          const v = prcVehicleOf(ctx, p);
          if (!v || fireMarker(v)) continue;
          if (fireMarker(p) === 'prep' || swHeldBy(ctx.state, p.id).some((w) => fireMarker(w) === 'prep') || p.tags[T.firedSwAs] === 'prep') frozen.add(v.id);
        }
        for (const id of [...frozen].sort()) ctx.emit('piece.tagged', { id, tags: { [T.fire]: 'prep' } });
      },
    });

    // D3.3: the moving vehicle's PRC fire Bounding First Fire.
    r.action<PrcFireAction>({
      type: 'prc.bff',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => prcBffDeclarations(env).map((decl) => ({ type: 'prc.bff' as const, decl })),
      validate(env, a) {
        const ms = moveState(env);
        const vId = ms?.vehicle ? ms.units[0] : undefined;
        if (!vId) return 'No vehicle is moving';
        // A vehicle MG fired by a Passenger (a secondary AAMG, U.S. Vehicle Note E) is that Passenger's fire.
        const firing = [...a.decl.units, ...a.decl.sw].map((id) => env.state.pieces[a.decl.vehicleMgBy?.[id] ?? ''] ?? holderOf(env, id));
        if (!firing.length || firing.some((h) => prcVehicleOf(env, h)?.id !== vId)) return 'Only the moving vehicle\'s Passengers/Riders fire Bounding First Fire (ASLRB D3.3)';
        if (directorsOf(a.decl).some((id) => prcVehicleOf(env, env.state.pieces[id])?.id !== vId)) return 'Only a leader aboard the moving vehicle directs its Passengers\' fire (ASLRB D6.65)';
        if (!smcOk(env, a.decl)) return 'Not your unit';
        return env.query('fire.illegal', { decl: a.decl, mode: 'bounding', side: pieceOf(env, vId).side }, null);
      },
      resolve(ctx, a, d) {
        // The DEFENDER may answer a shot declared before any MP with a Gun Duel (C5.33, `asl/gunDuel.ts`).
        if (ctx.proc<OrdnancePauseFn>(OP.pause)(ctx, a, d)) return;
        resolvePrcBff(ctx, a);
      },
    });
    const resolvePrcBff = (ctx: Ctx, a: { decl: FireDeclaration }) => {
      ctx.proc<ResolveFireFn>(FP.resolve)(ctx, a.decl, 'bounding');
      if (!ctx.state.result) moveInternals.reAskMover(ctx);
    };
    r.procedure<OrdnanceResumeFn>(OP.resume, (next) => (ctx, a, d) => (a.type === 'prc.bff' ? resolvePrcBff(ctx, a as PrcFireAction) : next?.(ctx, a, d)));
  },
};

/** D3.3: why a vehicle's own weapons among `ids` may not fire in the AFPh after its PRC's Bounding First Fire, or null. */
function ownWeaponsBffBar(env: QueryEnv, ids: PieceId[], mode: FireMode): string | null {
  if (mode !== 'advancing') return null;
  for (const id of ids) {
    const v = vehicleOfWeapon(env, id);
    if (v && prcBoundingFired(env, v)) return VEHICLE_BFF_NO_AFPH;
  }
  return null;
}

/**
 * D3.3: why the vehicle `id` (its MA, IFE and MGs), or the vehicle weapon `id`, may not fire in `mode` because its PRC
 * fired Bounding First Fire, whatever the target, or null: the refusal `fire.illegal` and `ordnance.illegal` give, for
 * the wheel to grey the vehicle's own entries with.
 */
export const vehicleWeaponAfphBar = (env: QueryEnv, id: PieceId, mode: FireMode): string | null => ownWeaponsBffBar(env, [id], mode);

/** D3.3: the vehicle taken up without starting may not be put back once its PRC fired Bounding First Fire, part of its move. */
export const PRC_BFF_NO_CANCEL = 'Its Passengers/Riders fired Bounding First Fire, which is part of its move: the move can only be ended (ASLRB D3.3)';

/** Every directing leader is a SMC. */
const smcOk = (env: QueryEnv, decl: FireDeclaration) => directorsOf(decl).every((id) => !!env.state.pieces[id] && !!smc(env, pieceOf(env, id)));
