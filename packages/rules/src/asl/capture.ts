import type { Action, Ctx, Decision, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { freshId } from './freshId';
import { byId, defOf, isVehicleDef, personnelAt } from '../common/pieces';
import { locOf, locationAt, type LocId } from '../common/location';
import { CCP, ccStateOf, type CcApplyOutcomeFn, type CcFn, type CcOutcome } from '../sk1/closeCombat';
import { mmc, pieceOf } from '../sk1/status';
import { pieceLabel } from '../labels';
import { isPassenger } from './passengers';
import { passengerCaptureIllegal, vehicleCaptureIllegal } from './vehicleCaptureCc';
import { FREED_EVENT, WAS_DEF, queueGuardChoice, capture, guardRoom, heldCvp, isArmedPersonnel, isPrisoner, normalCvp, overCapacity, prisonersOf, prisonersState, putPrisoners, rearm, settlePrisoners, usNumber, type CcCapture } from './prisoners';

/**
 * Capture in Close Combat (ASLRB A20.22, A20.221, A19.35, A25.63, A20.52).
 *
 * - A20.22: "Any non-vehicular, non-berserk unit attacking anything but a manned AFV in CC may predesignate its CC attack as an
 *   attempt to take prisoners by adding a +1 DRM": `capture: true` on the declared attack. The +1 is "instead a -1 vs
 *   Inexperienced Personnel (19.35)" (A19.3: Conscripts and Unarmed always; Green unless stacked with an unbroken leader), and
 *   none "vs non-elite Italian defenders" (A25.63); it is per target (the EX: "The 4-4-7 squad is not completely captured
 *   because the +1 capture attempt DRM applies to it").
 * - Final DR below the Kill Number: every defending unit so placed is captured; equal: "one defending unit of the defender's
 *   choice is captured (one HS if the defending unit is a squad; the other HS remains uncaptured)". With two or more at it,
 *   the defender chooses as the CC Location ends (the attacks of a Location being simultaneous, before its Withdrawals).
 * - The Guard is one of the capturing units: the one with most room (A20.5 "captor's choice if more than one capturing unit";
 *   G3: a Reduced capturer's HS still guards).
 * - A20.221: a side completely eliminated or captured in the Location: every capture it made there this phase is "treated as
 *   ineffectual" (the unit restored as it was); both sides gone: the remaining prisoners are rearmed (A20.551).
 * - A20.52: a Guard's FP is halved attacking in CC; one over its capacity may attack nothing outside CC, nor use a SW.
 */

export const CAPTURE_CHOICE_DECISION = 'asl.captureChoice';
export const CAPTURE_VOID_EVENT = 'asl.capture.void';
export interface CaptureChoiceData {
  loc: LocId;
  /** The defending units at the Kill Number, one of which the defender gives up. */
  units: PieceId[];
  captor: SideId;
  attackers: PieceId[];
}
interface PendingChoice extends CaptureChoiceData {
  id: string;
  /** Asked as soon as the attack is resolved (a sequential CC), not at the end of the Location. */
  now?: true;
  /** Where the CC goes on after the answer. */
  resume?: 'run' | 'start';
}

/** Push the defender's choice due now for the Location under way, or none; true when one was pushed. */
export function askCaptureChoiceNow(ctx: Ctx, resume: 'run' | 'start'): boolean {
  const loc = ccStateOf(ctx)?.hex;
  const c = pendingChoices(ctx).find((x) => x.now && x.loc === loc && x.units.some((u) => inCcPlace(ctx.state.pieces[u])));
  if (!c) return false;
  const defender = pieceOf(ctx, c.units[0]!).side;
  ctx.pushDecision({ kind: CAPTURE_CHOICE_DECISION, owner: defender, deadlineClass: 'interrupt', data: { loc: c.loc, units: c.units.filter((u) => inCcPlace(ctx.state.pieces[u])), captor: c.captor, attackers: c.attackers, id: c.id, resume } });
  return true;
}


/** Why `attack` may not be a capture attempt, or null (A20.22). */
export function captureIllegal(env: QueryEnv, attackers: PieceId[], targets: PieceId[]): string | null {
  if (attackers.some((a) => isVehicleDef(defOf(env, pieceOf(env, a))))) return 'A vehicle attacks: no capture attempt (ASLRB A20.22)';
  // A11.52, A21.2: an Abandoned vehicle, or a Stopped manned unarmored one; the Passengers of an unarmored stationary one.
  const vt = targets.find((t) => isVehicleDef(defOf(env, pieceOf(env, t))));
  if (vt) {
    if (targets.length > 1) return 'A vehicle is attacked alone in CC (ASLRB A11.5)';
    const why = vehicleCaptureIllegal(env, vt);
    if (why) return why;
  }
  if (targets.some((t) => isPassenger(env, t))) {
    const why = passengerCaptureIllegal(env, targets);
    if (why) return why;
  }
  if (attackers.some((a) => isPrisoner(pieceOf(env, a)))) return 'Prisoners attack to escape, not to capture (ASLRB A20.55)';
  // A20.2: "Berserk units can neither take prisoners, nor be captured"; A20.22 "non-berserk"; A15.432.
  if (attackers.some((a) => pieceOf(env, a).tags['berserk'] === true)) return 'A berserk unit does not take prisoners (ASLRB A20.2, A15.432)';
  if (targets.some((t) => pieceOf(env, t).tags['berserk'] === true)) return 'A berserk unit cannot be captured (ASLRB A20.2)';
  return null;
}

/** Where a CC target stands: on the ground, or aboard a vehicle as a Rider or Passenger (A11.611, A11.52). */
const inCcPlace = (p: Piece | undefined): boolean => !!p && (p.loc.kind === 'hex' || (p.loc.kind === 'aboard' && p.loc.as !== 'crew'));

/** The capture attempt's DRM against one target: +1, -1 vs Inexperienced, 0 vs non-elite Italians (A20.22, A19.35, A25.63). */
export function captureDrm(env: QueryEnv, target: PieceId): number {
  const p = pieceOf(env, target);
  const m = mmc(env, p);
  if (defOf(env, p).nationality === 'it' && m?.quality !== 'E') return 0;
  if (m && env.query('unit.inexperienced', { unit: target }, false)) return -1;
  return 1;
}

/** The capturing unit that takes the prisoner (the one with most room; an MMC before a SMC). */
function guardFor(env: QueryEnv, attackers: PieceId[], unit: Piece): Piece | undefined {
  const able = attackers.map((a) => env.state.pieces[a]).filter((g): g is Piece => !!g && g.loc.kind === 'hex' && isArmedPersonnel(env, g));
  const n = usNumber(env, unit);
  return able.sort((a, b) => Number(guardRoom(env, b) >= n) - Number(guardRoom(env, a) >= n) || Number(!!mmc(env, b)) - Number(!!mmc(env, a)) || guardRoom(env, b) - guardRoom(env, a) || byId(a, b))[0];
}

/** Capture `unit` in the CC Location `loc` for `captor` (recorded for A20.221); a squad at the Kill Number gives up one HS only. */
function ccCapture(ctx: Ctx, loc: LocId, unit: PieceId, attackers: PieceId[], halfOnly: boolean): PieceId | null {
  let p = ctx.state.pieces[unit];
  if (!p || !inCcPlace(p)) return null;
  const m = mmc(ctx, p);
  let half: CcCapture['half'];
  if (halfOnly && m?.kind === 'squad' && m.reducesTo) {
    half = { of: unit, squad: p.defId };
    // "one HS if the defending unit is a squad; the other HS remains uncaptured": exchanged for two HS, one taken.
    const second = freshId(ctx, `${unit}.c`);
    ctx.emit('piece.replaced', { id: unit, defId: m.reducesTo, from: p.defId, reason: 'capture of one HS (ASLRB A20.22)' });
    ctx.emit('piece.created', { piece: { id: second, defId: m.reducesTo, side: p.side, loc: { ...p.loc }, tags: { ...pieceOf(ctx, unit).tags } } });
    p = pieceOf(ctx, second);
    unit = second;
  }
  const g = guardFor(ctx, attackers, p);
  if (!g) return null;
  // "captor's choice if more than one capturing unit" (A20.5): asked at the next decision; this one meanwhile.
  const able = attackers.map((a) => ctx.state.pieces[a]).filter((x): x is Piece => !!x && x.loc.kind === 'hex' && isArmedPersonnel(ctx, x) && guardRoom(ctx, x) >= usNumber(ctx, p)).map((x) => x.id);
  const was = { defId: p.defId, tags: { ...p.tags } };
  capture(ctx, unit, g.id, ctx.state.phase === 'MPh' ? 'mph' : 'cc');
  putPrisoners(ctx, (s) => ({ ...s, cc: [...(s.cc ?? []), { loc, prisoner: unit, captor: g.side, was, ...(half ? { half } : {}) } satisfies CcCapture] }));
  if (able.includes(g.id)) queueGuardChoice(ctx, g.side, [unit], able);
  return unit;
}

const pendingChoices = (env: QueryEnv): PendingChoice[] => (env.state.ext['asl.capture.choices'] as PendingChoice[] | undefined) ?? [];

/** The defender's pick on a Final DR equal to the Kill Number (A20.22), made: that unit captured (a squad: one HS). */
function choose(ctx: Ctx, c: CaptureChoiceData, unit: PieceId) {
  ccCapture(ctx, c.loc, unit, c.attackers, true);
}

/** The default pick: the unit worth the fewest CVP, the first by id among equals. */
export function defaultPick(env: QueryEnv, c: CaptureChoiceData): PieceId | null {
  const left = c.units.filter((u) => inCcPlace(env.state.pieces[u]));
  return left.sort((a, b) => normalCvp(env, pieceOf(env, a)) - normalCvp(env, pieceOf(env, b)) || (a < b ? -1 : 1))[0] ?? null;
}

/** A20.221 at the end of a CC Location: void the captures of a side left with nothing there; rearm when both sides are gone. */
function settleLocation(ctx: Ctx, loc: LocId) {
  const here = (prisonersState(ctx).cc ?? []).filter((c) => c.loc === loc);
  const standing = (side: SideId) => personnelAt(ctx, loc, side).filter((p) => !isPrisoner(p) && isArmedPersonnel(ctx, p)).length + Object.values(ctx.state.pieces).filter((v) => v.side === side && v.loc.kind === 'hex' && isVehicleDef(defOf(ctx, v)) && v.tags['wreck'] !== true && locOf(ctx.state, v) === loc).length;
  for (const c of here) {
    const p = ctx.state.pieces[c.prisoner];
    if (!p || p.loc.kind !== 'guarded' || standing(c.captor) > 0) continue;
    // Restored as the unit it was, where it was; its abandoned SW stay unpossessed.
    const held = heldCvp(ctx, p.id);
    const rejoin = c.half && ctx.state.pieces[c.half.of]?.loc.kind === 'hex' && locOf(ctx.state, ctx.state.pieces[c.half.of]!) === loc ? c.half : undefined;
    ctx.emit(CAPTURE_VOID_EVENT, { unit: p.id, loc, defId: c.was.defId, tags: c.was.tags, ...(rejoin ? { rejoin } : {}) });
    if (held) ctx.emit('sk1.casualty', { unit: p.id, side: p.side, kind: 'released', defId: c.was.defId, vp: -held, turn: ctx.state.turn, phase: ctx.state.phase, reason: 'capture void: the captor was eliminated in the same CC (ASLRB A20.221)' });
  }
  if (here.length) putPrisoners(ctx, (s) => ({ ...s, cc: (s.cc ?? []).filter((c) => c.loc !== loc) }));
  // Both sides' non-prisoner units gone: every prisoner left there is rearmed (A20.221, A20.551).
  const [a, b] = ctx.state.sides as [SideId, SideId];
  if (standing(a) === 0 && standing(b) === 0) {
    const orphans = Object.values(ctx.state.pieces).filter((p) => p.loc.kind === 'guarded' && ctx.state.pieces[p.loc.by]?.loc.kind !== 'hex' && ctx.state.pieces[p.loc.by]?.tags['lastHex'] === loc);
    for (const p of orphans.sort(byId)) {
      const held = heldCvp(ctx, p.id);
      ctx.emit(FREED_EVENT, { unit: p.id, at: loc, why: 'void' });
      if (held) ctx.emit('sk1.casualty', { unit: p.id, side: p.side, kind: 'released', defId: (p.tags[WAS_DEF] as string | undefined) ?? p.defId, vp: -held, turn: ctx.state.turn, phase: ctx.state.phase, reason: 'freed (ASLRB A20.221)' });
    }
    // Every Unarmed unit left there is rearmed as Green/Conscript (A20.221, A20.551).
    for (const p of personnelAt(ctx, loc).filter((x) => mmc(ctx, x) && (mmc(ctx, x) as { unarmed?: true }).unarmed).sort(byId)) rearm(ctx, p.id, 'both sides eliminated each other in CC (ASLRB A20.221)');
  }
  settlePrisoners(ctx);
}

export const aslCaptureModule: RuleModule = {
  id: 'asl.capture',
  ref: 'ASLRB A20.22, A20.221, A19.35, A25.63, A20.52',
  summary: 'Capture attempts in CC, the defender\'s choice on the Kill Number, A20.221\'s void captures, the Guard\'s CC FP.',
  requires: ['asl.prisoners', 'asl.withdrawal'],
  install(r) {
    // A void capture (A20.221): the unit restored as it was; a HS taken from a squad goes back into it.
    r.event<{ unit: PieceId; loc: LocId; defId: string; tags: Piece['tags']; rejoin?: { of: PieceId; squad: string } }>({
      type: CAPTURE_VOID_EVENT,
      apply(d, p) {
        if (p.rejoin) {
          delete d.pieces[p.unit];
          d.pieces[p.rejoin.of]!.defId = p.rejoin.squad;
          return;
        }
        const piece = d.pieces[p.unit]!;
        piece.defId = p.defId;
        piece.tags = { ...p.tags };
        piece.loc = locationAt(p.loc);
      },
    });
    r.event<{ state: PendingChoice[] | null }>({
      type: 'asl.capture.choices',
      apply(d, p) {
        if (p.state?.length) d.ext['asl.capture.choices'] = p.state;
        else delete d.ext['asl.capture.choices'];
      },
    });
    r.event<CaptureChoiceData & { unit: PieceId }>({ type: 'asl.capture.chosen', apply() {} });

    r.contribute({
      id: 'asl.capture.illegal',
      query: 'cc.attackIllegal',
      ref: 'ASLRB A20.22',
      apply: (v, { attack }, env) => v ?? (attack.capture ? captureIllegal(env, attack.attackers, attack.targets) : null),
    });
    // `legal()` lists each attack also as a capture attempt where one may be made (A20.22).
    r.contribute({
      id: 'asl.capture.options',
      query: 'cc.options',
      ref: 'ASLRB A20.22',
      apply: (v, _c, env) => [...v, ...v.filter((at) => !at.capture && !captureIllegal(env, at.attackers, at.targets)).map((at) => ({ ...at, capture: true as const }))],
    });
    r.contribute({
      id: 'asl.capture.drm',
      query: 'cc.targetDrm',
      ref: 'ASLRB A20.22, A19.35, A25.63',
      label: ({ target }, env) => (captureDrm(env, target) < 0 ? '-1 capture vs Inexperienced' : '+1 capture'),
      when: ({ capture: c, target }, env) => !!c && captureDrm(env, target) !== 0,
      apply: (v, { target }, env) => v + captureDrm(env, target),
    });
    // A20.52: "A Guard's FP is halved for attack (but not defense) purposes when attacking non-prisoners in CC."
    r.contribute({
      id: 'asl.capture.guardFp',
      query: 'cc.attackFp',
      ref: 'ASLRB A20.52',
      // Only against non-prisoners: attacking only its own escaping prisoners it keeps its FP (Q&A to A20.52: an attack on
      // both a prisoner and a non-prisoner is halved).
      when: ({ unit, targets }, env) => prisonersOf(env, unit).length > 0 && (!targets || targets.some((t) => !env.state.pieces[t] || !isPrisoner(env.state.pieces[t]!))),
      apply: (v) => v / 2,
    });
    // A20.52: over capacity, no attack but CC (on anything), no SW.
    r.contribute({
      id: 'asl.capture.overCapacity',
      query: 'fire.illegal',
      ref: 'ASLRB A20.52',
      apply(v, { decl }, env) {
        if (v) return v;
        const g = [...decl.units, ...decl.sw.map((w) => { const s = env.state.pieces[w]; return s?.loc.kind === 'held' ? s.loc.by : w; })].map((u) => env.state.pieces[u]).find((p) => !!p && overCapacity(env, p));
        return g ? `${pieceLabel(env, g)} guards more US# than its own: it may attack only in CC, and may not use a SW (ASLRB A20.52)` : null;
      },
    });

    r.procedure<CcApplyOutcomeFn>(CCP.applyOutcome, (next) => (ctx, out: CcOutcome) => {
      if (!out.plan.capture) return next!(ctx, out);
      const loc = ccStateOf(ctx)?.hex ?? locOf(ctx.state, pieceOf(ctx, out.plan.attackers[0]!))!;
      const attackers = out.plan.attackers;
      const taken: PieceId[] = [];
      for (const t of out.killed) {
        const u = ccCapture(ctx, loc, t, attackers, false);
        if (u) taken.push(u);
      }
      let pending = false;
      const reduced = out.reduced.filter((t) => inCcPlace(ctx.state.pieces[t]));
      if (reduced.length === 1) {
        const u = ccCapture(ctx, loc, reduced[0]!, attackers, true);
        if (u) taken.push(u);
      } else if (reduced.length > 1) {
        // "one defending unit of the defender's choice": asked as the Location ends.
        // Asked at once in a sequential CC (A11.3: the later attacks see its result), else as the Location ends.
        const st = ccStateOf(ctx);
        const now = !!st && (st.step === 'sequential' || st.step === 'ambusher' || st.step === 'other' || !!ctx.state.decisions.some((x) => x.kind === 'asl.escape'));
        const c: PendingChoice = { id: freshId(ctx, 'cap'), loc, units: [...reduced].sort(), captor: out.side, attackers: [...attackers], ...(now ? { now: true } : {}) };
        ctx.emit('asl.capture.choices', { state: [...pendingChoices(ctx), c] });
        pending = true;
      }
      const n = out.plan.targets.length;
      const parts = [taken.length ? (taken.length >= n && !pending ? 'captured' : `${taken.length} of ${n} captured`) : '', pending ? 'one captured, the defender\'s choice' : ''].filter(Boolean);
      return parts.join('; ') || 'no effect';
    });

    // A20.551: an attacking Unarmed unit of equal or smaller size is rearmed for each armed enemy unit its CC attack
    // eliminated or captured.
    r.procedure<CcApplyOutcomeFn>(CCP.applyOutcome, (next) => (ctx, out: CcOutcome) => {
      const armed = new Map([...out.killed, ...out.reduced].filter((t) => ctx.state.pieces[t] && isArmedPersonnel(ctx, ctx.state.pieces[t]!)).map((t) => [t, usNumber(ctx, pieceOf(ctx, t))] as [PieceId, number]));
      const result = next!(ctx, out);
      const sizes = [...armed].filter(([t]) => ctx.state.pieces[t]?.loc.kind !== 'hex').map(([, n]) => n).sort((a, b) => b - a);
      for (const size of sizes) {
        const u = out.plan.attackers
          .map((a) => ctx.state.pieces[a])
          .filter((p): p is Piece => !!p && p.loc.kind === 'hex' && !!(mmc(ctx, p) as { unarmed?: true } | undefined)?.unarmed && usNumber(ctx, p) <= size)
          .sort((a, b) => usNumber(ctx, b) - usNumber(ctx, a) || byId(a, b))[0];
        if (!u) continue;
        if (u.tags['prisoner'] === true) ctx.emit('piece.tagged', { id: u.id, tags: { prisoner: null } });
        rearm(ctx, u.id, 'it eliminated or captured an armed enemy unit in CC (ASLRB A20.551)');
      }
      return result;
    });
    // The end of a CC Location: the defender's choices first, then A20.221.
    r.procedure<CcFn>(CCP.endLocation, (next) => (ctx) => {
      const loc = ccStateOf(ctx)?.hex;
      const open = pendingChoices(ctx).filter((c) => c.loc === loc && c.units.some((u) => inCcPlace(ctx.state.pieces[u])));
      if (open.length) {
        const c = open[0]!;
        const defender = pieceOf(ctx, c.units[0]!).side;
        ctx.pushDecision({ kind: CAPTURE_CHOICE_DECISION, owner: defender, deadlineClass: 'interrupt', data: { loc: c.loc, units: c.units.filter((u) => inCcPlace(ctx.state.pieces[u])), captor: c.captor, attackers: c.attackers, id: c.id } });
        return;
      }
      if (pendingChoices(ctx).some((c) => c.loc === loc)) ctx.emit('asl.capture.choices', { state: pendingChoices(ctx).filter((c) => c.loc !== loc) });
      if (loc) settleLocation(ctx, loc);
      next!(ctx);
    });

    r.action<Action & { unit: PieceId }>({
      type: 'capture.choose',
      decisionKinds: [CAPTURE_CHOICE_DECISION],
      legal: (env, d) => (d.data as unknown as CaptureChoiceData).units.filter((u) => inCcPlace(env.state.pieces[u])).map((unit) => ({ type: 'capture.choose', unit })),
      validate: (env, a, d) => ((d.data as unknown as CaptureChoiceData).units.includes(a.unit) && inCcPlace(env.state.pieces[a.unit]) ? null : 'Not one of the units at the Kill Number (ASLRB A20.22)'),
      resolve(ctx, a, d: Decision) {
        const c = d.data as unknown as PendingChoice;
        ctx.emit('asl.capture.chosen', { loc: c.loc, units: c.units, captor: c.captor, attackers: c.attackers, unit: a.unit });
        choose(ctx, c, a.unit);
        ctx.emit('asl.capture.choices', { state: pendingChoices(ctx).filter((x) => x.id !== c.id) });
        ctx.popDecision(d.id);
        if (c.resume === 'run') return ctx.proc<CcFn>('asl.cc.resumeRun')(ctx);
        if (c.resume === 'start') return ctx.proc<CcFn>(CCP.startLocation)(ctx);
        ctx.proc<CcFn>(CCP.endLocation)(ctx);
      },
    });
    r.autoResolver({
      id: 'asl.capture.choice-timeout',
      decisionKind: CAPTURE_CHOICE_DECISION,
      resolve: (env, d, reason) => {
        const u = reason === 'timeout' ? defaultPick(env, d.data as unknown as CaptureChoiceData) : null;
        return u ? { type: 'capture.choose', unit: u } : null;
      },
    });

    // Nothing of a CC capture outlives its CCPh (or the MPh of a CC there).
    r.on<{ phase: string }>({
      id: 'asl.capture.phaseEnd',
      event: 'turn.phaseEnded',
      handler(ctx) {
        if (pendingChoices(ctx).length) ctx.emit('asl.capture.choices', { state: null });
        if (prisonersState(ctx).cc?.length) {
          putPrisoners(ctx, (s) => ({ ...s, cc: undefined }));
          settlePrisoners(ctx);
        }
      },
    });
  },
};
