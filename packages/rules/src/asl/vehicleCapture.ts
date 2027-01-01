import type { Action, Ctx, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { byId, defOf, otherSide, statics, swHeldBy } from '../common/pieces';
import { locOf } from '../common/location';
import { isCaptured, isGoodOrder, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { moveState } from '../sk1/moveState';
import { T3, inMotion, isAbandoned, isWreck, vehicle } from '../sk3/status';
import type { ShotCtx } from '../sk2/ordnance';
import { isUnarmedPiece } from './inherentDriver';
import { PRISONER_INTERRUPTS, isArmedPersonnel, isPrisoner } from './prisoners';
import { ABANDON_EVENT, crewEnters, smcEnters } from './towing';
import { crewNationality, phaseKey } from './vehicleKills';

/*
 * Vehicle capture and Temporary crews (ASLRB A21.2-A21.22, A11.52, D5.42, A26.222).
 *
 * - A21.2: "A vehicle can be captured only in the CCPh (11.52). An AFV can be captured only if Abandoned (D5.42). If there
 *   are no enemy Personnel in the Location with an Abandoned enemy AFV, it may be captured automatically by any Infantry
 *   unit in the same location at the end of a CCPh". At the end of every CCPh, each Abandoned vehicle with opposing Infantry
 *   and none of its own side's Personnel in its Location changes side (`asl.vehicle.captured`). A hidden unit of its side
 *   there is Personnel too: the capture does not happen and nothing is said (no reveal).
 * - A11.52: "An unarmed, stopped/non-Motion vehicle without Personnel Escort is captured instantly in any CCPh in which it is
 *   alone with opposing Infantry": it changes side at that CCPh's end and takes on a Temporary Driver (A21.21), the lasting
 *   tag `tempCrew` 'driver'.
 * - A26.222: captured "even if ... not manned": `capturedFrom` and its CVP (`asl/victory.ts`); its owner's recapture takes
 *   them back; still captured at the end, double; eliminated or wrecked, the captor has its normal CVP instead.
 * - D5.42: "An Infantry unit may enter an Abandoned vehicle to become its Inherent crew"; a unit other than a vehicular crew
 *   of the vehicle's nationality becomes a Temporary crew (A21.22; Q&A A21: "The 'captured' penalties of A21.2 apply to
 *   vehicles crewed by friendly non-vehicle crew units"): a squad is exchanged for a HS that enters, its other HS stays
 *   outside. The lasting vehicle tag `tempCrew` is "<kind>:<counter>": 'hs', 'crew' (an Infantry crew) or 'vcrew' (another
 *   nationality's vehicular crew), and the crew leaves as it entered (`vehicleCrewDef` reads it; Q&A A21.22, D5.4 & D5.6).
 * - A21.22: "Should it be manned by a now-removed HS or Infantry crew counter, its MP allotment is halved, and each attempt
 *   to start the vehicle must be preceded by a dr ≤ 4. A dr of 5 results in no movement allowed during this phase ...; a dr ≥
 *   6 results in Bog in that hex. A Russian/Japanese captor receives a +1 drm to this dr. Should it be manned by a HS rather
 *   than a vehicle crew, both the above movement and doubled captured weapon penalties (21.13) apply. Should it be manned by
 *   an Infantry crew counter, only the above movement and normal captured weapon penalties (21.12) apply."
 */

export const TEMP_CREW = 'tempCrew';
export const VEHICLE_CAPTURED_EVENT = 'asl.vehicle.captured';
export const TEMP_START_EVENT = 'asl.vehicle.tempStart';
export type TempCrewKind = 'driver' | 'hs' | 'crew' | 'vcrew' | 'smc';
export interface VehicleCapturedEvent {
  vehicle: PieceId;
  by: SideId;
  from: SideId;
  /** A11.52/A21.21: an unarmed vehicle taken with a Temporary Driver. */
  driver?: true;
}

/** The Temporary crew of vehicle `p` (A21.21, A21.22), if any. */
export function tempCrewOf(p: Piece): { kind: TempCrewKind; def?: string } | null {
  const v = p.tags[TEMP_CREW];
  if (typeof v !== 'string' || !v) return null;
  const [kind, def] = v.split(':') as [TempCrewKind, string | undefined];
  return def ? { kind, def } : { kind };
}
/** Whether a Temporary HS or Infantry crew mans `p`, with A21.22's movement penalties. */
const movePenalty = (p: Piece | undefined) => {
  const k = p && tempCrewOf(p)?.kind;
  return k === 'hs' || k === 'crew';
};

/** The Temporary crew a unit entering vehicle `v` becomes (D5.42, A21.22), or null for a vehicular crew of its crew's nationality (`crewNationality`). */
export function tempCrewKindFor(env: QueryEnv, unit: Piece, v: Piece): Exclude<TempCrewKind, 'driver'> | null {
  const m = mmc(env, unit);
  if (m?.kind === 'crew' && m.fp === 1) return defOf(env, unit).nationality === crewNationality(env, v) ? null : 'vcrew';
  return m?.kind === 'crew' ? 'crew' : 'hs';
}

/** Whether `unit` is Infantry that may capture a vehicle (A21.2): on the map, not a prisoner, not a vehicle. */
const infantry = (env: QueryEnv, p: Piece) => p.loc.kind === 'hex' && (!!mmc(env, p) || !!smc(env, p)) && !isPrisoner(p);

/** The side that captures vehicle `v` at the end of this CCPh (A21.2, A11.52), or null. Reads hidden units too. */
export function capturingSide(env: QueryEnv, v: Piece): SideId | null {
  if (v.loc.kind !== 'hex' || isWreck(v) || !vehicle(env, v)) return null;
  const unarmed = isUnarmedPiece(env, v);
  if (!isAbandoned(v) && !(unarmed && !inMotion(v))) return null;
  const loc = locOf(env.state, v);
  const enemy = otherSide(env.state, v.side);
  const here = Object.values(env.state.pieces).filter((p) => p.id !== v.id && (p.loc.kind === 'hex' ? locOf(env.state, p) === loc : p.loc.kind === 'aboard' && p.loc.by === v.id));
  // Its own side's Personnel there (hidden too, and Passengers: a Personnel Escort, A11.52) prevent it.
  if (here.some((p) => p.side === v.side && (!!mmc(env, p) || !!smc(env, p)) && !isPrisoner(p))) return null;
  return here.some((p) => p.side === enemy && infantry(env, p)) ? enemy : null;
}

/** Capture vehicle `vid` for `by` (A21.2, A11.52): its side changes, and its weapons with it. */
export function captureVehicle(ctx: Ctx, vid: PieceId, by: SideId) {
  const v = pieceOf(ctx, vid);
  const driver = !isAbandoned(v);
  ctx.emit(VEHICLE_CAPTURED_EVENT, { vehicle: vid, by, from: v.side, ...(driver ? { driver: true as const } : {}) } satisfies VehicleCapturedEvent);
  // A Melee held only by the vehicle ends with its capture (A11.7: a Melee needs units of both sides).
  const loc = locOf(ctx.state, v);
  if (loc && ctx.state.hexMarkers[loc]?.['melee'] && !ctx.query('cc.meleeHolds', { hex: loc as HexId }, false)) ctx.emit('hex.marker', { hex: loc, key: 'melee', value: null });
  if (driver) {
    setTags(ctx, vid, { [TEMP_CREW]: 'driver' });
    // A21.21: "at no cost to a MMC captor ... If the vehicle was captured by a SMC, that SMC is removed".
    const captors = captorsAt(ctx, pieceOf(ctx, vid), by);
    if (captors.length && !captors.some((p) => mmc(ctx, p))) offerManning(ctx, vid, by, true);
    return;
  }
  // D5.42 "[EXC: CCPh; A21.2]": a captor may enter it at once.
  // Captors still in CC with the escort get the offer too: it is asked once the Location is theirs (`waiting` below).
  const cv = pieceOf(ctx, vid);
  if (manCandidates(ctx, cv, by).length || (contested(ctx, cv, by) && captorsAt(ctx, cv, by).length)) offerManning(ctx, vid, by, false);
}

// ---------------------------------------------------------------- manning at the moment of capture (D5.42, A21.2, A21.21)

export const MAN_AT_CAPTURE_DECISION = 'asl.vehicle.manAtCapture';
export const MAN_AT_CAPTURE_EVENT = 'asl.vehicle.manAtCapture';
const MAN_EXT = 'asl.vehicleCapture.man';
/** A vehicle just captured whose captor may man it now; `must`: an unarmed vehicle taken by SMC alone, one of whom drives it (A21.21). */
export interface ManOffer {
  vehicle: PieceId;
  side: SideId;
  must?: true;
  /** The phase it was made in: it lapses as the next phase ends. */
  at: string;
}
export type ManAtCaptureAction = Action & { type: 'vehicle.manAtCapture'; vehicle: PieceId; unit?: PieceId; smc?: PieceId[] };
const offersOf = (env: QueryEnv): ManOffer[] => (env.state.ext[MAN_EXT] as ManOffer[] | undefined) ?? [];
function offerManning(ctx: Ctx, vehicle: PieceId, side: SideId, must: boolean) {
  ctx.emit(MAN_EXT, { offers: [...offersOf(ctx).filter((o) => o.vehicle !== vehicle), { vehicle, side, ...(must ? { must: true as const } : {}), at: phaseKey(ctx) }] });
}
const dropOffer = (ctx: Ctx, vehicle: PieceId) => ctx.emit(MAN_EXT, { offers: offersOf(ctx).filter((o) => o.vehicle !== vehicle) });

/** The captor's Infantry on foot in the vehicle's Location (A21.2). */
const captorsAt = (env: QueryEnv, v: Piece, side: SideId): Piece[] => {
  const loc = locOf(env.state, v);
  return Object.values(env.state.pieces)
    .filter((p) => p.side === side && p.loc.kind === 'hex' && locOf(env.state, p) === loc && (!!mmc(env, p) || !!smc(env, p)) && !isPrisoner(p))
    .sort(byId);
};
/**
 * Whether armed enemy Infantry still stand in captured vehicle `v`'s Location: its captors are still locked in CC with
 * them (or held in Melee, A11.15), and none of them may enter it until that is over (D5.42: entering is a move).
 */
function contested(env: QueryEnv, v: Piece, side: SideId): boolean {
  const loc = locOf(env.state, v);
  return Object.values(env.state.pieces).some(
    (p) => p.side !== side && p.loc.kind === 'hex' && locOf(env.state, p) === loc && (!!mmc(env, p) || !!smc(env, p)) && !isPrisoner(p) && isArmedPersonnel(env, p),
  );
}
/** The units of `side` that may man captured vehicle `v` now: armed Infantry in Good Order in its Location (D5.42), no armed enemy left in it. */
export function manCandidates(env: QueryEnv, v: Piece, side: SideId): Piece[] {
  if (v.loc.kind !== 'hex' || isWreck(v) || v.side !== side || contested(env, v, side)) return [];
  return captorsAt(env, v, side).filter((p) => isGoodOrder(env, p) && isArmedPersonnel(env, p));
}
/** Why `a` is not a way to man the captured vehicle of offer `o` (D5.42, A21.21, A21.22), or null. */
export function manAtCaptureIllegal(env: QueryEnv, o: ManOffer, a: { unit?: PieceId; smc?: PieceId[] }): string | null {
  const v = env.state.pieces[o.vehicle];
  if (!v) return 'No such vehicle';
  if (a.unit === undefined) return o.must ? 'Captured by SMC alone, one of them drives it (ASLRB A21.21)' : a.smc?.length ? 'Name the unit that mans it' : null;
  const able = manCandidates(env, v, o.side);
  const ids = [a.unit, ...(a.smc ?? [])];
  if (new Set(ids).size !== ids.length) return 'Each unit once';
  for (const id of ids) if (!able.some((p) => p.id === id)) return `${id} may not man it: not your armed Infantry in Good Order in its Location (ASLRB D5.42)`;
  const u = pieceOf(env, a.unit);
  if (mmc(env, u) && a.smc?.length) return 'Only SMC man a vehicle together (ASLRB A21.22)';
  if (o.must && !smc(env, u)) return 'Captured by SMC alone, one of them drives it (ASLRB A21.21)';
  if (o.must && a.smc?.length) return 'One SMC drives it (ASLRB A21.21)';
  if (mmc(env, u) && !isAbandoned(v)) return 'The vehicle is manned already';
  return null;
}


/** A start attempt by a vehicle with a Temporary HS or Infantry crew (A21.22): the dr, then no move or Bog. */
function tempStart(ctx: Ctx, vid: PieceId) {
  const v = pieceOf(ctx, vid);
  const t = tempCrewOf(v);
  const nat = t?.def ? statics(ctx).counters[t.def]?.nationality : undefined;
  const drm = nat === 'ru' || nat === 'ja' ? 1 : 0;
  const dr = ctx.roll(`Temporary crew start dr for ${vid} (A21.22)`, 1).total;
  const total = dr + drm;
  const result = total <= 4 ? 'ok' : total === 5 ? 'noMove' : 'bog';
  ctx.emit(TEMP_START_EVENT, { vehicle: vid, dr, drm, result });
  if (result === 'ok') return;
  if (result === 'bog') setTags(ctx, vid, { [T3.bog]: true, [T3.motion]: null });
  const ms = moveState(ctx);
  if (ms) ctx.emit('sk1.move.state', { state: { ...ms, halted: true } });
}

export const aslVehicleCaptureModule: RuleModule = {
  id: 'asl.vehicleCapture',
  ref: 'ASLRB A21.2-A21.22, A11.52, D5.42, A26.222',
  summary: 'At the end of a CCPh an Abandoned vehicle, or an unarmed stopped one, alone with opposing Infantry is captured; a Temporary crew halves its MP, rolls to start, and uses its weapons as captured.',
  requires: ['asl.towing'],
  install(r) {
    r.event<VehicleCapturedEvent>({
      type: VEHICLE_CAPTURED_EVENT,
      apply(d, p) {
        const v = d.pieces[p.vehicle];
        if (!v) return;
        v.side = p.by;
        for (const w of Object.values(d.pieces)) if (w.loc.kind === 'held' && w.loc.by === p.vehicle) w.side = p.by;
      },
    });
    r.event<{ vehicle: PieceId; dr: number; drm: number; result: 'ok' | 'noMove' | 'bog' }>({ type: TEMP_START_EVENT, apply() {} });
    r.on<{ phase: string }>({
      id: 'asl.vehicleCapture.ccph',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        for (const v of Object.values(ctx.state.pieces).filter((p) => !!vehicle(ctx, p)).sort(byId)) {
          const by = capturingSide(ctx, v);
          if (by) captureVehicle(ctx, v.id, by);
        }
      },
    });
    // The crew leaves as it entered (Q&A A21.22, D5.4 & D5.6): `vehicleCrewDef` has read it; now the vehicle has none.
    r.on<{ vehicle: PieceId }>({
      id: 'asl.vehicleCapture.crewLeaves',
      event: ABANDON_EVENT,
      handler(ctx, ev) {
        const v = ctx.state.pieces[ev.payload.vehicle];
        if (v && tempCrewOf(v)) setTags(ctx, v.id, { [TEMP_CREW]: null });
      },
    });
    // A21.22: the MP allotment halved (FRD).
    r.contribute({
      id: 'asl.vehicleCapture.halfMp',
      query: 'unit.mf',
      layer: 6,
      ref: 'ASLRB A21.22',
      label: 'MP halved: a Temporary crew (A21.22)',
      when: ({ unit }, env) => movePenalty(env.state.pieces[unit]),
      apply: (v) => Math.floor(v / 2),
    });
    // A21.22: each start attempt (and a restart) is preceded by the dr.
    r.on<{ vehicle: PieceId; kind: string }>({
      id: 'asl.vehicleCapture.startDr',
      event: 'sk3.vehicle.move',
      handler(ctx, ev) {
        if ((ev.payload.kind === 'start' || ev.payload.kind === 'restart') && movePenalty(ctx.state.pieces[ev.payload.vehicle])) tempStart(ctx, ev.payload.vehicle);
      },
    });
    // A21.13 (A21.22): captured weapon penalties for a Temporary crew's MGs, doubled for a HS; one other than a vehicular
    // crew uses even a friendly vehicle's weapons as captured (Q&A A21).
    const extra = (env: QueryEnv, sw: PieceId): number => {
      const w = env.state.pieces[sw];
      // A vehicle's MA is the vehicle itself (A21.11: "A captured Gun/SW (or vehicle) has its B#/X# decreased by two").
      const v = w && vehicle(env, w) ? w : w?.loc.kind === 'held' ? env.state.pieces[w.loc.by] : undefined;
      const t = v && vehicle(env, v) ? tempCrewOf(v) : null;
      if (!t || t.kind === 'driver') return 0;
      return (t.kind === 'hs' ? 2 : 1) - (isCaptured(env, w!) ? 1 : 0);
    };
    r.contribute({
      id: 'asl.vehicleCapture.breakdown',
      query: 'sw.breakdown',
      ref: 'ASLRB A21.13, A21.22',
      label: 'captured use by a Temporary crew (A21.22)',
      when: ({ sw }, env) => extra(env, sw) > 0,
      apply: (v, { sw }, env) => (v === null ? v : v - 2 * extra(env, sw)),
    });
    r.contribute({
      id: 'asl.vehicleCapture.rof',
      query: 'sw.rof',
      ref: 'ASLRB A21.13, A21.22',
      when: ({ sw }, env) => extra(env, sw) > 0,
      apply: (v, { sw }, env) => Math.max(0, v - extra(env, sw)),
    });
    // A21.12, A21.13 (A21.22): the MA used as captured by a Temporary crew: the red To Hit numbers, +2 To Hit (Case H) and its
    // Multiple ROF less one, doubled for a HS (+4, less two). A captured vehicle has the first set from `isCaptured`.
    const maTemp = (env: QueryEnv, sc: ShotCtx): TempCrewKind | null => {
      const v = sc.firerVehicle !== undefined && sc.weapon === sc.firerVehicle ? env.state.pieces[sc.firerVehicle] : undefined;
      const t = v ? tempCrewOf(v) : null;
      return t && t.kind !== 'driver' ? t.kind : null;
    };
    const thExtra = (env: QueryEnv, sc: ShotCtx): number => {
      const k = maTemp(env, sc);
      return k ? (k === 'hs' ? 2 : 1) - (sc.captured ? 1 : 0) : 0;
    };
    r.contribute({ id: 'asl.vehicleCapture.redTh', query: 'ordnance.redTh', ref: 'ASLRB A21.12, A21.22', layer: 50, apply: (v, sc, env) => v || !!maTemp(env, sc) });
    r.contribute({
      id: 'asl.vehicleCapture.th',
      query: 'ordnance.thDrm',
      ref: 'ASLRB A21.12, A21.13, A21.22',
      label: (sc, env) => (maTemp(env, sc) === 'hs' ? `+${2 * thExtra(env, sc)} captured use doubled: a HS crew (A21.13, A21.22)` : '+2 captured use: a Temporary crew (A21.22)'),
      when: (sc, env) => thExtra(env, sc) > 0,
      apply: (v, sc, env) => v + 2 * thExtra(env, sc),
    });
    r.contribute({
      id: 'asl.vehicleCapture.maRof',
      query: 'ordnance.rof',
      ref: 'ASLRB A21.12, A21.13, A21.22',
      layer: 50,
      when: (sc, env) => thExtra(env, sc) > 0,
      apply: (v, sc, env) => Math.max(0, v - thExtra(env, sc)),
    });
    // Q&A to A21.22 & D6.5: "Can a temporary crew repair the armaments (both MA and MGs) of a captured vehicle? No."
    r.contribute({
      id: 'asl.vehicleCapture.noRepair',
      query: 'vehicle.repairIllegal',
      ref: 'ASLRB A21.22',
      apply: (v, { vehicle: id }, env) => {
        const p = env.state.pieces[id];
        const t = p ? tempCrewOf(p) : null;
        return v ?? (t && t.kind !== 'driver' ? 'A Temporary crew repairs nothing (ASLRB A21.22; Q&A to A21.22 & D6.5)' : null);
      },
    });
    // Q&A to A21.22 & D6.5: "If a temporary crew finds itself in a captured vehicle with a disabled MA, is it immediately under
    // recall? Yes." Whenever the MA is disabled, or the crew comes in to a vehicle whose MA already is (D3.7, D5.341).
    r.contribute({
      id: 'asl.vehicleCapture.recall',
      query: 'vehicle.recallOnDisabled',
      ref: 'ASLRB A21.22, D3.7',
      layer: 100,
      apply: (v, { vehicle: id }, env) => {
        const p = env.state.pieces[id];
        const t = p ? tempCrewOf(p) : null;
        return v || (!!t && t.kind !== 'driver');
      },
    });
    r.afterAction({
      id: 'asl.vehicleCapture.recallAtEntry',
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[T3.maDisabled] === true && x.tags[T3.recall] !== true && !isWreck(x) && !isAbandoned(x)).sort(byId)) {
          const t = tempCrewOf(p);
          if (t && t.kind !== 'driver') setTags(ctx, p.id, { [T3.recall]: true });
        }
      },
    });
    // A21.22: "Should the vehicle be manned by a now-removed vehicular crew counter, normal captured weapon (21.11-.12) and red
    // MP (D2.51) penalties apply": another nationality's vehicular crew makes the Mechanical Reliability DR as it starts.
    r.contribute({ id: 'asl.vehicleCapture.redMp', query: 'vehicle.redMp', ref: 'ASLRB A21.22, D2.51', apply: (v, { vehicle: id }, env) => v || tempCrewOf(pieceOf(env, id))?.kind === 'vcrew' });

    // ---------------------------------------------------------------- manning at the moment of capture
    r.event<{ offers: ManOffer[] }>({
      type: MAN_EXT,
      apply(d, p) {
        if (p.offers.length) d.ext[MAN_EXT] = p.offers;
        else delete d.ext[MAN_EXT];
      },
    });
    r.event<{ vehicle: PieceId; side: SideId; units: PieceId[] }>({ type: MAN_AT_CAPTURE_EVENT, apply() {} });
    // An offer not taken up lapses: one made as a CCPh ends stands through the next phase's start, no longer.
    r.on<{ phase: string }>({
      id: 'asl.vehicleCapture.man.lapse',
      event: 'turn.phaseEnded',
      handler(ctx) {
        const offers = offersOf(ctx);
        const keep = offers.filter((o) => o.at === phaseKey(ctx));
        if (keep.length !== offers.length) ctx.emit(MAN_EXT, { offers: keep });
      },
    });
    const open = (env: QueryEnv, o: ManOffer) => {
      const v = env.state.pieces[o.vehicle];
      return !!v && v.side === o.side && !isWreck(v) && v.loc.kind === 'hex' && (isAbandoned(v) || (!!o.must && tempCrewOf(v)?.kind === 'driver'));
    };
    const live = (env: QueryEnv, o: ManOffer) => open(env, o) && manCandidates(env, pieceOf(env, o.vehicle), o.side).some((p) => !o.must || !!smc(env, p));
    // An offer whose captors are still in CC with the vehicle's escort waits for the CC to end (it lapses as above).
    const waiting = (env: QueryEnv, o: ManOffer) => open(env, o) && contested(env, pieceOf(env, o.vehicle), o.side);
    // Asked once the action has resolved, on top of whatever it left to decide (not under decisions it pushed later).
    r.afterAction({
      id: 'asl.vehicleCapture.man.ask',
      priority: 4,
      run(ctx) {
        if (ctx.state.result || ctx.state.phase === 'setup' || !ctx.state.decisions.length) return;
        if (ctx.state.decisions.some((x) => x.kind === MAN_AT_CAPTURE_DECISION || PRISONER_INTERRUPTS.includes(x.kind))) return;
        const offers = offersOf(ctx);
        if (!offers.length) return;
        const o = offers.find((x) => live(ctx, x));
        if (!o) {
          const keep = offers.filter((x) => waiting(ctx, x));
          if (keep.length !== offers.length) ctx.emit(MAN_EXT, { offers: keep });
          return;
        }
        const v = pieceOf(ctx, o.vehicle);
        const units = manCandidates(ctx, v, o.side).filter((p) => !o.must || !!smc(ctx, p)).map((p) => p.id);
        ctx.pushDecision({ kind: MAN_AT_CAPTURE_DECISION, owner: o.side, deadlineClass: 'interrupt', data: { ...o, units } as unknown as Record<string, unknown> });
      },
    });
    r.action<ManAtCaptureAction>({
      type: 'vehicle.manAtCapture',
      decisionKinds: [MAN_AT_CAPTURE_DECISION],
      legal(env, d) {
        const o = d.data as unknown as ManOffer;
        const v = env.state.pieces[o.vehicle];
        if (!v) return [];
        const able = manCandidates(env, v, o.side);
        const smcs = able.filter((p) => smc(env, p)).map((p) => p.id);
        const out: { type: 'vehicle.manAtCapture'; vehicle: PieceId; unit?: PieceId; smc?: PieceId[] }[] = [];
        if (!o.must) out.push({ type: 'vehicle.manAtCapture', vehicle: o.vehicle });
        for (const p of able) out.push({ type: 'vehicle.manAtCapture', vehicle: o.vehicle, unit: p.id });
        if (smcs.length > 1) out.push({ type: 'vehicle.manAtCapture', vehicle: o.vehicle, unit: smcs[0]!, smc: smcs.slice(1) });
        return out.filter((a) => !manAtCaptureIllegal(env, o, a));
      },
      validate(env, a, d) {
        const o = d.data as unknown as ManOffer;
        if (a.vehicle !== o.vehicle) return 'Not the vehicle just captured';
        return manAtCaptureIllegal(env, o, a);
      },
      resolve(ctx, a, d) {
        const o = d.data as unknown as ManOffer;
        dropOffer(ctx, o.vehicle);
        ctx.popDecision(d.id);
        if (a.unit === undefined) return;
        const v = pieceOf(ctx, o.vehicle);
        const units = [a.unit, ...(a.smc ?? [])].sort();
        // What they possess stays in the Location (D5.42: a crew enters with nothing but the armament Removed from it).
        const loc = { ...(v.loc as { kind: 'hex'; hex: string }) };
        for (const u of units) for (const w of swHeldBy(ctx.state, u).sort(byId)) ctx.emit('piece.moved', { id: w.id, loc });
        ctx.emit(MAN_AT_CAPTURE_EVENT, { vehicle: v.id, side: o.side, units });
        const u = pieceOf(ctx, a.unit);
        if (smc(ctx, u)) smcEnters(ctx, v, units);
        else crewEnters(ctx, u, v);
      },
    });
    r.autoResolver({
      id: 'asl.vehicleCapture.man.timeout',
      decisionKind: MAN_AT_CAPTURE_DECISION,
      resolve: (env, d, reason) => {
        if (reason !== 'timeout') return null;
        const o = d.data as unknown as ManOffer;
        const first = (d.data as { units?: PieceId[] }).units?.[0];
        return o.must && first ? { type: 'vehicle.manAtCapture', vehicle: o.vehicle, unit: first } : { type: 'vehicle.manAtCapture', vehicle: o.vehicle };
      },
    });
  },
};

